import { GoogleGenerativeAI } from "@google/generative-ai";
import { supabaseAdmin } from '../config/supabase.js';

class GeminiAIService {
  constructor() {
    if (!process.env.GEMINI_API_KEY) {
      console.warn('⚠️ GEMINI_API_KEY not set in .env');
    }
    
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy');
    
    const modelName = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
    
    this.model = this.genAI.getGenerativeModel({ 
      model: modelName,
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 2048,
      },
    });
    
    console.log('✅ Gemini AI initialized with model:', modelName);
  }

  /**
   * Main chat function - with product matching & stock validation
   */
  async chat(businessId, conversationId, userMessage) {
    try {
      console.log('💬 Processing message:', userMessage);
      
      // 1. Get business context
      const businessContext = await this.getBusinessContext(businessId);
      console.log('✅ Got business context');
      
      // 2. Get conversation history
      const conversationHistory = await this.getConversationHistory(conversationId);
      console.log(`✅ Got ${conversationHistory.length} history messages`);
      
      // 3. Build simple prompt
      const systemPrompt = this.buildSystemPrompt(businessContext);
      
      // 4. Build chat history
      const chatHistory = [
        {
          role: 'user',
          parts: [{ text: systemPrompt }]
        },
        {
          role: 'model',
          parts: [{ text: 'Baik, saya siap membantu mencatat transaksi Anda. Silakan beritahu transaksi yang ingin dicatat.' }]
        },
        ...conversationHistory.map(msg => ({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }]
        }))
      ];

      // 5. Call Gemini API
      console.log('📡 Calling Gemini...');
      const chat = this.model.startChat({
        history: chatHistory,
      });

      const result = await chat.sendMessage(userMessage);
      const aiResponse = result.response.text();
      console.log('✅ Got response:', aiResponse.substring(0, 100));

      // 6. Extract transaction data
      const extracted = this.simpleExtract(aiResponse, userMessage);

      if (!extracted.data) {
        // Not a transaction message
        return {
          aiMessage: aiResponse,
          extractedData: null,
          confidence: 0,
          needsConfirmation: false
        };
      }

      // 7. NEW: Product matching & validation
      const item = extracted.data.items[0];
      const productMatch = await this.matchProduct(businessId, item.product_name);

      if (!productMatch) {
        // Product not found in database
        console.log('⚠️ Product not found:', item.product_name);
        return {
          aiMessage: aiResponse + `\n\nℹ️ Produk "${item.product_name}" belum terdaftar di sistem. Mau saya buatkan produk baru atau kamu buat manual dulu?`,
          extractedData: null,
          productNotFound: true,
          suggestedProduct: {
            name: item.product_name,
            selling_price: item.unit_price,
            unit: item.unit || 'pcs'
          },
          confidence: extracted.confidence,
          needsConfirmation: false
        };
      }

      // 8. Product matched - attach product_id
      console.log('✅ Product matched:', productMatch.name);
      extracted.data.items[0].product_id = productMatch.product_id;
      extracted.data.items[0].product_name = productMatch.name; // Use canonical name
      
      // 9. Stock validation (only for sales with tracked products)
      if (extracted.data.transaction_type === 'sale' && productMatch.track_stock) {
        console.log('📊 Validating stock...');
        const stockValidation = await this.validateStock(productMatch.product_id, item.quantity);
        
        if (!stockValidation.valid) {
          // Stock insufficient - BLOCK transaction
          console.log('❌ Stock validation failed');
          return {
            aiMessage: aiResponse + `\n\n❌ ${stockValidation.message}`,
            extractedData: null,
            stockInsufficient: true,
            stockInfo: {
              product: productMatch.name,
              available: stockValidation.available,
              needed: stockValidation.needed,
              shortage: stockValidation.shortage
            },
            confidence: extracted.confidence,
            needsConfirmation: false
          };
        }
        
        console.log('✅ Stock sufficient');
      }

      // 10. All validations passed
      return {
        aiMessage: aiResponse,
        extractedData: extracted.data,
        confidence: extracted.confidence,
        missingFields: [],
        needsConfirmation: extracted.confidence < 0.9,
        productMatched: productMatch
      };

    } catch (error) {
      console.error('❌ Gemini error:', error.message);
      throw new Error('AI processing failed: ' + error.message);
    }
  }

  /**
   * Simple extraction - regex based, no second AI call
   */
  simpleExtract(response, userMessage) {
    console.log('🔍 Extracting data from message:', userMessage);
    
    // Check if message is about transaction
    const isTransaction = /\b(jual|beli|bayar|laku|terjual|keluar|pengeluaran|penjualan|catat|belanja|beli)\b/i.test(userMessage);
    
    console.log('  - Is transaction?', isTransaction);
    
    if (!isTransaction) {
      console.log('  - Not a transaction message, skipping extraction');
      return { data: null, confidence: 0 };
    }

    // Extract numbers from user message
    const numbers = userMessage.match(/\d+/g) || [];
    
    // Extract unit from message (kg, liter, pcs, etc) - do this FIRST
    const unitMatch = userMessage.match(/\d+\s*(kg|liter|l|gram|g|ml|pcs|buah|bungkus|pack|box|cup|porsi)/i);
    const unit = unitMatch ? unitMatch[1].toLowerCase() : 'pcs';
    const hasUnitInMessage = unitMatch !== null;
    
    // Extract rupiah amount (prioritize explicit rupiah format)
    // Match: "200rb", "200ribu", "200k", but NOT "200000" (which is captured by numbers)
    const rupiah = userMessage.match(/(\d+)\s*(rb|ribu|k)\b/i);
    
    console.log('  - Numbers found:', numbers);
    console.log('  - Unit match:', unit, '(explicit:', hasUnitInMessage, ')');
    console.log('  - Rupiah match:', rupiah);
    
    // Determine transaction type
    const isSale = /\b(jual|terjual|laku|penjualan)\b/i.test(userMessage);
    const transaction_type = isSale ? 'sale' : 'expense';
    
    console.log('  - Transaction type:', transaction_type);

    // Extract amount
    let amount = 0;
    let amountIndex = -1; // Track which number is the amount
    
    if (rupiah) {
      // Explicit rupiah format: "200rb" = 200,000
      const num = parseInt(rupiah[1]);
      amount = num * 1000;
      amountIndex = numbers.indexOf(rupiah[1]);
      
      console.log('  - Rupiah format detected:', rupiah[0], '→', amount);
    } else if (numbers.length > 0) {
      // Use last number as amount
      const lastNum = parseInt(numbers[numbers.length - 1]);
      amountIndex = numbers.length - 1;
      
      // Smart amount detection:
      // - If last number >= 1000, use as-is (e.g., "200000")
      // - If last number < 1000 AND no unit on that number, multiply by 1000 (e.g., "50" → "50000")
      // - If last number < 1000 AND has unit, it's likely quantity not price
      
      if (lastNum >= 1000) {
        amount = lastNum; // Already in full form
      } else {
        // Check if the last number has a unit (e.g., "5 kg")
        // If it does, it's NOT the price - look for price in AI response
        const lastNumberWithUnit = new RegExp(`${lastNum}\\s*(kg|liter|l|gram|g|ml|pcs|buah|bungkus|pack|box|cup|porsi)\\b`, 'i');
        
        if (lastNumberWithUnit.test(userMessage)) {
          // Last number has unit, it's quantity not price
          // Try to extract price from AI response
          const aiAmountMatch = response.match(/Rp\s*([\d.,]+)/i);
          if (aiAmountMatch) {
            amount = parseInt(aiAmountMatch[1].replace(/[.,]/g, ''));
            amountIndex = -1; // Amount not from user message numbers
          } else {
            // Fallback: treat last number as thousands
            amount = lastNum * 1000;
          }
        } else {
          // Last number doesn't have unit, treat as price in thousands
          amount = lastNum * 1000;
        }
      }
    }
    
    console.log('  - Amount:', amount);
    console.log('  - Amount index:', amountIndex);

    if (amount === 0 || amount < 100) {
      // Not enough data or amount too small
      console.log('  - Amount too small or zero, extraction failed');
      return { data: null, confidence: 0.3 };
    }

    // Extract quantity - first number that's NOT the amount
    let quantity = 1;
    if (numbers.length > 1) {
      // Find first number that's not the amount
      for (let i = 0; i < numbers.length; i++) {
        if (i !== amountIndex) {
          const num = parseInt(numbers[i]);
          if (num > 0 && num < 10000) { // Reasonable quantity range
            quantity = num;
            break;
          }
        }
      }
    } else if (numbers.length === 1 && amountIndex === -1) {
      // Single number, but amount came from AI response
      // This number must be quantity
      quantity = parseInt(numbers[0]);
    }
    
    // Extract product name - anything between transaction keyword and first number
    const productMatch = userMessage.match(/(?:jual|beli|bayar|catat|terjual)\s+([a-zA-Z\s]{2,}?)(?:\s+\d|$)/i);
    const product_name = productMatch ? productMatch[1].trim() : 'Item';

    console.log('  - Quantity:', quantity);
    console.log('  - Product name:', product_name);
    console.log('  - Unit:', unit);

    const data = {
      transaction_type,
      items: [{
        product_name,
        quantity,
        unit: unit,
        unit_price: Math.round(amount / quantity),
        total_price: amount
      }],
      total_amount: amount,
      payment_method: 'cash'
    };
    
    console.log('✅ Extracted data:', data);

    return { 
      data, 
      confidence: 0.85 // reasonably confident
    };
  }

  /**
   * Build system prompt
   */
  buildSystemPrompt(businessContext) {
    const productsInfo = businessContext.products && businessContext.products.length > 0
      ? businessContext.products.map(p => `- ${p.name}: Rp ${p.selling_price?.toLocaleString('id-ID')}`).join('\n')
      : 'Belum ada produk terdaftar';

    return `Kamu adalah asisten AI untuk mencatat transaksi usaha "${businessContext.business_name}".

KONTEKS BISNIS:
- Nama Usaha: ${businessContext.business_name}
- Kategori: ${businessContext.category}
- Produk:
${productsInfo}

TUGAS KAMU:
1. Pahami pesan user tentang PENJUALAN (jual/terjual/laku) atau PENGELUARAN (beli/bayar/keluar)
2. Konfirmasi detail transaksi dengan ramah
3. Gunakan format rupiah yang jelas (Rp 150.000)
4. Ramah dan profesional

PENTING - SETIAP TRANSAKSI ADALAH INDEPENDENT:
- Jika user mencatat transaksi yang sama berkali-kali (misalnya "jual gorengan 10 pcs" dua kali), itu adalah DUA TRANSAKSI TERPISAH
- JANGAN menjumlahkan atau menggabungkan transaksi sebelumnya
- Setiap input adalah transaksi BARU, bukan update atau koreksi dari yang lama
- Fokus HANYA pada input terbaru user, abaikan transaksi sebelumnya yang sudah dicatat

CONTOH BENAR:

User: "jual kopi susu 2 cup 30rb"
You: "Baik, saya catat penjualan Kopi Susu 2 cup seharga Rp 30.000. Pembayaran tunai ya?"

User: "jual kopi susu 2 cup 30rb" (input kedua, sama persis)
You: "Baik, saya catat penjualan Kopi Susu 2 cup seharga Rp 30.000. Pembayaran tunai ya?"
(BUKAN: "total 4 cup seharga Rp 60.000")

User: "beli gas 3kg 25rb"
You: "Oke, saya catat pembelian Gas 3kg Rp 25.000. Sudah benar?"

User: "halo"
You: "Halo! Saya siap membantu mencatat transaksi. Silakan beritahu penjualan atau pengeluaran yang ingin dicatat."`;
  }

  /**
   * Get business context
   */
  async getBusinessContext(businessId) {
    try {
      const { data: business, error: businessError } = await supabaseAdmin
        .from('businesses')
        .select('id, name, business_category_id')
        .eq('id', businessId)
        .single();

      if (businessError) throw businessError;

      const { data: category } = await supabaseAdmin
        .from('business_categories')
        .select('name')
        .eq('id', business.business_category_id)
        .single();

      const { data: products } = await supabaseAdmin
        .from('products')
        .select('id, name, selling_price, unit')
        .eq('business_id', businessId)
        .eq('is_active', true)
        .limit(10);

      return {
        business_name: business.name,
        category: category?.name || 'Umum',
        products: products || []
      };
    } catch (error) {
      console.error('Get business context error:', error);
      return {
        business_name: 'Usaha Anda',
        category: 'Umum',
        products: []
      };
    }
  }

  /**
   * Get conversation history (limited to recent messages)
   */
  async getConversationHistory(conversationId) {
    if (!conversationId) return [];

    try {
      const { data: messages, error } = await supabaseAdmin
        .from('ai_messages')
        .select('role, content')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(10); // ✅ Keep only last 10 messages (5 exchanges)

      if (error) throw error;
      
      // ✅ Filter out system messages and keep only recent context
      const filtered = (messages || []).filter(msg => 
        msg.role === 'user' || msg.role === 'assistant'
      );
      
      // ✅ Keep only last 6 messages (3 user-assistant pairs)
      // This prevents AI from "remembering" old transactions
      const recentMessages = filtered.slice(-6);
      
      console.log(`📜 History: ${messages?.length || 0} total, ${recentMessages.length} recent`);
      
      return recentMessages;
    } catch (error) {
      console.error('Get conversation history error:', error);
      return [];
    }
  }

  /**
   * Save message
   */
  async saveMessage(conversationId, businessId, role, content) {
    try {
      const { data, error } = await supabaseAdmin
        .from('ai_messages')
        .insert({
          conversation_id: conversationId,
          business_id: businessId,
          role: role,
          content: content
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Save message error:', error);
      throw error;
    }
  }

  /**
   * Save parsed entry
   */
  async saveParsedEntry(messageId, businessId, transactionData, confidence) {
    try {
      const transactionType = transactionData.transaction_type || 'sale';
      
      const { data, error } = await supabaseAdmin
        .from('ai_parsed_entries')
        .insert({
          message_id: messageId,
          business_id: businessId,
          transaction_type: transactionType,
          parsed_data: transactionData,
          confidence: confidence,
          status: confidence > 0.9 ? 'confirmed' : 'pending'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Save parsed entry error:', error);
      throw error;
    }
  }

  /**
   * Match product using fuzzy search (PostgreSQL similarity)
   * Returns best match above similarity threshold
   */
  async matchProduct(businessId, productName) {
    try {
      console.log('🔍 Matching product:', productName);
      
      // Query with similarity score, join with stock levels
      const { data, error } = await supabaseAdmin.rpc('match_product_fuzzy', {
        p_business_id: businessId,
        p_product_name: productName,
        p_threshold: 0.3 // Minimum similarity score (30%)
      });

      if (error) {
        console.error('Match product RPC error:', error);
        // Fallback to simple query if RPC not found
        return await this.matchProductSimple(businessId, productName);
      }

      if (data && data.length > 0) {
        const match = data[0];
        console.log('✅ Product matched:', match.name, 'Score:', match.score);
        return {
          product_id: match.product_id,
          name: match.name,
          unit: match.unit,
          selling_price: match.selling_price,
          track_stock: match.track_stock,
          current_stock: match.current_stock || 0,
          similarity_score: match.score
        };
      }

      console.log('⚠️ No product match found');
      return null;
    } catch (error) {
      console.error('Match product error:', error);
      // Fallback to simple matching
      return await this.matchProductSimple(businessId, productName);
    }
  }

  /**
   * Fallback: Simple product matching (exact or contains)
   */
  async matchProductSimple(businessId, productName) {
    try {
      const searchTerm = productName.toLowerCase().trim();
      
      const { data, error } = await supabaseAdmin
        .from('products')
        .select('id, name, unit, selling_price, track_stock')
        .eq('business_id', businessId)
        .eq('is_active', true)
        .ilike('name', `%${searchTerm}%`)
        .limit(1)
        .single();

      if (error || !data) {
        console.log('⚠️ Simple match: not found');
        return null;
      }

      console.log('✅ Simple match found:', data.name);
      
      // Get stock if tracking
      let currentStock = 0;
      if (data.track_stock) {
        const stockData = await this.getCurrentStock(data.id);
        currentStock = stockData?.on_hand || 0;
      }

      return {
        product_id: data.id,
        name: data.name,
        unit: data.unit,
        selling_price: data.selling_price,
        track_stock: data.track_stock,
        current_stock: currentStock,
        similarity_score: 0.5 // Medium confidence for simple match
      };
    } catch (error) {
      console.error('Simple match error:', error);
      return null;
    }
  }

  /**
   * Get current stock from view
   */
  async getCurrentStock(productId) {
    try {
      const { data, error } = await supabaseAdmin
        .from('v_stock_levels')
        .select('on_hand, min_stock')
        .eq('product_id', productId)
        .single();

      if (error) {
        console.warn('Get stock error:', error.message);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Get current stock error:', error);
      return null;
    }
  }

  /**
   * Validate stock availability for transaction
   * Returns validation result with suggestions
   */
  async validateStock(productId, quantity) {
    try {
      console.log('📊 Validating stock for product:', productId, 'qty:', quantity);
      
      // Get current stock
      const stock = await this.getCurrentStock(productId);
      
      if (!stock) {
        console.warn('⚠️ Stock data not found, assuming no tracking');
        return {
          valid: true,
          reason: 'no_tracking',
          message: 'Produk ini tidak melakukan tracking stok'
        };
      }

      const available = stock.on_hand || 0;
      const needed = quantity;
      const shortage = needed - available;

      console.log(`  Current stock: ${available}, Needed: ${needed}`);

      if (available >= needed) {
        console.log('✅ Stock sufficient');
        return {
          valid: true,
          available: available,
          needed: needed,
          remaining: available - needed
        };
      }

      // Stock insufficient
      console.log(`❌ Stock insufficient. Shortage: ${shortage}`);
      return {
        valid: false,
        available: available,
        needed: needed,
        shortage: shortage,
        reason: 'insufficient_stock',
        message: `Stok hanya ${available} ${stock.unit || 'unit'}, kurang ${shortage} ${stock.unit || 'unit'}. Silakan tambahkan stok terlebih dahulu sebelum mencatat penjualan ini.`
      };
    } catch (error) {
      console.error('Validate stock error:', error);
      return {
        valid: true, // Fail open - allow transaction if error
        reason: 'validation_error',
        message: 'Gagal mengecek stok, transaksi tetap dilanjutkan'
      };
    }
  }
  /**
   * Get last purchase unit_cost for a product (for COGS calculation)
   */
  async getLastPurchaseCost(productId) {
    try {
      const { data, error } = await supabaseAdmin
        .from('transaction_items')
        .select('unit_cost, unit_price, created_at')
        .eq('product_id', productId)
        .not('unit_cost', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error || !data) {
        console.log('⚠️ No purchase history found for product:', productId);
        return null;
      }

      console.log('💰 Last purchase cost:', data.unit_cost);
      return data.unit_cost;
    } catch (error) {
      console.error('Get last purchase cost error:', error);
      return null;
    }
  }

  /**
   * Get product cost_price (manual COGS for produced goods)
   */
  async getProductCostPrice(productId) {
    try {
      const { data, error } = await supabaseAdmin
        .from('products')
        .select('cost_price')
        .eq('id', productId)
        .single();

      if (error || !data) {
        return null;
      }

      return data.cost_price;
    } catch (error) {
      console.error('Get product cost price error:', error);
      return null;
    }
  }

  /**
   * Calculate COGS for a product sale
   * Priority: 1. Last purchase unit_cost, 2. Product cost_price, 3. null
   */
  async calculateCOGS(productId, quantity) {
    try {
      console.log('💰 Calculating COGS for product:', productId, 'qty:', quantity);
      
      // Try to get last purchase cost (for resold goods)
      let unitCost = await this.getLastPurchaseCost(productId);
      
      if (!unitCost) {
        // Fallback to manual cost_price (for produced goods)
        unitCost = await this.getProductCostPrice(productId);
      }
      
      if (!unitCost) {
        console.log('⚠️ No COGS data available, returning null');
        return null;
      }
      
      const totalCOGS = unitCost * quantity;
      console.log(`✅ COGS calculated: ${quantity} × ${unitCost} = ${totalCOGS}`);
      
      return unitCost;
    } catch (error) {
      console.error('Calculate COGS error:', error);
      return null;
    }
  }
}

export default new GeminiAIService();
