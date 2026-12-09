import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import geminiService from '../services/ai-gemini.service.js';

const router = express.Router();

// POST /api/ai/chat - Send message to AI
router.post('/chat', async (req, res) => {
  try {
    console.log('📨 AI Chat request received:', req.body);
    const { business_id, conversation_id, message } = req.body;

    if (!business_id || !message) {
      return res.status(400).json({ error: 'business_id and message are required' });
    }

    // Check if Gemini API key exists
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return res.status(500).json({ 
        error: 'Gemini API key not configured',
        hint: 'Please set GEMINI_API_KEY in backend/.env file. Get free key from https://aistudio.google.com/app/apikey'
      });
    }

    // 1. Get or create conversation
    let convId = conversation_id;
    if (!convId) {
      console.log('Creating new conversation...');
      // Get user_id from request or use null (optional field in schema)
      const user_id = req.body.user_id || null;
      
      const { data: newConv, error: convError } = await supabaseAdmin
        .from('ai_conversations')
        .insert({
          business_id: business_id,
          user_id: user_id,
          title: message.substring(0, 50) // First 50 chars as title
        })
        .select()
        .single();

      if (convError) throw convError;
      convId = newConv.id;
      console.log('✅ Conversation created:', convId);
    }

    // 2. Save user message
    console.log('Saving user message...');
    const userMsg = await geminiService.saveMessage(convId, business_id, 'user', message);
    console.log('✅ User message saved:', userMsg.id);

    // 3. Call AI
    console.log('Calling Gemini AI...');
    const aiResult = await geminiService.chat(business_id, convId, message);
    console.log('✅ AI responded');
    
    // Handle special cases: product not found or stock insufficient
    if (aiResult.productNotFound || aiResult.stockInsufficient) {
      // Save AI response but don't create parsed entry
      await geminiService.saveMessage(convId, business_id, 'assistant', aiResult.aiMessage);
      
      return res.json({
        conversation_id: convId,
        message: aiResult.aiMessage,
        extracted_data: null,
        product_not_found: aiResult.productNotFound || false,
        stock_insufficient: aiResult.stockInsufficient || false,
        stock_info: aiResult.stockInfo || null,
        suggested_product: aiResult.suggestedProduct || null,
        confidence: aiResult.confidence,
        needs_confirmation: false,
        parsed_entry_id: null
      });
    }

    // 4. Save AI response
    const aiMsg = await geminiService.saveMessage(
      convId, 
      business_id, 
      'assistant', 
      aiResult.aiMessage
    );

    // 5. Save parsed entry if transaction data exists
    let parsedEntry = null;
    let autoConfirmed = false;
    
    if (aiResult.extractedData) {
      parsedEntry = await geminiService.saveParsedEntry(
        aiMsg.id,
        business_id,
        aiResult.extractedData,
        aiResult.confidence
      );
      
      // Check if user asks for immediate confirmation in the message
      const autoConfirmKeywords = /\b(catat|simpan|ok|oke|setuju|benar|ya|confirm|langsung|saja)\b/i;
      const isFollowUpConfirmation = convId && autoConfirmKeywords.test(message.toLowerCase());
      
      // Auto-confirm if:
      // 1. High confidence (> 0.9) OR
      // 2. User explicitly confirms with keywords
      if (aiResult.confidence > 0.9 || isFollowUpConfirmation) {
        console.log('🤖 Auto-confirming entry (confidence:', aiResult.confidence, 'follow-up:', isFollowUpConfirmation, ')');
        
        try {
          // Create transaction automatically
          // 1. Get or create AI data source
          let { data: aiSource } = await supabaseAdmin
            .from('business_data_sources')
            .select('id')
            .eq('business_id', business_id)
            .eq('source_type', 'ai_input')
            .eq('is_active', true)
            .single();

          if (!aiSource) {
            const { data: newSource } = await supabaseAdmin
              .from('business_data_sources')
              .insert({
                business_id: business_id,
                source_type: 'ai_input',
                is_active: true
              })
              .select('id')
              .single();
            aiSource = newSource;
          }

          // 2. Create transaction
          const parsedData = aiResult.extractedData;
          const items = parsedData.items || [];
          const subtotal = parsedData.total_amount || 0;
          const discountAmount = 0;
          const feeAmount = 0;
          const netAmount = subtotal - discountAmount - feeAmount;
          
          const { data: transaction, error: txError } = await supabaseAdmin
            .from('transactions')
            .insert({
              business_id: business_id,
              data_source_id: aiSource.id,
              transaction_type: parsedData.transaction_type,
              transaction_date: new Date().toISOString(),
              description: items.map(i => `${i.product_name} ${i.quantity || 1} ${i.unit || 'pcs'}`).join(', '),
              subtotal: subtotal,
              discount_amount: discountAmount,
              fee_amount: feeAmount,
              total_amount: subtotal,
              net_amount: netAmount,
              payment_method: parsedData.payment_method || 'cash',
              payment_status: 'paid',
              transaction_status: 'completed',
              notes: 'Dicatat otomatis via AI'
            })
            .select()
            .single();

          if (!txError) {
            // 3. Create transaction items with product_id
            if (items.length > 0) {
              await supabaseAdmin
                .from('transaction_items')
                .insert(items.map(item => ({
                  transaction_id: transaction.id,
                  business_id: business_id,
                  product_id: item.product_id || null, // ✅ Use product_id from AI matching
                  item_name: item.product_name,
                  quantity: item.quantity || 1,
                  unit: item.unit || 'pcs',
                  unit_price: item.unit_price || item.total_price,
                  unit_cost: null,
                  subtotal: item.total_price || (item.unit_price * item.quantity)
                })));
            }

            // 4. Update parsed entry status to 'auto_confirmed'
            await supabaseAdmin
              .from('ai_parsed_entries')
              .update({
                status: 'auto_confirmed',
                transaction_id: transaction.id
              })
              .eq('id', parsedEntry.id);

            autoConfirmed = true;
            console.log('✅ Transaction auto-created:', transaction.id);
          }
        } catch (autoConfirmError) {
          console.error('❌ Auto-confirm failed:', autoConfirmError.message);
          // Continue normally, let user confirm manually
        }
      }
    }

    res.json({
      conversation_id: convId,
      message: aiResult.aiMessage,
      extracted_data: autoConfirmed ? null : aiResult.extractedData, // Don't send if auto-confirmed
      confidence: aiResult.confidence,
      needs_confirmation: !autoConfirmed && aiResult.needsConfirmation,
      parsed_entry_id: autoConfirmed ? null : (parsedEntry?.id || null), // Don't send if auto-confirmed
      auto_confirmed: autoConfirmed
    });

  } catch (error) {
    console.error('AI chat error:', error);
    console.error('Error details:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'AI chat failed', 
      details: error.message,
      hint: 'Check if GEMINI_API_KEY is set correctly in .env'
    });
  }
});

// GET /api/ai/conversations - List conversations
router.get('/conversations', async (req, res) => {
  try {
    const { business_id } = req.query;

    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { data: conversations, error } = await supabaseAdmin
      .from('ai_conversations')
      .select('id, title, created_at, updated_at')
      .eq('business_id', business_id)
      .order('updated_at', { ascending: false })
      .limit(20);

    if (error) throw error;

    res.json({ conversations: conversations || [] });

  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// GET /api/ai/conversations/:id/messages - Get conversation messages
router.get('/conversations/:id/messages', async (req, res) => {
  try {
    const { id } = req.params;
    const { business_id } = req.query;

    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { data: messages, error } = await supabaseAdmin
      .from('ai_messages')
      .select('id, role, content, created_at')
      .eq('conversation_id', id)
      .eq('business_id', business_id)
      .order('created_at', { ascending: true });

    if (error) throw error;

    res.json({ messages: messages || [] });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// GET /api/ai/entries/pending - Get pending entries for confirmation
router.get('/entries/pending', async (req, res) => {
  try {
    const { business_id } = req.query;

    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { data: entries, error } = await supabaseAdmin
      .from('ai_parsed_entries')
      .select('id, parsed_data, confidence, created_at, status')
      .eq('business_id', business_id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) throw error;

    res.json({ pending_entries: entries || [] });

  } catch (error) {
    console.error('Get pending entries error:', error);
    res.status(500).json({ error: 'Failed to fetch pending entries' });
  }
});

// POST /api/ai/entries/:id/confirm - Confirm and create transaction
router.post('/entries/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const { business_id } = req.body;

    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    // 1. Get parsed entry
    const { data: entry, error: entryError } = await supabaseAdmin
      .from('ai_parsed_entries')
      .select('*')
      .eq('id', id)
      .eq('business_id', business_id)
      .single();

    if (entryError) throw entryError;

    if (entry.status !== 'pending') {
      return res.status(400).json({ error: 'Entry is not pending' });
    }

    // 1.5 Get or ensure AI data source exists
    let { data: aiSource } = await supabaseAdmin
      .from('business_data_sources')
      .select('id')
      .eq('business_id', business_id)
      .eq('source_type', 'ai_input')
      .eq('is_active', true)
      .single();

    if (!aiSource) {
      // Create AI data source if doesn't exist
      console.log('⚠️ AI data source not found, creating...');
      const { data: newSource, error: sourceError } = await supabaseAdmin
        .from('business_data_sources')
        .insert({
          business_id: business_id,
          source_type: 'ai_input',
          is_active: true
        })
        .select('id')
        .single();

      if (sourceError) {
        console.error('Failed to create AI data source:', sourceError);
        throw sourceError;
      }
      aiSource = newSource;
      console.log('✅ AI data source created:', aiSource.id);
    }

    const dataSourceId = aiSource.id;

    // 2. Create transaction from parsed data
    const parsedData = entry.parsed_data;
    const items = parsedData.items || [];
    
    // Calculate amounts
    const subtotal = parsedData.total_amount || 0;
    const discountAmount = 0;
    const feeAmount = 0;
    const netAmount = subtotal - discountAmount - feeAmount; // net = subtotal - discount - fee
    
    const transactionData = {
      business_id: business_id,
      data_source_id: dataSourceId, // ✅ Use dynamic data source ID
      transaction_type: parsedData.transaction_type,
      transaction_date: new Date().toISOString(),
      description: items.map(i => `${i.product_name} ${i.quantity || 1} ${i.unit || 'pcs'}`).join(', '),
      subtotal: subtotal,
      discount_amount: discountAmount,
      fee_amount: feeAmount,
      total_amount: subtotal,
      net_amount: netAmount,
      payment_method: parsedData.payment_method || 'cash',
      payment_status: 'paid',
      transaction_status: 'completed',
      notes: parsedData.notes || 'Dicatat via AI'
    };

    console.log('📝 Creating transaction:', transactionData);

    const { data: transaction, error: txError } = await supabaseAdmin
      .from('transactions')
      .insert(transactionData)
      .select()
      .single();

    if (txError) {
      console.error('❌ Transaction insert error:', txError);
      throw txError;
    }

    console.log('✅ Transaction created:', transaction.id);

    // 3. Create transaction items with product_id and smart COGS
    const itemsToInsert = await Promise.all(items.map(async (item) => {
      // Calculate unit_cost for COGS tracking
      let unitCost = null;
      
      // If this is an EXPENSE (purchase), save unit_cost for future COGS
      if (parsedData.transaction_type === 'expense') {
        unitCost = item.unit_price || (item.total_price / (item.quantity || 1));
      }
      
      // If this is a SALE, get COGS from last purchase or cost_price
      if (parsedData.transaction_type === 'sale' && item.product_id) {
        unitCost = await geminiService.calculateCOGS(item.product_id, item.quantity);
      }
      
      return {
        transaction_id: transaction.id,
        business_id: business_id,
        product_id: item.product_id || null,
        item_name: item.product_name,
        quantity: item.quantity || 1,
        unit: item.unit || 'pcs',
        unit_price: item.unit_price || item.total_price,
        unit_cost: unitCost, // ✅ Smart COGS: from purchase or cost_price
        subtotal: item.total_price || (item.unit_price * item.quantity)
      };
    }));

    console.log('📦 Inserting transaction items with COGS:', itemsToInsert);

    if (itemsToInsert.length > 0) {
      const { error: itemsError } = await supabaseAdmin
        .from('transaction_items')
        .insert(itemsToInsert);

      if (itemsError) {
        console.error('❌ Insert items error:', itemsError);
        throw itemsError;
      }
      console.log('✅ Transaction items created');
    }

    // 4. Update parsed entry status to 'recorded'
    console.log('📝 Updating entry status to recorded:', id);
    const { data: updatedEntry, error: updateError } = await supabaseAdmin
      .from('ai_parsed_entries')
      .update({
        status: 'confirmed',
        transaction_id: transaction.id
      })
      .eq('id', id)
      .select();

    if (updateError) {
      console.error('❌ Update entry error:', updateError);
      // Don't throw - transaction already created, just log
    } else {
      console.log('✅ Entry status updated to confirmed:', updatedEntry);
    }

    res.json({
      message: 'Transaction created successfully',
      transaction_id: transaction.id
    });

  } catch (error) {
    console.error('Confirm entry error:', error);
    res.status(500).json({ 
      error: 'Failed to confirm entry',
      details: error.message 
    });
  }
});

// POST /api/ai/entries/:id/reject - Reject parsed entry
router.post('/entries/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { business_id } = req.body;

    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { error } = await supabaseAdmin
      .from('ai_parsed_entries')
      .update({ status: 'rejected' })
      .eq('id', id)
      .eq('business_id', business_id);

    if (error) throw error;

    res.json({ message: 'Entry rejected' });

  } catch (error) {
    console.error('Reject entry error:', error);
    res.status(500).json({ error: 'Failed to reject entry' });
  }
});

export default router;
