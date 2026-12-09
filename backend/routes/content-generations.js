import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// Helper: Generate content based on parameters  
function generateContent(params) {
  const { content_type, platform, product, tone, goal, instructions, business_name, business_address } = params;
  
  // Get current context
  const now = new Date();
  const hour = now.getHours();
  const day = now.getDay();
  const isWeekend = day === 0 || day === 6;
  
  const timeContext = hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
  const timeEmoji = hour < 11 ? '☀️' : hour < 15 ? '☕' : hour < 18 ? '🌤️' : '🌙';
  
  const hasPrice = product?.selling_price;
  const price = hasPrice ? `Rp ${Number(product.selling_price).toLocaleString('id-ID')}` : 'harga terjangkau';
  const productDesc = product?.description || '';
  const productName = product?.name || 'menu spesial';
  const locationName = business_address ? business_address.split(',')[0] : 'lokasi strategis';
  const businessName = business_name || 'Warung Kopi';
  
  let valueProposition = '';
  if (hasPrice && product.selling_price <= 20000) {
    valueProposition = 'harga ramah kantong';
  } else if (hasPrice && product.selling_price > 20000 && product.selling_price <= 50000) {
    valueProposition = 'worth every penny';
  } else if (hasPrice && product.selling_price > 50000) {
    valueProposition = 'premium experience';
  }

  // Simple version generation with 3 variations
  const versions = [];
  
  // Map tone variations
  const toneMap = {
    'friendly': 'friendly',
    'formal': 'formal', 
    'humorous': 'humorous',
    'inspirational': 'friendly', // Use friendly as base, add inspirational elements
    'storytelling': 'friendly', // Story-driven, use friendly base
    'educational': 'formal', // Educational, use formal base
    'emotional': 'friendly', // Emotional, use friendly base
    'trendy': 'humorous', // Trendy/kekinian, use humorous base
    'luxury': 'formal', // Luxury, use formal base
    'minimalist': 'formal' // Minimalist, use formal base
  };
  
  const mappedTone = toneMap[tone] || tone;
  
  // Add tone-specific modifiers
  let toneModifier = '';
  if (tone === 'inspirational') {
    toneModifier = '\n\n✨ Quotes: "Every sip is a new beginning"';
  } else if (tone === 'storytelling') {
    toneModifier = '\n\n📖 Story angle available';
  } else if (tone === 'educational') {
    toneModifier = '\n\n💡 Did you know?';
  } else if (tone === 'emotional') {
    toneModifier = '\n\n💝 Connect with memories';
  } else if (tone === 'trendy') {
    toneModifier = '\n\n🔥 Viral potential';
  } else if (tone === 'luxury') {
    toneModifier = '\n\n💎 Premium quality';
  } else if (tone === 'minimalist') {
    toneModifier = '\n\n⚪ Less is more';
  }
  
  // Map goal variations
  const goalMap = {
    'awareness': 'product_intro',
    'engagement': 'growth',
    'sales': 'weekend_promo',
    'weekend_promo': 'weekend_promo',
    'product_intro': 'product_intro',
    'growth': 'growth',
    'brand_building': 'product_intro',
    'customer_retention': 'growth',
    'urgency': 'weekend_promo',
    'education': 'product_intro',
    'testimonial': 'growth',
    'behind_scenes': 'product_intro'
  };
  
  const mappedGoal = goalMap[goal] || goal;
  
  // Add goal-specific CTAs
  let goalCTA = '';
  if (goal === 'awareness') {
    goalCTA = 'Tag teman yang perlu tahu ini!';
  } else if (goal === 'engagement') {
    goalCTA = 'Comment di bawah: Kamu tim apa?';
  } else if (goal === 'sales') {
    goalCTA = 'Order sekarang, stok terbatas!';
  } else if (goal === 'brand_building') {
    goalCTA = `Follow ${businessName} untuk konten menarik lainnya!`;
  } else if (goal === 'customer_retention') {
    goalCTA = 'Thank you for being loyal! Special price for you ❤️';
  } else if (goal === 'urgency') {
    goalCTA = '⏰ Hanya hari ini! Jangan sampai kehabisan!';
  } else if (goal === 'education') {
    goalCTA = 'Save post ini untuk referensi nanti!';
  } else if (goal === 'testimonial') {
    goalCTA = 'Share pengalamanmu di comment! ⭐';
  } else if (goal === 'behind_scenes') {
    goalCTA = 'Swipe untuk lihat prosesnya! 👉';
  }
  
  if (content_type === 'caption') {
    if (mappedTone === 'friendly') {
      versions.push({
        title: `${timeEmoji} ${productName} ${isWeekend ? 'weekend edition' : `untuk ${timeContext} kamu`}!`,
        body: `${productDesc ? productDesc + '\n\n' : ''}${valueProposition ? '✨ ' + valueProposition + '\n' : ''}💰 Cuma ${price}\n📍 ${businessName}, ${locationName}\n\n${isWeekend ? '🎉 Perfect untuk weekend vibes!' : 'Yuk mampir!'}${toneModifier}`,
        cta: goalCTA || `Order sekarang!\n📲 WA: 0812-3456-7890\n📍 ${locationName}`,
        hashtags: [`#${productName.toLowerCase().replace(/\s/g, '')}`, '#kopienak', '#warungkopi', `#${locationName.toLowerCase().replace(/\s/g, '')}`]
      });
      
      versions.push({
        title: `Real talk: ${productName} hits different! 🔥`,
        body: `${productDesc ? '👉 ' + productDesc + '\n' : ''}👉 ${price} = happiness level 100\n👉 ${businessName} vibes ✨\n\n${isWeekend ? 'Weekend plan sorted! 🎊' : `${timeContext} ini kudu dicoba!`}${toneModifier}`,
        cta: goalCTA || `DM untuk order atau langsung ke ${locationName}! 📲`,
        hashtags: ['#kopi', '#kopihits', '#recommended', `#${platform}`]
      });
      
      versions.push({
        title: `${productName} - Lebih dari sekedar ${content_type}`,
        body: `${productDesc ? '✓ ' + productDesc + '\n' : ''}✓ ${valueProposition || 'Rasa memorable'}\n✓ Harga cuma ${price}\n✓ Lokasi ${locationName}\n\n${businessName} nggak cuma jual produk, tapi juga pengalaman ✨${toneModifier}`,
        cta: goalCTA || `${isWeekend ? 'Weekend vibes incoming! 🎉' : 'Cobain hari ini!'}`,
        hashtags: ['#kopienak', '#warungkopi', '#kopisusu', '#recommended']
      });
    } else if (mappedTone === 'formal') {
      versions.push({
        title: `${businessName} - ${productName}`,
        body: `${productDesc ? productDesc + '\n\n' : ''}Spesifikasi:\n• ${valueProposition || 'Kualitas terjamin'}\n• Harga: ${price}\n• Lokasi: ${locationName}\n\nKami melayani dengan sepenuh hati.${toneModifier}`,
        cta: goalCTA || 'Informasi lebih lanjut hubungi kami.',
        hashtags: ['#coffee', '#quality', '#professional']
      });
      
      versions.push({
        title: `Perkenalkan ${productName}`,
        body: `${productDesc ? 'Deskripsi: ' + productDesc + '\n\n' : ''}Keunggulan:\n✓ ${valueProposition || 'Standar tinggi'}\n✓ Harga ${price}\n✓ ${businessName} - ${locationName}${toneModifier}`,
        cta: goalCTA || 'Hubungi kami untuk informasi lebih lanjut.',
        hashtags: ['#professional', '#quality']
      });
      
      versions.push({
        title: `${productName} - ${businessName}`,
        body: `${productDesc || 'Produk berkualitas'}\n\nHarga: ${price}\nLokasi: ${locationName}\n\nMelayani dengan dedikasi.${toneModifier}`,
        cta: goalCTA || 'Terima kasih atas kepercayaan Anda.',
        hashtags: ['#trusted', '#professional']
      });
    } else { // humorous
      versions.push({
        title: `POV: ${timeContext} tanpa ${productName} 😱`,
        body: `Life rating: 3/10\nMood: "meh"\n\n✨ TAPI! Ada ${productName}!\n\n${productDesc ? '• ' + productDesc + '\n' : ''}• ${price}\n• ${businessName} - ${locationName}\n\nAfter: Life 100/10 ✅${toneModifier}`,
        cta: goalCTA || `${isWeekend ? 'Weekend saved!' : 'Langsung cusss!'}`,
        hashtags: ['#lucubanget', '#kopi', '#funny']
      });
      
      versions.push({
        title: `Breaking News! 📰`,
        body: `${productName} ditemukan bikin:\n- Hari lebih cerah ☀️\n- Mood boost 1000%\n- Dompet aman (${price})\n\n${productDesc ? '📌 ' + productDesc + '\n' : ''}📌 ${businessName} - ${locationName}${toneModifier}`,
        cta: goalCTA || `${isWeekend ? 'Available for weekend consumption!' : 'Cobain sekarang!'}`,
        hashtags: ['#viral', '#lucu', '#recommended']
      });
      
      versions.push({
        title: `${productName} review: ⭐⭐⭐⭐⭐`,
        body: `"${productDesc || 'Enak parah!'}" - Every customer\n\nHarga: ${price}\n(ini harga beneran? 🤯)\n\nLokasi: ${businessName}, ${locationName}${toneModifier}`,
        cta: goalCTA || `${isWeekend ? 'Weekend plan: SORTED!' : 'Must try!'}`,
        hashtags: ['#review', '#recommended', '#enak']
      });
    }
  } else if (content_type === 'description') {
    versions.push({
      title: `Deskripsi ${productName}`,
      body: `${productName} kami dibuat dengan bahan pilihan terbaik. ${productDesc || 'Kualitas dijamin dan rasa nikmat.'}\n\nHarga: ${price}\nLokasi: ${businessName}, ${locationName}\n\nCocok menemani aktivitas Anda.`,
      cta: '',
      hashtags: []
    });
    
    versions.push({
      title: `Tentang ${productName}`,
      body: `Nikmati ${productName} dengan cita rasa khas. ${productDesc || 'Dibuat dengan resep terbaik.'}\n\n${valueProposition ? valueProposition + ' - ' : ''}Harga: ${price}\n\n${businessName} di ${locationName}.`,
      cta: '',
      hashtags: []
    });
    
    versions.push({
      title: `${productName} - Detail Produk`,
      body: `${productDesc || 'Rasa autentik yang membuat Anda ingin kembali lagi.'}\n\nDengan harga ${price}, Anda mendapatkan ${valueProposition || 'kualitas terbaik'}. ${businessName} berlokasi di ${locationName}.`,
      cta: '',
      hashtags: []
    });
  } else if (content_type === 'promo') {
    versions.push({
      title: `🎉 ${isWeekend ? 'WEEKEND SPECIAL!' : 'PROMO SPESIAL!'}`,
      body: `${productName} hanya ${price}!\n\n${productDesc ? productDesc + '\n\n' : ''}✨ ${valueProposition || 'Kualitas terjamin'}\n📍 ${businessName}, ${locationName}\n\n${isWeekend ? '⏰ Berlaku Sabtu-Minggu!' : '⏰ Promo terbatas!'}`,
      cta: 'Jangan lewatkan!',
      hashtags: ['#promo', '#sale', '#weekend']
    });
    
    versions.push({
      title: `✨ ${isWeekend ? 'WEEKEND SALE' : 'FLASH SALE'}`,
      body: `${productName}\nHarga spesial: ${price}\n\n${productDesc || 'Kualitas terjamin'}\n${businessName} - ${locationName}`,
      cta: 'Buruan order!',
      hashtags: ['#sale', '#promo']
    });
    
    versions.push({
      title: `🔥 HOT DEAL!`,
      body: `${productName} cuma ${price}\n\n${productDesc ? '✓ ' + productDesc + '\n' : ''}✓ ${businessName}\n✓ ${locationName}\n\nStok terbatas!`,
      cta: 'Pesan sekarang!',
      hashtags: ['#deal', '#sale']
    });
  } else if (content_type === 'ideas') {
    versions.push({
      title: 'Ide Konten',
      body: `📸 Konten untuk ${productName}:\n\n1. Photo dengan natural lighting\n2. Behind-the-scenes\n3. Customer testimonial\n4. Lifestyle shot di ${locationName}\n5. Product flat lay\n\n🎬 Video:\n- Time-lapse ${timeContext}\n- ${price} reveal\n- Day in the life\n- Quality check`,
      cta: '',
      hashtags: []
    });
    
    versions.push({
      title: 'Kalender Konten Minggu Ini',
      body: `Senin: Product photo\nSelasa: Behind scenes\nRabu: Testimonial\nKamis: Promo announcement\nJumat: ${isWeekend ? 'Weekend prep' : 'TGIF vibes'}\nSabtu: ${isWeekend ? 'Weekend special' : 'Product showcase'}\nMinggu: User content`,
      cta: '',
      hashtags: []
    });
    
    versions.push({
      title: 'Content Ideas',
      body: `📷 Photography:\n- Golden hour shot\n- Flat lay ${productName}\n- Action shot\n- Lifestyle\n\n🎥 Video:\n- ASMR\n- Price comparison\n- Testimonials\n- Location tour`,
      cta: '',
      hashtags: []
    });
  } else if (content_type === 'hashtag') {
    versions.push({
      title: `Hashtag untuk ${platform}`,
      body: `Gunakan hashtag berikut untuk meningkatkan reach:`,
      cta: '',
      hashtags: [`#${productName.toLowerCase().replace(/\s/g, '')}`, '#kopi', '#kopienak', '#warungkopi', '#coffeeshop', `#${locationName.toLowerCase().replace(/\s/g, '')}`, '#kopihits', '#ngopi', '#recommended', '#foodie']
    });
    
    versions.push({
      title: `Top Hashtags ${platform}`,
      body: `Hashtag recommended:`,
      cta: '',
      hashtags: ['#coffee', '#cafe', '#coffeetime', '#coffeeaddict', '#barista', '#latteart', '#espresso', '#instacoffee', '#coffeegram', '#anakkopi']
    });
    
    versions.push({
      title: `Hashtag Strategy ${platform}`,
      body: `Mix general & local hashtags:`,
      cta: '',
      hashtags: ['#kopienak', '#kopiindonesia', '#kopisusu', `#${platform.toLowerCase()}`, '#viral', '#fyp', '#trending', '#kuliner', '#jajan', '#recommended']
    });
  } else if (content_type === 'cta') {
    versions.push({
      title: 'Call-to-Action',
      body: `${isWeekend ? '🎉 Weekend' : '📲'} Order sekarang!\n\n${businessName}\n📍 ${locationName}\n💬 DM Instagram\n📱 WA: 0812-3456-7890`,
      cta: `${isWeekend ? 'Available all weekend!' : 'Open now!'}`,
      hashtags: []
    });
    
    versions.push({
      title: 'CTA',
      body: `Yuk mampir!\n\n${productName} ${price}\n📍 ${locationName}\n⏰ Buka setiap hari\n\nPesan via DM atau WA 0812-3456-7890`,
      cta: '',
      hashtags: []
    });
    
    versions.push({
      title: 'Order Now',
      body: `Mau pesen?\n\n1️⃣ DM Instagram\n2️⃣ WA 0812-3456-7890\n3️⃣ Langsung ke ${locationName}\n\n${businessName} siap melayani!`,
      cta: '',
      hashtags: []
    });
  } else { // calendar
    versions.push({
      title: 'Kalender Konten',
      body: `📅 MINGGU INI\n\nSenin: Product photo\nSelasa: Behind scenes\nRabu: Testimonial\nKamis: Promo\nJumat: ${isWeekend ? 'Weekend prep' : 'TGIF'}\nSabtu: Weekend special\nMinggu: User content`,
      cta: '',
      hashtags: []
    });
    
    versions.push({
      title: 'Content Plan',
      body: `Minggu 1: Product launch\nMinggu 2: Behind scenes\nMinggu 3: Tutorial\nMinggu 4: Monthly recap`,
      cta: '',
      hashtags: []
    });
    
    versions.push({
      title: 'Posting Schedule',
      body: `Setiap Hari:\n- Story ${timeContext}\n- Story prime time\n\n3x Seminggu:\n- Feed post\n- Reels\n\nMingguan:\n- Live session\n- Contest`,
      cta: '',
      hashtags: []
    });
  }

  return versions;
}

function formatPrice(price) {
  if (!price) return 'Rp 0';
  return `Rp ${Number(price).toLocaleString('id-ID')}`;
}

// GET /api/content-generations - Get all saved content
router.get('/', async (req, res) => {
  try {
    const { business_id } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { data, error } = await supabaseAdmin
      .from('ai_content_generations')
      .select('*, products(name, selling_price)')
      .eq('business_id', business_id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Get content generations error:', error);
      return res.status(500).json({ error: 'Failed to fetch content' });
    }

    res.json({ contents: data || [] });
  } catch (err) {
    console.error('Get content generations exception:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/content-generations/products - Get products for dropdown
router.get('/products', async (req, res) => {
  try {
    const { business_id } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { data, error } = await supabaseAdmin
      .from('products')
      .select('id, name, selling_price, description')
      .eq('business_id', business_id)
      .eq('is_active', true)
      .order('name');

    if (error) {
      console.error('Get products error:', error);
      return res.status(500).json({ error: 'Failed to fetch products' });
    }

    res.json({ products: data || [] });
  } catch (err) {
    console.error('Get products exception:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/content-generations/generate - Generate content
router.post('/generate', async (req, res) => {
  try {
    const { business_id, content_type, platform, product_id, tone, goal, instructions } = req.body;
    
    if (!business_id || !content_type || !platform) {
      return res.status(400).json({ error: 'business_id, content_type, and platform required' });
    }

    // Get product details if product_id provided
    let product = null;
    if (product_id) {
      const { data: productData, error: productError } = await supabaseAdmin
        .from('products')
        .select('id, name, selling_price, description')
        .eq('id', product_id)
        .single();
      
      if (!productError) {
        product = productData;
      }
    }

    // Get business details
    const { data: business, error: businessError } = await supabaseAdmin
      .from('businesses')
      .select('name, location')
      .eq('id', business_id)
      .single();

    if (businessError) {
      console.error('Get business error:', businessError);
    }

    // Generate content versions
    const versions = generateContent({
      content_type,
      platform,
      product,
      tone: tone || 'friendly',
      goal: goal || 'product_intro',
      instructions,
      business_name: business?.name,
      business_address: business?.location
    });

    res.json({ 
      success: true,
      versions 
    });
  } catch (err) {
    console.error('Generate content exception:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/content-generations - Save content
router.post('/', async (req, res) => {
  try {
    const { 
      business_id, 
      product_id,
      content_type, 
      platform, 
      tone,
      goal,
      instructions,
      generated_versions,
      selected_version,
      edited_title,
      edited_body,
      edited_cta,
      edited_hashtags
    } = req.body;
    
    if (!business_id || !content_type || !platform) {
      return res.status(400).json({ error: 'business_id, content_type, and platform required' });
    }

    // Get the content to save (from generated_versions or edited fields)
    const selectedVer = generated_versions?.[selected_version || 0] || {};
    const finalTitle = edited_title || selectedVer.title || '';
    const finalBody = edited_body || selectedVer.body || `Konten ${content_type} untuk ${platform}`;
    const finalCta = edited_cta || selectedVer.cta || '';
    const finalHashtags = edited_hashtags || selectedVer.hashtags || [];

    // Prepare data with correct column names
    const saveData = {
      business_id,
      content_type,
      platform,
      headline: finalTitle,
      generated_body: finalBody,  // NOT NULL
      call_to_action: finalCta || null,
      hashtags: finalHashtags.length > 0 ? finalHashtags : null,
      tone: tone || null,
      objective: goal || null,
      additional_instructions: instructions || null,
      is_saved: true
    };

    // Add optional fields
    if (product_id) saveData.product_id = product_id;

    const { data, error } = await supabaseAdmin
      .from('ai_content_generations')
      .insert(saveData)
      .select()
      .single();

    if (error) {
      console.error('Save content error:', error);
      return res.status(500).json({ error: 'Failed to save content', details: error.message });
    }

    res.status(201).json({ success: true, content: data });
  } catch (err) {
    console.error('Save content exception:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/content-generations/:id - Update content
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      edited_title,
      edited_body,
      edited_cta,
      edited_hashtags,
      selected_version,
      user_rating
    } = req.body;

    // Get existing content first
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('ai_content_generations')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !existing) {
      return res.status(404).json({ error: 'Content not found' });
    }

    // Update with correct column names
    const updateData = {};
    
    if (edited_title) updateData.headline = edited_title;
    if (edited_body) updateData.edited_body = edited_body;
    if (edited_cta) updateData.call_to_action = edited_cta;
    if (edited_hashtags) updateData.hashtags = edited_hashtags;
    if (user_rating !== undefined) updateData.user_rating = user_rating;

    const { data, error } = await supabaseAdmin
      .from('ai_content_generations')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update content error:', error);
      return res.status(500).json({ error: 'Failed to update content' });
    }

    res.json({ success: true, content: data });
  } catch (err) {
    console.error('Update content exception:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/content-generations/:id - Delete content
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabaseAdmin
      .from('ai_content_generations')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Delete content error:', error);
      return res.status(500).json({ error: 'Failed to delete content' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Delete content exception:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
