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
  
  if (content_type === 'caption') {
    if (tone === 'friendly') {
      versions.push({
        title: `${timeEmoji} ${productName} ${isWeekend ? 'weekend edition' : `untuk ${timeContext} kamu`}!`,
        body: `${productDesc ? productDesc + '\n\n' : ''}${valueProposition ? '✨ ' + valueProposition + '\n' : ''}💰 Cuma ${price}\n📍 ${businessName}, ${locationName}\n\n${isWeekend ? '🎉 Perfect untuk weekend vibes!' : 'Yuk mampir!'}`,
        cta: `Order sekarang!\n📲 WA: 0812-3456-7890\n📍 ${locationName}`,
        hashtags: [`#${productName.toLowerCase().replace(/\s/g, '')}`, '#kopienak', '#warungkopi', `#${locationName.toLowerCase().replace(/\s/g, '')}`]
      });
      
      versions.push({
        title: `Real talk: ${productName} hits different! 🔥`,
        body: `${productDesc ? '👉 ' + productDesc + '\n' : ''}👉 ${price} = happiness level 100\n👉 ${businessName} vibes ✨\n\n${isWeekend ? 'Weekend plan sorted! 🎊' : `${timeContext} ini kudu dicoba!`}`,
        cta: `DM untuk order atau langsung ke ${locationName}! 📲`,
        hashtags: ['#kopi', '#kopihits', '#recommended', `#${platform}`]
      });
      
      versions.push({
        title: `${productName} - Lebih dari sekedar ${content_type}`,
        body: `${productDesc ? '✓ ' + productDesc + '\n' : ''}✓ ${valueProposition || 'Rasa memorable'}\n✓ Harga cuma ${price}\n✓ Lokasi ${locationName}\n\n${businessName} nggak cuma jual produk, tapi juga pengalaman ✨`,
        cta: `${isWeekend ? 'Weekend vibes incoming! 🎉' : 'Cobain hari ini!'}`,
        hashtags: ['#kopienak', '#warungkopi', '#kopisusu', '#recommended']
      });
    } else if (tone === 'formal') {
      versions.push({
        title: `${businessName} - ${productName}`,
        body: `${productDesc ? productDesc + '\n\n' : ''}Spesifikasi:\n• ${valueProposition || 'Kualitas terjamin'}\n• Harga: ${price}\n• Lokasi: ${locationName}\n\nKami melayani dengan sepenuh hati.`,
        cta: 'Informasi lebih lanjut hubungi kami.',
        hashtags: ['#coffee', '#quality', '#professional']
      });
      
      versions.push({
        title: `Perkenalkan ${productName}`,
        body: `${productDesc ? 'Deskripsi: ' + productDesc + '\n\n' : ''}Keunggulan:\n✓ ${valueProposition || 'Standar tinggi'}\n✓ Harga ${price}\n✓ ${businessName} - ${locationName}`,
        cta: 'Hubungi kami untuk informasi lebih lanjut.',
        hashtags: ['#professional', '#quality']
      });
      
      versions.push({
        title: `${productName} - ${businessName}`,
        body: `${productDesc || 'Produk berkualitas'}\n\nHarga: ${price}\nLokasi: ${locationName}\n\nMelayani dengan dedikasi.`,
        cta: 'Terima kasih atas kepercayaan Anda.',
        hashtags: ['#trusted', '#professional']
      });
    } else { // humorous
      versions.push({
        title: `POV: ${timeContext} tanpa ${productName} 😱`,
        body: `Life rating: 3/10\nMood: "meh"\n\n✨ TAPI! Ada ${productName}!\n\n${productDesc ? '• ' + productDesc + '\n' : ''}• ${price}\n• ${businessName} - ${locationName}\n\nAfter: Life 100/10 ✅`,
        cta: `${isWeekend ? 'Weekend saved!' : 'Langsung cusss!'}`,
        hashtags: ['#lucubanget', '#kopi', '#funny']
      });
      
      versions.push({
        title: `Breaking News! 📰`,
        body: `${productName} ditemukan bikin:\n- Hari lebih cerah ☀️\n- Mood boost 1000%\n- Dompet aman (${price})\n\n${productDesc ? '📌 ' + productDesc + '\n' : ''}📌 ${businessName} - ${locationName}`,
        cta: `${isWeekend ? 'Available for weekend consumption!' : 'Cobain sekarang!'}`,
        hashtags: ['#viral', '#lucu', '#recommended']
      });
      
      versions.push({
        title: `${productName} review: ⭐⭐⭐⭐⭐`,
        body: `"${productDesc || 'Enak parah!'}" - Every customer\n\nHarga: ${price}\n(ini harga beneran? 🤯)\n\nLokasi: ${businessName}, ${locationName}`,
        cta: `${isWeekend ? 'Weekend plan: SORTED!' : 'Must try!'}`,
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
  const { content_type, platform, product, tone, goal, instructions, business_name, business_address } = params;
  
  // Get current context
  const now = new Date();
  const hour = now.getHours();
  const day = now.getDay(); // 0 = Sunday, 6 = Saturday
  const isWeekend = day === 0 || day === 6;
  const month = now.getMonth(); // 0-11
  
  // Time-based greetings
  const timeContext = hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
  const timeEmoji = hour < 11 ? '☀️' : hour < 15 ? '☕' : hour < 18 ? '🌤️' : '🌙';
  
  // Seasonal context
  const seasons = [
    { months: [0, 1, 2], name: 'awal tahun', theme: 'resolusi baru' },
    { months: [3, 4, 5], name: 'musim hujan', theme: 'hangat di hati' },
    { months: [6, 7, 8], name: 'pertengahan tahun', theme: 'semangat baru' },
    { months: [9, 10, 11], name: 'akhir tahun', theme: 'perayaan' }
  ];
  const currentSeason = seasons.find(s => s.months.includes(month));
  
  // Product context
  const hasPrice = product?.selling_price;
  const price = hasPrice ? `Rp ${Number(product.selling_price).toLocaleString('id-ID')}` : 'harga terjangkau';
  const productDesc = product?.description || '';
  
  // Calculate value proposition
  let valueProposition = '';
  if (hasPrice && product.selling_price <= 20000) {
    valueProposition = 'harga ramah kantong';
  } else if (hasPrice && product.selling_price > 20000 && product.selling_price <= 50000) {
    valueProposition = 'worth every penny';
  } else if (hasPrice && product.selling_price > 50000) {
    valueProposition = 'premium experience';
  }
  
  // Business location context
  const locationName = business_address ? business_address.split(',')[0] : 'lokasi strategis';
  
  // Enhanced templates with more personality and data
  const templates = {
    caption: {
      instagram: {
        friendly: [
          `${timeEmoji} ${product?.name || 'Menu spesial'} ${isWeekend ? 'weekend edition' : `untuk ${timeContext} kamu`}!\n\n${productDesc ? productDesc + '\n\n' : ''}${valueProposition ? '✨ ' + valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}💰 Cuma ${price}\n📍 ${business_name || 'Warung Kopi'}, ${locationName}\n\n${isWeekend ? '🎉 Perfect untuk weekend vibes!' : currentSeason.theme ? `☕ Cocok untuk ${currentSeason.theme}!` : 'Yuk mampir!'}\n\n💬 Tag temanmu yang suka ${product?.name?.toLowerCase() || 'kopi'}!`,
          
          `Real talk: ${product?.name || 'menu ini'} hits different! 🔥\n\n${productDesc ? '👉 ' + productDesc + '\n' : ''}${hasPrice ? `👉 ${price} = happiness level 100\n` : ''}👉 ${business_name || 'Tempat kita'} vibes ✨\n\n${isWeekend ? 'Weekend plan sorted! 🎊' : `${timeContext.charAt(0).toUpperCase() + timeContext.slice(1)} ini kudu dicoba!`}\n\nDM for order atau langsung ke ${locationName}! 📲`,
          
          `Story time: Ada yang bilang ${product?.name?.toLowerCase() || 'menu ini'} cuma sekedar ${content_type}...\n\n...WRONG! Ini lebih dari itu 💯\n\n${productDesc ? '✓ ' + productDesc + '\n' : ''}✓ ${valueProposition || 'Rasa yang memorable'}\n✓ Harga cuma ${price}\n✓ Lokasi ${locationName} (gampang dicari!)\n\n${business_name || 'Kita'} nggak cuma jual produk, tapi juga pengalaman ✨\n\n${isWeekend ? 'Weekend vibes incoming! 🎉' : 'Cobain hari ini, thank us later! 😉'}`,
        ],
        formal: [
          `${business_name || 'Warung Kopi'} mempersembahkan: ${product?.name || 'Produk unggulan'}\n\n${productDesc ? productDesc + '\n\n' : ''}Spesifikasi:\n• ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : 'Kualitas terjamin'}\n• Harga: ${price}\n• Lokasi: ${locationName}\n\n${currentSeason.name ? `Sempurna untuk ${currentSeason.name}.` : 'Tersedia setiap hari.'}\n\nKami melayani dengan sepenuh hati.`,
          
          `Perkenalkan ${product?.name || 'produk terbaru kami'}.\n\n${productDesc ? 'Deskripsi: ' + productDesc + '\n\n' : ''}Keunggulan:\n✓ ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : 'Standar kualitas tinggi'}\n✓ Harga kompetitif ${price}\n✓ ${business_name || 'Warung Kopi'} - ${locationName}\n\nInformasi lebih lanjut hubungi kami.\nTerima kasih atas kepercayaan Anda.`,
          
          `${product?.name || 'Menu spesial'} - ${business_name || 'Warung Kopi'}\n\n${productDesc ? productDesc + '\n\n' : ''}Harga: ${price}\n${valueProposition ? 'Kategori: ' + valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}Lokasi: ${locationName}\n\n${goal === 'product_intro' ? 'Produk baru untuk Anda yang menghargai kualitas.' : 'Menu favorit pelanggan setia kami.'}\n\nMelayani dengan dedikasi.`,
        ],
        humorous: [
          `POV: Lagi ${isWeekend ? 'weekend' : timeContext} tanpa ${product?.name?.toLowerCase() || 'kopi'} 😱\n\nLife rating: 3/10\nMood: "meh"\nProduktivitas: *404 not found*\n\n✨ TAPI TUNGGU! Ada ${product?.name || 'solusinya'}!\n\n${productDesc ? '• ' + productDesc + '\n' : ''}• ${price} (murah meriah bray!)\n• ${business_name || 'Tempat kita'} - ${locationName}\n\nSetelah minum:\nLife rating: 100/10 ✅\nMood: "UNSTOPPABLE" 🚀\nProduktivitas: Jeff Bezos mode ON 😎\n\n${isWeekend ? 'Weekend saved!' : 'Langsung cusss sebelum nyesel!'}`,
          
          `Breaking News! 📰\n\nScientists discover ${product?.name || 'minuman ajaib'} yang bikin:\n- Hari lebih cerah ☀️\n- Mood boost 1000% 📈\n- Dompet tetep aman (cuma ${price}) 💸\n\n${productDesc ? '📌 ' + productDesc + '\n' : ''}📌 ${business_name || 'Warung Kopi'} - ${locationName}\n📌 ${valueProposition || 'Dijamin nagih'}\n\nSide effects: Ketagihan & bahagia terus 😂\n\n${isWeekend ? 'Available for immediate weekend consumption! 🎉' : `Cobain ${timeContext} ini, thank me later! 🙏`}`,
          
          `${product?.name || 'Menu legendaris'} review:\n\n⭐⭐⭐⭐⭐ (6 bintang karena 5 kurang!)\n\n"${productDesc || 'Enak parah, harga bersahabat, tempat cozy. Perfect combo!'}" - Every customer ever\n\nHarga: ${price}\n(Serious question: ini harga beneran? 🤯)\n\nLokasi: ${business_name || 'Warung Kopi'}, ${locationName}\n(GPS kamu udah tau jalan!)\n\n${isWeekend ? 'Weekend plan: SORTED! ✅' : `Warning: Highly addictive! Minum ${timeContext} ini = Produktif maksimal! 🚀`}\n\nP.S. Jangan blame aku kalo kamu jadi langganan 😅`,
        ]
      },
      tiktok: {
        friendly: [
          `${isWeekend ? '🎉 WEEKEND VIBES!' : `${timeEmoji} ${timeContext.toUpperCase()} INI!`}\n\n${product?.name || 'Yang ini'} lagi viral di ${locationName}! 🔥\n\n${productDesc ? '✨ ' + productDesc + '\n' : ''}💰 ${price} aja guys!\n📍 ${business_name || 'Tempat kita'}\n\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '! ' : ''}Must try ${isWeekend ? 'weekend' : 'hari'} ini!\n\n#fyp #viral #${product?.name?.toLowerCase().replace(/\s/g, '') || 'recommended'}`,
          
          `Rahasia ${timeContext} produktif: ${product?.name || 'ini'} ✨\n\n${productDesc ? productDesc + '\n\n' : ''}${price} = best investment hari ini! 💯\n\n${business_name || 'Warung Kopi'} - ${locationName}\n${valueProposition ? '(' + valueProposition + ')' : ''}\n\n${isWeekend ? 'Perfect weekend companion! 🎊' : 'Gas sekarang sebelum sold out! 🏃'}\n\n#kopitiktok #fyp #murah #enak`,
          
          `Red flags: 🚩\n- Belum coba ${product?.name || 'menu hits'}\n- Lewat ${locationName} tapi skip ${business_name || 'tempat kita'}\n- ${isWeekend ? 'Weekend tanpa plan' : `${timeContext.charAt(0).toUpperCase() + timeContext.slice(1)} tanpa ${product?.name?.toLowerCase() || 'kopi'}`}\n\nGreen flags: ✅\n- ${price} ${valueProposition ? '(' + valueProposition + ')' : ''}\n- ${productDesc || 'Rasa juara, vibes oke'}\n- ${business_name || 'Tempat kita'} always ready!\n\nWhich one are you? 👀\n\n#redflags #greenflags #tiktokfood`
        ],
        formal: [
          `${product?.name || 'Produk unggulan'}\n${business_name || 'Warung Kopi'}\n\n${productDesc ? productDesc + '\n\n' : ''}Harga: ${price}\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : 'Kualitas terjamin'}\n\nLokasi: ${locationName}\n\n${currentSeason.name ? `Tersedia ${currentSeason.name}.` : 'Tersedia setiap hari.'}\n\n#coffee #quality #${locationName.toLowerCase().replace(/\s/g, '')}`,
          
          `Nikmati ${product?.name || 'menu spesial'} kami.\n\n${productDesc ? productDesc + '\n\n' : ''}• Harga: ${price}\n• ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : 'Standar tinggi'}\n• ${business_name || 'Warung Kopi'}\n• ${locationName}\n\nKualitas yang dapat Anda percaya.\n\n#profesional #berkualitas`,
          
          `${goal === 'product_intro' ? 'Produk baru untuk Anda.' : 'Menu favorit pelanggan.'}\n\n${product?.name || 'Menu spesial'}\n${price}\n\n${productDesc || 'Dibuat dengan teliti dan bahan berkualitas.'}\n\n${business_name || 'Warung Kopi'}, ${locationName}\n\n#recommended #trusted`
        ],
        humorous: [
          `Mood kamu hari ini:\n😴 ${isWeekend ? 'Ngantuk padahal weekend' : 'Ngantuk parah'}\n😑 Bete\n🤨 "What's the point?"\n\n${product?.name || 'Solusinya'}: EXISTS! 🎉\n\n${productDesc ? '✓ ' + productDesc + '\n' : ''}✓ ${price} = cheap therapy\n✓ ${business_name || 'Tempat kita'} - ${locationName}\n✓ ${valueProposition || 'Dijamin melek'}\n\nAfter effect:\n✅ Semangat 100%\n✅ Produktif mode: ON\n✅ Life = SORTED!\n\n${isWeekend ? '#weekendmood' : `#${timeContext}produktif`} #lucubanget`,
          
          `Aku: "Budget tipis nih"\n${product?.name || 'Menu ini'}: "${price} aja kok"\nAku: "Oh... oke bet!" 😍\n\n*After trying*\n\nAku: "WHY IS THIS SO GOOD?!" 🤯\n${productDesc ? 'Literally: ' + productDesc + '\n' : ''}Location: ${business_name || 'Warung Kopi'}, ${locationName}\n\n10/10 would recommend! ⭐⭐⭐⭐⭐\n(Actually 11/10 tapi TikTok nggak ada 11 bintang 😂)\n\n#murah #enak #recommended #fyp`,
          
          `Things that make life worth living:\n1. ${product?.name || 'Kopi enak'}\n2. ${price} price tag (WHAT?!)\n3. ${locationName} location (deket!)\n4. ${business_name || 'Warung Kopi'} vibes\n5. That's it, that's the list ✨\n\n${productDesc ? productDesc + '\n\n' : ''}${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '! ' : ''}${isWeekend ? 'Weekend blessing!' : 'Weekday savior!'}\n\nP.S. Jangan blame me kalo jadi langganan 😅\n\n#lifehack #mustry #viral`
        ]
      },
      facebook: {
        friendly: [
          `Halo teman-teman! ${timeEmoji}\n\n${isWeekend ? 'Weekend plan sorted!' : `${timeContext.charAt(0).toUpperCase() + timeContext.slice(1)} ini`} wajib coba ${product?.name || 'menu favorit'} kami!\n\n${productDesc ? '✨ ' + productDesc + '\n\n' : ''}💰 Harga special: ${price}${valueProposition ? ' (' + valueProposition + ')' : ''}\n📍 ${business_name || 'Warung Kopi'}, ${locationName}\n\n${currentSeason.name ? `Cocok banget untuk ${currentSeason.name}! ` : ''}${goal === 'weekend_promo' && isWeekend ? '🎉 Promo weekend - jangan sampai kehabisan!\n\n' : ''}Kami tunggu kedatangan Anda! 🙏`,
          
          `${timeContext === 'pagi' ? 'Selamat pagi!' : timeContext === 'siang' ? 'Selamat siang!' : timeContext === 'sore' ? 'Selamat sore!' : 'Selamat malam!'} ${timeEmoji}\n\nSiapa yang butuh ${product?.name || 'teman setia'}? 🙋‍♀️\n\n${productDesc ? productDesc + '\n\n' : ''}Hanya ${price}${valueProposition ? ' - ' + valueProposition : ''}\n\n${business_name || 'Warung Kopi'} di ${locationName} siap melayani Anda!\n\n${isWeekend ? 'Perfect untuk weekend rileks!' : 'Cocok menemani aktivitas hari ini!'}\n\n📲 DM atau langsung datang ke tempat kami!`,
          
          `📢 REKOMENDASI ${timeContext.toUpperCase()}!\n\n${product?.name || 'Menu hits'} yang bikin nagih! 😍\n\n${productDesc ? '👍 ' + productDesc + '\n' : ''}👍 ${price}${valueProposition ? ' (' + valueProposition + ')' : ''}\n👍 ${business_name || 'Warung Kopi'}\n👍 ${locationName}\n\n${currentSeason.theme ? `Sempurna untuk ${currentSeason.theme}! ` : ''}${isWeekend ? 'Weekend vibes on point! 🎉' : 'Must-try hari ini!'}\n\nAyo tag teman yang perlu ini! 👇`
        ],
        formal: [
          `${business_name || 'Warung Kopi'} mempersembahkan:\n\n${product?.name || 'Produk unggulan'}\n\n${productDesc ? productDesc + '\n\n' : ''}Dengan harga ${price}, Anda mendapatkan ${valueProposition || 'kualitas terbaik'}.\n\nLokasi: ${locationName}\n\n${currentSeason.name ? `Tersedia ${currentSeason.name}.` : 'Tersedia setiap hari.'}\n\nKami melayani dengan sepenuh hati.\nTerima kasih atas kepercayaan Anda.`,
          
          `Perkenalkan ${product?.name || 'menu spesial kami'}.\n\n${productDesc ? productDesc + '\n\n' : ''}Spesifikasi:\n• Harga: ${price}\n• ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : 'Standar kualitas tinggi'}\n• Lokasi: ${business_name || 'Warung Kopi'}, ${locationName}\n\n${goal === 'product_intro' ? 'Produk baru untuk Anda yang menghargai kualitas.' : 'Menu favorit pelanggan setia kami.'}\n\nInformasi lebih lanjut hubungi kami.`,
          
          `${product?.name || 'Menu berkualitas'}\n\n${productDesc || 'Dibuat dengan standar tinggi dan bahan pilihan.'}\n\nHarga: ${price}\n${valueProposition ? 'Kategori: ' + valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}\n\n${business_name || 'Warung Kopi'}\n${locationName}\n\nMelayani dengan profesional dan dedikasi.`
        ],
        humorous: [
          `Status update: Butuh ${product?.name || 'kopi'} SEKARANG! 😤☕\n\nReason:\n- ${isWeekend ? 'Weekend tanpa plan' : `${timeContext.charAt(0).toUpperCase() + timeContext.slice(1)} udah chaos`}\n- Energy level: 2%\n- Mood: 404 error\n\nSolusi: ${business_name || 'Warung Kopi'}!\n📍 ${locationName}\n💰 ${price} ${valueProposition ? '(' + valueProposition + ')' : ''}\n${productDesc ? '✨ ' + productDesc : ''}\n\nSide effect: Bahagia & produktif! 😎\n\n${isWeekend ? 'Weekend saved!' : 'Crisis averted!'} Like kalo relate! 👍`,
          
          `Orang bijak berkata:\n"Hidup tanpa ${product?.name || 'kopi'} itu hambar"\n\nSetuju? 👍 Like!\nGa setuju? 👍 Juga like! (Karena kamu belum coba yang ini 😆)\n\n${productDesc ? productDesc + '\n\n' : ''}${price} = Investment terbaik hari ini\n${business_name || 'Warung Kopi'} - ${locationName}\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '!\n\n' : '\n'}${isWeekend ? 'Weekend blessing!' : `Perfect ${timeContext} companion!`}\n\nP.S. Testimoni: "Enak parah!" - Everyone`,
          
          `Breaking News! 📰\n\n${product?.name || 'Menu legendaris'} ditemukan di ${business_name || 'Warung Kopi'}, ${locationName}!\n\nShocking facts:\n• Harga cuma ${price} 😱\n• ${productDesc || 'Rasa 10/10'}\n• ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + ' certified' : 'Quality certified'}\n• ${isWeekend ? 'Available for weekend consumption' : `Perfect ${timeContext} pick`}\n\nPublic reaction: "WHY IS THIS SO GOOD?!"\n\nBuruan sebelum viral! 🏃💨`
        ]
      },
      whatsapp: {
        friendly: [
          `${timeEmoji} *${product?.name || 'Menu Spesial'}* ${timeEmoji}\n\nHai! ${isWeekend ? 'Weekend special nih!' : `${timeContext.charAt(0).toUpperCase() + timeContext.slice(1)} ini cocok banget!`}\n\n${productDesc ? productDesc + '\n\n' : ''}Harga: *${price}*${valueProposition ? ' (' + valueProposition + ')' : ''}\n\n${goal === 'weekend_promo' && isWeekend ? '🎉 Promo Weekend Special!\n\n' : ''}📍 ${business_name || 'Warung Kopi'}, ${locationName}\n\nMau pesen? Langsung chat aja! 📲`,
          
          `Halo! ${timeEmoji}\n\n${product?.name || 'Menu hits'} lagi banyak peminatnya nih!\n\n${productDesc ? '✨ ' + productDesc + '\n' : ''}💰 Cuma *${price}*\n📍 ${locationName}\n\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '! ' : ''}${isWeekend ? 'Perfect untuk weekend!' : `Cocok buat ${timeContext} ini!`}\n\nYuk order sekarang!`,
          
          `${isWeekend ? '🎉 WEEKEND VIBES!' : `${timeContext.toUpperCase()} RECOMMENDATION!`}\n\n*${product?.name || 'Best seller'}* 🔥\n\n${productDesc || 'Yang pasti enak dan recommended!'}\n\nHarga: ${price}\nLokasi: ${business_name || 'Warung Kopi'}, ${locationName}\n\n${valueProposition ? '✓ ' + valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}✓ ${currentSeason.theme || 'Cocok untuk setiap waktu'}\n\nOrder yuk! 📲`
        ],
        formal: [
          `*${business_name || 'Warung Kopi'}*\n\nKami menawarkan:\n${product?.name || 'Produk unggulan'}\n\n${productDesc ? productDesc + '\n\n' : ''}Harga: ${price}\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}Lokasi: ${locationName}\n\n${currentSeason.name ? `Tersedia ${currentSeason.name}.` : 'Tersedia setiap hari.'}\n\nTerima kasih.`,
          
          `Produk berkualitas untuk Anda:\n\n*${product?.name || 'Menu spesial'}*\n\n${productDesc || 'Standar kualitas tinggi'}\n\nHarga: ${price}\n${business_name || 'Warung Kopi'}\n${locationName}\n\nInformasi lebih lanjut hubungi kami.`,
          
          `${product?.name || 'Menu terbaik'}\n\n${productDesc ? productDesc + '\n\n' : ''}Harga: ${price}\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}\n${business_name || 'Warung Kopi'}, ${locationName}\n\nMelayani dengan sepenuh hati.`
        ],
        humorous: [
          `⚠️ WARNING ⚠️\n\n${product?.name || 'Ini'} bikin ketagihan! 😅\n\nSymptoms after trying:\n✓ ${isWeekend ? 'Weekend happiness 100%' : 'Mood boost instant'}\n✓ Produktivitas naik drastis\n✓ Pengen balik lagi\n\n${productDesc ? productDesc + '\n\n' : ''}Dosis: ${price} per ${product?.name ? 'cup' : 'serving'}\nLokasi: ${business_name || 'Warung Kopi'}, ${locationName}\n\nSide effect: Bahagia terus 😂\n\nMau coba? Risiko tanggung sendiri ya! 😆`,
          
          `Mood kamu hari ini:\n😴 ${isWeekend ? 'Ngantuk padahal libur' : 'Ngantuk parah'}\n😑 Bete\n🤨 "Meh..."\n\nSOLUSI: *${product?.name || 'Ini'}*! ☕✨\n\n${productDesc ? productDesc + '\n\n' : ''}Harga: ${price} = Problem solved!\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '!\n' : ''}Lokasi: ${locationName}\n\n${business_name || 'Warung Kopi'} = Life saver! 🦸\n\nYuk order sebelum nyesel! 😄`,
          
          `Fun fact:\n${product?.name || 'Kopi'} + Kamu = Kombinasi sempurna! 💯\n\n${productDesc ? '✓ ' + productDesc + '\n' : ''}✓ ${price} (murah meriah!)\n✓ ${business_name || 'Warung Kopi'} - ${locationName}\n✓ ${valueProposition || 'Dijamin nagih'}\n\nMath doesn't lie! 🧮\n\n${isWeekend ? 'Weekend plan: SORTED! ✅' : `${timeContext.charAt(0).toUpperCase() + timeContext.slice(1)} ini wajib coba!`}\n\nOrder yuk! 📲`
        ]
      },
      marketplace: {
        friendly: [
          `${product?.name || 'Produk favorit'} - ${business_name || 'Warung Kopi'}\n\n${productDesc || 'Nikmat, berkualitas, harga terjangkau.'}\n\n${valueProposition ? '✨ ' + valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}💰 Hanya ${price}\n📍 ${locationName}\n\n${goal === 'weekend_promo' && isWeekend ? '🎉 Promo spesial weekend - stok terbatas!\n\n' : ''}${currentSeason.theme ? `Cocok untuk ${currentSeason.theme}!\n\n` : ''}✅ Stok ready\n✅ Fast response\n✅ Trusted seller\n\nOrder sekarang!`,
          
          `🔥 ${product?.name || 'Best seller'}!\n\n${productDesc ? productDesc + '\n\n' : ''}Spesifikasi:\n• ${valueProposition || 'Kualitas terjamin'}\n• Harga: ${price}\n• Lokasi: ${locationName}\n• ${business_name || 'Warung Kopi'}\n\n${isWeekend ? '⭐ Weekend special - banyak yang cari!\n' : '⭐ Must-have item!\n'}${currentSeason.name ? `⭐ Perfect untuk ${currentSeason.name}\n` : ''}\nPesan sekarang juga!`,
          
          `Rekomendasi: ${product?.name || 'Menu spesial'}\n\n${productDesc || 'Produk berkualitas yang banyak dicari!'}\n\n💯 ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : 'Recommended'}\n💯 Harga ${price}\n💯 ${business_name || 'Warung Kopi'} - ${locationName}\n💯 Pasti puas!\n\n${isWeekend ? '🎊 Available for weekend delivery!' : '📦 Ready stock!'}\n\nOrder yuk!`
        ],
        formal: [
          `${product?.name || 'Produk unggulan'}\n${business_name || 'Warung Kopi'}\n\n${productDesc ? productDesc + '\n\n' : ''}Spesifikasi:\n- ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : 'Kualitas terbaik'}\n- Proses ${product?.name?.toLowerCase().includes('kopi') ? 'brewing' : 'produksi'} higienis\n- Rasa terjamin\n\nHarga: ${price}\nLokasi: ${locationName}\n\n${currentSeason.name ? `Tersedia ${currentSeason.name}.` : 'Tersedia setiap hari.'}\n\nPesan sekarang.`,
          
          `${product?.name || 'Menu premium'}\n\nKeunggulan:\n✓ ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : 'Kualitas terbaik'}\n✓ Harga kompetitif ${price}\n✓ ${business_name || 'Warung Kopi'}\n✓ Lokasi strategis ${locationName}\n✓ Pelayanan memuaskan\n\n${productDesc || 'Standar tinggi untuk kepuasan Anda.'}\n\nTerpercaya dan profesional.`,
          
          `Produk ${product?.name || 'berkualitas'}\n\n${productDesc || 'Dibuat dengan standar tinggi'}\n\nHarga ${price}\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}\n${business_name || 'Warung Kopi'} - ${locationName}\n\nTerpercaya, banyak review positif.\n\nOrder dengan percaya diri.`
        ],
        humorous: [
          `${product?.name || 'Produk hits'} yang bikin ketagihan! 😍\n\n${productDesc ? productDesc + '\n\n' : ''}Testimoni real:\n"Enak banget, beli lagi!" ⭐⭐⭐⭐⭐\n"${price} ini harga beneran?" ⭐⭐⭐⭐⭐\n"Lokasi ${locationName} deket pula!" ⭐⭐⭐⭐⭐\n\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + ' certified! ' : ''}${business_name || 'Warung Kopi'}\n\n${isWeekend ? '🎉 Perfect weekend purchase!' : '⚡ Must-buy item!'}\n\nBuruan order sebelum nyesel!`,
          
          `Rahasia happy life:\n1. Beli ${product?.name || 'ini'}\n2. ${product?.name?.toLowerCase().includes('kopi') || product?.name?.toLowerCase().includes('teh') ? 'Minum' : 'Nikmati'}\n3. Bahagia\n4. Repeat! 😄\n\n${productDesc ? productDesc + '\n\n' : ''}💰 Cuma ${price} (WHAT?!)\n📍 ${business_name || 'Warung Kopi'}, ${locationName}\n✨ ${valueProposition || 'Worth every penny'}\n\n${isWeekend ? 'Weekend happiness guaranteed!' : 'Life-changing purchase awaits!'}\n\nYuk order!`,
          
          `Warning: ${product?.name || 'Produk ini'} bikin nagih! 🚨\n\n${productDesc ? '✓ ' + productDesc + '\n' : ''}✓ ${price} = best deal ever\n✓ ${valueProposition || 'Quality on point'}\n✓ ${business_name || 'Warung Kopi'} - ${locationName}\n\nSide effects:\n- Bahagia terus 😊\n- Pengen beli lagi 🔄\n- Recommend ke semua orang 📢\n\n${isWeekend ? 'Available for immediate weekend pleasure! 🎊' : 'Your happiness is one order away! ✨'}\n\nBerani coba? Order sekarang! 😎`
        ]
      }
    },
    description: {
      default: [
        `${product?.name || 'Produk unggulan'} kami dibuat dengan bahan pilihan terbaik. ${productDesc || 'Kualitas dijamin dan rasa yang nikmat.'}\n\nHarga: ${price}${valueProposition ? ' (' + valueProposition + ')' : ''}\nLokasi: ${business_name || 'Warung Kopi'}, ${locationName}\n\n${currentSeason.theme ? `Cocok untuk ${currentSeason.theme}. ` : ''}${isWeekend ? 'Perfect untuk weekend relaxation!' : 'Cocok menemani aktivitas Anda sehari-hari.'} ${instructions || ''}`,
        
        `Nikmati ${product?.name || 'produk spesial'} dengan cita rasa yang khas. ${productDesc || 'Dibuat dengan resep terbaik dan bahan berkualitas tinggi.'}\n\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + ' - ' : ''}Harga terjangkau: ${price}\n\n${business_name || 'Warung Kopi'} di ${locationName} sudah melayani ${isWeekend ? 'weekend customers' : 'pelanggan setia'} dengan dedikasi tinggi. ${currentSeason.name ? `Tersedia sepanjang ${currentSeason.name}.` : 'Tersedia setiap hari.'} ${instructions || ''}`,
        
        `${product?.name || 'Menu favorit'} yang selalu dinanti! ${productDesc || 'Rasa autentik yang membuat Anda ingin kembali lagi.'}\n\nDengan harga ${price}, Anda mendapatkan ${valueProposition || 'kualitas terbaik'}. ${business_name || 'Warung Kopi'} berlokasi di ${locationName} yang mudah dijangkau.\n\n${isWeekend ? 'Sempurna untuk weekend gathering!' : `Cocok untuk ${timeContext} Anda.`} ${currentSeason.theme ? `Nikmati ${currentSeason.theme} dengan ${product?.name || 'menu spesial'} kami!` : ''} ${instructions || ''}`
      ]
    },
    promo: {
      weekend_promo: [
        `🎉 ${isWeekend ? 'WEEKEND SPECIAL!' : 'PROMO SPESIAL!'} 🎉\n\n${product?.name || 'Menu favorit'} hanya ${price}!\n\n${productDesc ? productDesc + '\n\n' : ''}✨ ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}📍 ${business_name || 'Warung Kopi'}, ${locationName}\n${goal === 'weekend_promo' && isWeekend ? '\n⏰ Berlaku Sabtu-Minggu saja!' : '\n⏰ Promo terbatas!'}\n\nJangan lewatkan kesempatan ini! ${instructions || ''}`,
        
        `✨ ${isWeekend ? 'WEEKEND SALE' : 'FLASH SALE'} ✨\n\n${product?.name || 'Produk pilihan'}\nHarga spesial: ${price}\n\n${productDesc ? productDesc + '\n' : ''}${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '!\n' : ''}${business_name || 'Warung Kopi'} - ${locationName}\n\n${isWeekend ? '🎊 Perfect weekend deal!' : '⚡ Limited time only!'}\nAyo buruan order! ${instructions || ''}`,
        
        `🔥 ${isWeekend ? 'HOT WEEKEND DEAL!' : 'HOT PROMO!'} 🔥\n\n${product?.name || 'Best seller'} cuma ${price}\n\n${productDesc ? '✓ ' + productDesc + '\n' : ''}${valueProposition ? '✓ ' + valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}✓ ${business_name || 'Warung Kopi'}\n✓ ${locationName}\n\n${isWeekend ? '🎉 Available this weekend only!' : '⏰ Stok terbatas!'}\nPesan sekarang juga! ${instructions || ''}`
      ],
      product_intro: [
        `🌟 ${isWeekend ? 'WEEKEND LAUNCH!' : 'PRODUK BARU!'} 🌟\n\nPerkenalkan ${product?.name || 'menu terbaru'} kami!\n\n${productDesc ? productDesc + '\n\n' : ''}Harga launching: ${price}\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '!\n' : ''}\n📍 ${business_name || 'Warung Kopi'}, ${locationName}\n\n${currentSeason.theme ? `Perfect timing untuk ${currentSeason.theme}! ` : ''}Yang pertama coba, yang pertama tau enaknya! ${instructions || ''}`,
        
        `✨ ${isWeekend ? 'WEEKEND' : ''} NEW ARRIVAL ✨\n\n${product?.name || 'Produk fresh'} kini hadir!\n\n${productDesc ? productDesc + '\n\n' : ''}Harga ${price}\n${business_name || 'Warung Kopi'} - ${locationName}\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n\n' : '\n'}${isWeekend ? '🎊 Weekend exclusive!' : '⚡ Be the first to try!'} ${instructions || ''}`,
        
        `🎊 ${isWeekend ? 'WEEKEND' : ''} LAUNCHING SPECIAL 🎊\n\n${product?.name || 'Menu baru'} sudah ready!\n\n${productDesc ? productDesc + '\n\n' : ''}Harga intro: ${price}\n${valueProposition ? '(' + valueProposition + ')\n' : ''}\n${business_name || 'Warung Kopi'}\n${locationName}\n\n${isWeekend ? 'Launch weekend ini!' : 'Coba sekarang!'} ${currentSeason.name ? `Sempurna untuk ${currentSeason.name}!` : ''} ${instructions || ''}`
      ],
      growth: [
        `💚 ${isWeekend ? 'WEEKEND' : ''} SHARE & WIN! 💚\n\nBeli ${product?.name || 'produk favorit'} cuma ${price}\n\n${productDesc ? productDesc + '\n\n' : ''}📍 ${business_name || 'Warung Kopi'}, ${locationName}\n${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '!\n\n' : '\n'}${isWeekend ? '🎉 Weekend special + share = double happiness!' : 'Share post ini & tag 3 teman, dapatkan diskon special!'}\n\n${currentSeason.name ? `${currentSeason.name.charAt(0).toUpperCase() + currentSeason.name.slice(1)} makin seru!` : 'Yuk ikutan!'} ${instructions || ''}`,
        
        `📢 ${isWeekend ? 'WEEKEND' : ''} PROMO SPESIAL!\n\n${product?.name || 'Menu hits'} - ${price}\n\n${productDesc ? productDesc + '\n\n' : ''}${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}${business_name || 'Warung Kopi'} - ${locationName}\n\n${isWeekend ? '🎊 Follow & share untuk weekend deals lainnya!' : 'Follow & share untuk info promo lainnya!'}\n\nAyo ikutan! ${instructions || ''}`,
        
        `🎁 ${isWeekend ? 'WEEKEND' : ''} SPECIAL OFFER 🎁\n\n${product?.name || 'Produk unggulan'} hanya ${price}\n\n${productDesc ? productDesc + '\n\n' : ''}${valueProposition ? '✨ ' + valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) + '\n' : ''}📍 ${business_name || 'Warung Kopi'}\n📍 ${locationName}\n\n${isWeekend ? 'Tag temanmu untuk weekend hangout!' : 'Tag temanmu yang suka ' + (product?.name?.toLowerCase() || 'kopi') + '!'}\n\n${currentSeason.theme ? `${currentSeason.theme.charAt(0).toUpperCase() + currentSeason.theme.slice(1)} bareng teman! ` : 'Yuk ramaikan!'}${instructions || ''}`
      ]
    },
    ideas: {
      default: [
        `📸 Konten ${platform || 'Instagram'} untuk ${product?.name || 'produk'}:\n\n1. ${isWeekend ? 'Weekend vibes' : timeContext.charAt(0).toUpperCase() + timeContext.slice(1)} photo ${productDesc ? 'dengan' : 'aesthetic'} natural lighting ${timeEmoji}\n2. Behind-the-scenes ${product?.name?.toLowerCase().includes('kopi') ? 'brewing process' : 'pembuatan'}\n3. Customer testimonial & reactions 💬\n4. ${currentSeason.theme ? currentSeason.theme.charAt(0).toUpperCase() + currentSeason.theme.slice(1) + ' themed' : 'Lifestyle'} shot di ${locationName}\n5. ${product?.name || 'Product'} flat lay dengan props ${currentSeason.name || 'musiman'}\n\n🎬 Video Ideas:\n- Time-lapse ${isWeekend ? 'weekend rush hour' : timeContext + ' service'}\n- ${price} = ? (harga reveal dengan suspense)\n- Day in the life: ${business_name || 'Barista'}\n- "Why we love ${locationName}" testimonial series\n- ${valueProposition || 'Quality'} check: ingredient tour`,
        
        `💡 Content Calendar ${currentSeason.name ? `(${currentSeason.name})` : 'Minggu Ini'}:\n\nSenin:\n- Post: ${product?.name || 'Product'} photo + ${price} reveal\n- Story: ${timeContext === 'pagi' ? 'Morning motivation' : 'Good vibes'} quote\n\nSelasa:\n- Reels: Behind the scenes ${business_name || 'di tempat kita'}\n- Story: Poll "Kopi atau Teh?"\n\nRabu:\n- Post: Customer testimonial real\n- Story: ${locationName} local tips\n\nKamis:\n- Post: ${currentSeason.theme || 'Promo'} announcement\n- Story: Q&A about ${product?.name || 'menu favorit'}\n\nJumat:\n- Reels: ${isWeekend ? 'Weekend prep' : 'TGIF'} vibes\n- Story: Countdown ${isWeekend ? 'weekend promo' : 'flash sale'}\n\nSabtu:\n- Post: ${isWeekend ? 'Weekend special' : 'Product showcase'}\n- Story: Live from ${locationName}\n\nMinggu:\n- Post: User generated content\n- Story: "Thank you ${isWeekend ? 'weekend' : 'this week'}" message`,
        
        `🎨 Creative Content Ideas:\n\n📷 Photography:\n- Golden hour shot ${timeContext === 'sore' ? '(perfect timing!)' : ''} ${timeEmoji}\n- Flat lay: ${product?.name} + ${currentSeason.name || 'seasonal'} props\n- Action shot: ${product?.name?.toLowerCase().includes('kopi') ? 'Pour over' : 'Serving'} moment\n- Lifestyle: ${product?.name} at ${locationName}\n- Detail macro: texture & quality focus\n\n🎥 Video Content:\n- ${isWeekend ? 'Weekend' : timeContext.charAt(0).toUpperCase() + timeContext.slice(1)} ASMR: sounds of ${business_name || 'cafe'}\n- "${price} vs ?" price comparison\n- ${valueProposition || 'Quality'} journey documentary\n- Customer reactions (${isWeekend ? 'weekend edition' : 'real'})\n- ${locationName} neighborhood tour\n\n📝 Story Series:\n- "Why ${product?.name}?" daily facts\n- ${business_name || 'Team'} member spotlights\n- ${currentSeason.theme || 'Local'} recommendations\n- Myth vs Reality about ${product?.name?.toLowerCase().includes('kopi') ? 'coffee' : 'product'}`
      ]
    },
    hashtag: {
      instagram: [
        `#${product?.name?.toLowerCase().replace(/\s/g, '') || 'kopi'} #${business_name?.toLowerCase().replace(/\s/g, '') || 'warungkopi'} #${locationName.toLowerCase().replace(/\s/g, '')} #kopienak #kopiindonesia #coffeeshop #kopisusu #kopihits #baristaindonesia #coffeetime #coffeeaddict #kopikekinian #kedaikopi #ngopi #coffeelover #instacoffee #manualbrewing #espresso #latteart #coffeeoftheday #kopinusantara #anakkopi #hobikopi #coffeegram #kopitoleransi #kopipagi #coffeebreak #kopilokal #kedaikopi${locationName.toLowerCase().split(' ')[0]} #coffeeculture #kopiracik #specialtycoffee${isWeekend ? ' #weekend #weekendvibes' : ''}${currentSeason.name ? ' #' + currentSeason.name.replace(/\s/g, '') : ''}`,
        
        `#kopi #coffee #cafe #coffeeshop #kopihits #kopisusu #ngopi #coffeetime #coffeeaddict #coffeelovers #barista #kopikekinian #kopinusantara #latteart #espresso #cappuccino #manualbrewing #coffeeoftheday #instacoffee #coffeegram #anakkopi #kedaikopi #warungkopi #coffeeculture #coffeebreak #hobikopi #specialtycoffee #kopiracik #coffeelife #indonesiancoffee #${locationName.toLowerCase().replace(/\s/g, '')}coffee #${product?.name?.toLowerCase().replace(/\s/g, '') || 'kopisusu'}hits${timeContext === 'pagi' ? ' #morningcoffee #kopipagi' : timeContext === 'sore' ? ' #afternoonbreak #kopisore' : ''}${isWeekend ? ' #weekendcoffee #weekendvibes' : ''}`,
      ],
      tiktok: [
        `#kopi #coffee #fyp #fypシ #viral #trending #kopihits #kopisusu #warungkopi #coffeeshop #barista #ngopi #kopikekinian #coffeetiktok #kopiviral #foodtiktok #culinary #jajanankekinian #murah #enak #recommended #anakkopi #latteart #espresso #cafehits #kedaikopi #kopiindonesia #coffeetime #kopinusantara #baristatiktok #${locationName.toLowerCase().replace(/\s/g, '')} #${product?.name?.toLowerCase().replace(/\s/g, '') || 'kopisusu'}${isWeekend ? ' #weekend #weekendvibes' : ''}${timeContext === 'pagi' ? ' #pagi #morningvibes' : ''}${currentSeason.name ? ' #' + currentSeason.name.replace(/\s/g, '') : ''}`,
        
        `#fyp #foryou #foryoupage #viral #trending #kopi #coffee #kopihits #kopisusu #ngopi #coffeeshop #warungkopi #barista #kopikekinian #coffeeaddict #anakkopi #latteart #espresso #kedaikopi #cafehits #kopilokal #indonesiancoffee #coffeetok #baristalife #manualbrewing #specialtycoffee #kopiviral #foodie #culinary #recommended #${business_name?.toLowerCase().replace(/\s/g, '') || 'warungkopi'} #${locationName.toLowerCase().replace(/\s/g, '')}viral${isWeekend ? ' #weekendplan #sabtu #minggu' : ''}${timeContext === 'pagi' ? ' #sarapan #breakfast' : timeContext === 'siang' ? ' #lunch #lunchtime' : ''}`,
      ],
      facebook: [
        `#kopi #coffee #warungkopi #kedaikopi #coffeeshop #kopihits #kopisusu #ngopi #barista #coffeelovers #coffeeaddict #kopikekinian #kopiindonesia #latteart #espresso #manualbrewing #anakkopi #coffeetime #specialtycoffee #indonesiancoffee #coffeeculture #hobikopi #kopilokal #kedaikopi${locationName.toLowerCase().split(' ')[0]} #cafe${locationName.toLowerCase().split(' ')[0]} #kuliner #jajanan${locationName.toLowerCase().split(' ')[0]} #recommended #kopinusantara #coffeebreak #${business_name?.toLowerCase().replace(/\s/g, '') || 'warungkopi'}${isWeekend ? ' #weekend #liburan' : ''}${currentSeason.name ? ' #' + currentSeason.name.replace(/\s/g, '') : ''}`,
        
        `#kopienak #warungkopi #coffeeshop #ngopi #kopisusu #barista #kedaikopi #kopiindonesia #coffeelovers #latteart #espresso #cappuccino #anakkopi #kopihits #coffeetime #manualbrewing #specialtycoffee #coffeeaddict #kopilokal #indonesiancoffee #coffeeculture #hobikopi #baristalife #coffeebreak #kuliner #recommended #cafehits #kopiracik #kopinusantara #coffeeoftheday #${locationName.toLowerCase().replace(/\s/g, '')}kuliner #${product?.name?.toLowerCase().replace(/\s/g, '') || 'kopisusu'}enak${isWeekend ? ' #weekendplan' : ''}${timeContext === 'pagi' ? ' #sarapan' : ''}`,
      ]
    },
    calendar: {
      default: [
        `📅 KALENDER KONTEN - ${currentSeason.name ? currentSeason.name.toUpperCase() : 'MINGGU INI'}\n\nSenin ${timeEmoji}:\n- Post: ${product?.name || 'Product photo'} dengan ${timeContext} vibes\n- Story: "Monday motivation" + ${price} reveal\n\nSelasa:\n- Reels: Behind the scenes ${business_name || 'di tempat kita'}\n- Story: ${currentSeason.theme ? currentSeason.theme.charAt(0).toUpperCase() + currentSeason.theme.slice(1) : 'Interactive'} polling\n\nRabu:\n- Post: Customer testimonial real dari ${locationName}\n- Story: Tips & tricks ${product?.name?.toLowerCase().includes('kopi') ? 'brewing' : 'enjoying'}\n\nKamis:\n- Post: ${goal === 'weekend_promo' ? 'Weekend promo announcement' : 'Value proposition'} - ${valueProposition || 'quality focus'}\n- Story: Q&A session live\n\nJumat ${isWeekend ? '🎉' : ''}:\n- Reels: ${isWeekend ? 'Weekend prep' : 'TGIF'} vibes + ${product?.name}\n- Story: Countdown ${isWeekend ? 'weekend deals' : 'flash sale'}\n\nSabtu ${isWeekend ? '🎊' : ''}:\n- Post: ${isWeekend ? 'Weekend special showcase' : 'Product highlight'}\n- Story: Live update dari ${locationName}\n\nMinggu:\n- Post: User generated content compilation\n- Story: "Thank you" message + next week teaser`,
        
        `🗓️ CONTENT PLAN ${currentSeason.name ? currentSeason.name.toUpperCase() : 'BULAN INI'}\n\nMinggu 1:\n- Launch: ${product?.name || 'Featured product'}\n- Theme: ${currentSeason.theme || 'Fresh start'}\n- Focus: ${price} value proposition\n- Location spotlight: ${locationName}\n\nMinggu 2:\n- Behind-the-scenes ${business_name || 'operation'}\n- ${valueProposition ? valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : 'Quality'} journey\n- Customer stories from ${locationName}\n- ${isWeekend ? 'Weekend special' : 'Mid-month'} promo\n\nMinggu 3:\n- Product deep-dive: ${product?.name}\n- ${product?.name?.toLowerCase().includes('kopi') ? 'Brewing' : 'Preparation'} tutorial\n- Collab with ${locationName} community\n- ${currentSeason.theme || 'Lifestyle'} content series\n\nMinggu 4:\n- ${goal === 'weekend_promo' ? 'Month-end promo' : 'Monthly highlight'}\n- Best moments compilation\n- Thank you message\n- Next month teaser (${currentSeason.theme ? currentSeason.theme : 'exciting updates'})`,
        
        `📋 POSTING SCHEDULE ${currentSeason.name ? '- ' + currentSeason.name.toUpperCase() : ''}\n\nSetiap Hari:\n- Story ${timeContext} (${hour}:00-${hour+2}:00)\n  → ${timeContext === 'pagi' ? 'Morning vibes + menu showcase' : timeContext === 'siang' ? 'Lunch time deals' : timeContext === 'sore' ? 'Afternoon break reminder' : 'Evening relaxation'}\n- Story prime time (${isWeekend ? '17:00-19:00' : '18:00-20:00'})\n  → ${isWeekend ? 'Weekend activities' : 'After work chilltime'}\n\n3x Seminggu:\n- Feed post (Senin, Rabu, Jumat)\n  → ${product?.name} showcase, ${valueProposition || 'quality'} focus, ${locationName} features\n- Reels (Selasa, Kamis, Sabtu)\n  → Trending audio, ${business_name || 'brand'} personality, ${currentSeason.theme || 'lifestyle'} content\n\nMingguan:\n- Live session (${isWeekend ? 'Minggu' : 'Jumat'} ${isWeekend ? '15:00' : '17:00'})\n  → Q&A, ${product?.name} demo, community interaction\n- Giveaway/Contest announcement\n  → ${goal === 'growth' ? 'Share & tag contest' : 'Best photo contest'}\n\nBulanan:\n- Major promo campaign\n- ${currentSeason.name ? currentSeason.name.charAt(0).toUpperCase() + currentSeason.name.slice(1) : 'Seasonal'} event\n- Monthly performance report\n- ${locationName} community spotlight`
      ]
    },
    cta: {
      default: [
        `${isWeekend ? '🎉 Weekend' : '📲'} Order sekarang!\n\n${business_name || 'Warung Kopi'}\n📍 ${locationName}\n💬 DM Instagram\n📱 WA: 0812-3456-7890\n\n${isWeekend ? 'Available all weekend!' : `Open ${timeContext} ini!`}`,
        
        `Yuk mampir! ${timeEmoji}\n\n${product?.name || 'Menu spesial'} ${price}\n📍 ${locationName}\n⏰ Buka setiap hari ${isWeekend ? '(weekend siap melayani!)' : '07.00-22.00'}\n\nPesan via:\n👉 DM langsung\n👉 WA 0812-3456-7890\n👉 ${business_name || 'Warung Kopi'}`,
        
        `${isWeekend ? '🎊 Weekend' : '⚡ Fast'} Order!\n\n💬 DM Instagram @${business_name?.toLowerCase().replace(/\s/g, '') || 'warungkopi'}\n📲 WhatsApp: 0812-3456-7890\n📍 ${locationName} (${business_name || 'Warung Kopi'})\n\n${isWeekend ? '✅ Weekend delivery ready' : '✅ Quick response'}\n${valueProposition ? '✅ ' + valueProposition.charAt(0).toUpperCase() + valueProposition.slice(1) : '✅ Quality guaranteed'}`,
        
        `Mau pesen? Gampang! 😊\n\n1️⃣ Klik link di bio\n2️⃣ DM langsung\n3️⃣ WA 0812-3456-7890\n4️⃣ Langsung ke ${locationName}\n\n${business_name || 'Warung Kopi'} siap melayani!\n${isWeekend ? '🎉 Weekend service available!' : '⚡ Fast response guarantee!'}`,
        
        `Don't wait! Order now! 🚀\n\n${product?.name} ${price}\n📱 Fast response guaranteed\n🚚 ${isWeekend ? 'Weekend' : 'Same day'} delivery available\n💳 Payment easy & secure\n\n${business_name || 'Warung Kopi'}\n${locationName}\nHub: 0812-3456-7890`
      ]
    }
  };

  // Get template based on content type, platform, and tone
  let selectedTemplates = [];
  
  if (content_type === 'caption') {
    selectedTemplates = templates.caption[platform]?.[tone] || templates.caption.instagram.friendly;
  } else if (content_type === 'description') {
    selectedTemplates = templates.description.default;
  } else if (content_type === 'promo') {
    selectedTemplates = templates.promo[goal] || templates.promo.weekend_promo;
  } else if (content_type === 'ideas') {
    selectedTemplates = templates.ideas.default;
  } else if (content_type === 'hashtag') {
    selectedTemplates = templates.hashtag[platform] || templates.hashtag.instagram;
  } else if (content_type === 'calendar') {
    selectedTemplates = templates.calendar.default;
  } else if (content_type === 'cta') {
    selectedTemplates = templates.cta.default;
  }

  // Generate 3 versions
  const versions = [];
  for (let i = 0; i < 3; i++) {
    const template = selectedTemplates[i % selectedTemplates.length];
    
    // Extract title, body, cta from template
    let title = '';
    let body = template;
    let cta = '';
    let hashtags = [];

    // For caption, extract first line as title
    if (content_type === 'caption') {
      const lines = template.split('\n');
      title = lines[0].replace(/[🎉✨☕💛😍🔥🌟📍💬👋☀️😤😂📰⚠️🌈💯🎊💚📢🎁☀🌤🌙⭐]/g, '').trim();
      body = lines.slice(1).join('\n').trim();
      
      // Extract hashtags if present
      const hashtagMatch = body.match(/#\w+/g);
      if (hashtagMatch) {
        hashtags = hashtagMatch;
        body = body.replace(/#\w+/g, '').trim();
      }
    } else if (content_type === 'description') {
      title = `Deskripsi ${product?.name || 'Produk'}`;
      body = template;
    } else if (content_type === 'promo') {
      const lines = template.split('\n');
      title = lines[0].replace(/[🎉✨☕💛😍🔥🌟📍💬👋☀️😤😂📰⚠️🌈💯🎊💚📢🎁]/g, '').trim();
      body = lines.slice(1).join('\n').trim();
    } else if (content_type === 'hashtag') {
      title = `Hashtag untuk ${platform}`;
      hashtags = template.split(' ').filter(h => h.startsWith('#'));
      body = `Gunakan hashtag berikut untuk meningkatkan reach konten Anda di ${platform}:`;
    } else if (content_type === 'ideas') {
      title = `Ide Konten ${currentSeason.name ? '- ' + currentSeason.name.charAt(0).toUpperCase() + currentSeason.name.slice(1) : ''}`;
      body = template;
    } else if (content_type === 'calendar') {
      title = `Kalender Konten ${currentSeason.name ? '- ' + currentSeason.name.charAt(0).toUpperCase() + currentSeason.name.slice(1) : ''}`;
      body = template;
    } else if (content_type === 'cta') {
      title = 'Call-to-Action';
      body = template;
      cta = template;
    }

    // Extract CTA from body
    if (!cta && content_type !== 'hashtag' && content_type !== 'calendar' && content_type !== 'ideas') {
      const ctaPatterns = [
        /yuk.*!/gi,
        /order.*!/gi,
        /pesan.*!/gi,
        /hub.*!/gi,
        /buruan.*!/gi,
        /ayo.*!/gi,
        /dm.*!/gi,
        /wa.*!/gi
      ];
      
      for (const pattern of ctaPatterns) {
        const match = body.match(pattern);
        if (match && !cta) {
          cta = match[0];
          break;
        }
      }
      
      if (!cta) {
        cta = templates.cta.default[i % templates.cta.default.length];
      }
    }

    versions.push({
      title: title.substring(0, 100),
      body: body.trim(),
      cta: cta.trim(),
      hashtags: hashtags.slice(0, 10)
    });
  }

  return versions;
}
  
  // Rule-based content templates
  const templates = {
    caption: {
      instagram: {
        friendly: [
          `${product?.name || 'Produk favorit'} yang bikin harimu lebih cerah! ☕✨\n\nHarga mulai ${formatPrice(product?.selling_price)} aja.\n\n📍 ${params.business_name || 'Warung Kopi'}\n💬 Komentar favoritmu di bawah ya!`,
          `Siapa yang suka ${product?.name || 'menu ini'}? 🙋‍♀️\n\n${goal === 'weekend_promo' ? '🎉 Promo Weekend Special!' : ''}\n\nHarga cuma ${formatPrice(product?.selling_price)}!\n\nYuk mampir!`,
          `Mood boost pagi ini: ${product?.name || 'menu spesial'} kami! ☕💛\n\nEnak, affordable, bikin nagih.\nHarga ${formatPrice(product?.selling_price)}.\n\n${params.business_name || 'Warung Kopi'} - tempat nongkrong paling asik!`
        ],
        formal: [
          `Perkenalkan ${product?.name || 'produk unggulan kami'}.\n\nDibuat dengan bahan pilihan, cita rasa terjamin.\n\nHarga: ${formatPrice(product?.selling_price)}\n\n${params.business_name || 'Warung Kopi'}\nMelayani dengan sepenuh hati.`,
          `${product?.name || 'Produk terbaik'} kini tersedia.\n\n${goal === 'product_intro' ? 'Produk baru untuk Anda yang menghargai kualitas.' : ''}\n\nInformasi lebih lanjut hubungi kami.`,
          `Kualitas premium dengan harga terjangkau.\n\n${product?.name || 'Menu spesial'} - ${formatPrice(product?.selling_price)}\n\n${params.business_name || 'Warung Kopi'}`
        ],
        humorous: [
          `Kantuk datang? ${product?.name || 'Ini'} solusinya! 😴☕\n\nDijamin melek sampai besok (ga juga sih 😂)\n\nCuma ${formatPrice(product?.selling_price)}!\n\nYuk gas ke ${params.business_name || 'tempat kami'}!`,
          `Fun fact: ${product?.name || 'menu ini'} bikin hidup lebih indah 🌈\n\nGa percaya? Cobain aja sendiri!\n\nHarga ${formatPrice(product?.selling_price)} = happiness level 100 😎`,
          `Warning ⚠️\n\n${product?.name || 'Produk ini'} highly addictive!\n\nSide effect: ketagihan, mau beli terus 😅\n\nHarga ${formatPrice(product?.selling_price)}\n\n${params.business_name || 'Warung Kopi'}`
        ]
      },
      tiktok: {
        friendly: [
          `POV: Lagi pengen ${product?.name || 'sesuatu yang enak'} 🤤\n\nLangsung cusss ke ${params.business_name || 'kita'}!\n\nHarga ${formatPrice(product?.selling_price)} worth it banget!\n\n#warungkopi #kopienak #recommendedplace`,
          `${product?.name || 'Menu hits'} yang wajib dicoba! 🔥\n\nRasanya juara, harga terjangkau.\n\n${formatPrice(product?.selling_price)} aja guys!\n\n#fyp #foodie #kopihits`,
          `${goal === 'weekend_promo' ? '🎉 WEEKEND PROMO!' : '✨ Menu favorit'}\n\n${product?.name || 'Yang ini'} always on demand!\n\nCuma ${formatPrice(product?.selling_price)}\n\nBuruan sebelum habis!\n\n#viral #kopiviral #murah`
        ],
        formal: [
          `${product?.name || 'Produk unggulan'}.\n\nKualitas terjamin, harga bersahabat.\n\n${formatPrice(product?.selling_price)}\n\n${params.business_name || 'Warung Kopi'}`,
          `Nikmati ${product?.name || 'menu spesial'} kami.\n\nDibuat dengan teliti dan bahan berkualitas.\n\nHarga ${formatPrice(product?.selling_price)}\n\n#coffee #quality`,
          `${goal === 'product_intro' ? 'Produk baru untuk Anda.' : 'Menu favorit pelanggan.'}\n\n${product?.name || 'Menu spesial'} - ${formatPrice(product?.selling_price)}\n\n${params.business_name || 'Warung Kopi'}`
        ],
        humorous: [
          `Aku, kamu, dan ${product?.name || 'secangkir kopi'} 👉👈\n\nLove story paling indah cuma ${formatPrice(product?.selling_price)} 😍\n\n#jokes #kopikekinian #lucu`,
          `Red flag: belum coba ${product?.name || 'ini'} 🚩\n\nGreen flag: langsung ke ${params.business_name || 'tempat kita'} sekarang! ✅\n\nHarga ${formatPrice(product?.selling_price)}\n\n#redflags #funny #viral`,
          `${product?.name || 'Menu legendaris'} yang bikin mantan nyesel putus 😂\n\nCuma ${formatPrice(product?.selling_price)}\n\nEffect-nya luar biasa!\n\n#lucubanget #fyp #kopi`
        ]
      },
      facebook: {
        friendly: [
          `Halo teman-teman! 👋\n\n${product?.name || 'Menu favorit'} kami siap menemani hari Anda.\n\nHarga spesial: ${formatPrice(product?.selling_price)}\n\n${goal === 'weekend_promo' ? '🎉 Promo Weekend - jangan sampai kehabisan!' : ''}\n\nKami tunggu kedatangan Anda di ${params.business_name || 'Warung Kopi'}! ☕`,
          `Selamat pagi! ☕☀️\n\nMulai hari dengan ${product?.name || 'secangkir kopi nikmat'}?\n\nHanya ${formatPrice(product?.selling_price)}\n\nAyo mampir ke ${params.business_name || 'tempat kami'}!`,
          `${product?.name || 'Menu hits'} yang bikin nagih! 😍\n\nHarga terjangkau ${formatPrice(product?.selling_price)}\n\n${params.business_name || 'Warung Kopi'} - tempat nongkrong paling nyaman!`
        ],
        formal: [
          `${params.business_name || 'Warung Kopi'} mempersembahkan:\n\n${product?.name || 'Produk unggulan'}\n\nDengan harga ${formatPrice(product?.selling_price)}, Anda mendapatkan kualitas terbaik.\n\nKami melayani dengan sepenuh hati.`,
          `Perkenalkan ${product?.name || 'menu spesial kami'}.\n\nDibuat dari bahan pilihan dengan standar kualitas tinggi.\n\nHarga: ${formatPrice(product?.selling_price)}\n\nTerima kasih atas kepercayaan Anda.`,
          `${goal === 'product_intro' ? 'Produk baru telah hadir.' : 'Menu favorit pelanggan setia kami.'}\n\n${product?.name || 'Menu spesial'}\nHarga: ${formatPrice(product?.selling_price)}\n\n${params.business_name || 'Warung Kopi'}`
        ],
        humorous: [
          `Status: Butuh ${product?.name || 'kopi'} SEKARANG! 😤☕\n\nSolusi: Langsung ke ${params.business_name || 'tempat kita'}!\n\nHarga: ${formatPrice(product?.selling_price)}\n\nSide effect: Ketagihan 😂`,
          `Orang bijak berkata:\n"Hidup tanpa ${product?.name || 'kopi'} itu hambar"\n\nSetuju? Like!\nGa setuju? Juga like! 😆\n\nCuma ${formatPrice(product?.selling_price)} lho!`,
          `Breaking News! 📰\n\n${product?.name || 'Menu legendaris'} ditemukan di ${params.business_name || 'Warung Kopi'}!\n\nHarga shock: ${formatPrice(product?.selling_price)} aja! 😱\n\nBuruan sebelum viral!`
        ]
      },
      whatsapp: {
        friendly: [
          `🌟 *${product?.name || 'Menu Spesial'}* 🌟\n\nHai! Kami punya menu favorit yang cocok buat kamu.\n\nHarga: *${formatPrice(product?.selling_price)}*\n\n${goal === 'weekend_promo' ? '🎉 Promo Weekend Special!' : ''}\n\nPesan sekarang ya! 📲`,
          `Halo! ☕\n\n${product?.name || 'Menu hits'} kami lagi banyak peminatnya nih!\n\nHarga cuma *${formatPrice(product?.selling_price)}*\n\nMau pesen? Langsung chat aja!`,
          `Morning vibes dengan *${product?.name || 'kopi nikmat'}* ☀️☕\n\nHarga: ${formatPrice(product?.selling_price)}\n\nYuk order sekarang!`
        ],
        formal: [
          `*${params.business_name || 'Warung Kopi'}*\n\nKami menawarkan:\n${product?.name || 'Produk unggulan'}\n\nHarga: ${formatPrice(product?.selling_price)}\n\nTerima kasih.`,
          `Produk berkualitas untuk Anda:\n\n*${product?.name || 'Menu spesial'}*\n${formatPrice(product?.selling_price)}\n\nInformasi lebih lanjut hubungi kami.`,
          `${product?.name || 'Menu terbaik'}\n\nHarga: ${formatPrice(product?.selling_price)}\n\n${params.business_name || 'Warung Kopi'}\nMelayani dengan sepenuh hati.`
        ],
        humorous: [
          `⚠️ WARNING ⚠️\n\n${product?.name || 'Ini'} bikin ketagihan! 😅\n\nDosis: ${formatPrice(product?.selling_price)} per cup\n\nSide effect: Bahagia terus 😂\n\nMau coba?`,
          `Mood kamu hari ini:\n😴 Ngantuk?\n😑 Bete?\n\nSolusinya: *${product?.name || 'Kopi kami'}*! ☕\n\nHarga ${formatPrice(product?.selling_price)} = Problem solved! 😎`,
          `Fun fact:\n${product?.name || 'Kopi'} + Kamu = Kombinasi sempurna! 💯\n\nHarga cuma ${formatPrice(product?.selling_price)}\n\nYuk cobain! 😄`
        ]
      },
      marketplace: {
        friendly: [
          `${product?.name || 'Produk favorit'} kami!\n\nNikmat, berkualitas, harga terjangkau.\n\nHanya ${formatPrice(product?.selling_price)}\n\n${goal === 'weekend_promo' ? 'Promo spesial weekend - stok terbatas!' : 'Stok ready!'}\n\nOrder sekarang!`,
          `${product?.name || 'Best seller'} yang banyak dicari!\n\nHarga ${formatPrice(product?.selling_price)}\n\nKualitas dijamin, pelanggan puas.\n\nPesan sekarang juga!`,
          `Rekomendasi: ${product?.name || 'Menu spesial'}\n\nHarga ${formatPrice(product?.selling_price)}\n\nCocok untuk kamu yang suka kualitas!\n\nOrder yuk!`
        ],
        formal: [
          `${product?.name || 'Produk unggulan'}\n\nSpesifikasi:\n- Bahan berkualitas tinggi\n- Proses produksi higienis\n- Rasa terjamin\n\nHarga: ${formatPrice(product?.selling_price)}\n\nPesan sekarang.`,
          `${product?.name || 'Menu premium'}\n\nKeunggulan:\n✓ Kualitas terbaik\n✓ Harga kompetitif\n✓ Pelayanan memuaskan\n\nHarga: ${formatPrice(product?.selling_price)}`,
          `Produk ${product?.name || 'berkualitas'}\n\nHarga ${formatPrice(product?.selling_price)}\n\nTerpercaya, banyak review positif.\n\nOrder dengan percaya diri.`
        ],
        humorous: [
          `${product?.name || 'Produk hits'} yang bikin ketagihan! 😍\n\nTestimoni: "Enak banget, beli lagi!" ⭐⭐⭐⭐⭐\n\nHarga ${formatPrice(product?.selling_price)}\n\nBuruan order sebelum nyesel!`,
          `Rahasia happy life:\n1. Beli ${product?.name || 'ini'}\n2. Nikmati\n3. Repeat! 😄\n\nHarga cuma ${formatPrice(product?.selling_price)}\n\nYuk order!`,
          `Warning: ${product?.name || 'Produk ini'} bikin nagih! 🚨\n\nHarga ${formatPrice(product?.selling_price)}\n\nBerani coba? Order sekarang! 😎`
        ]
      }
    },
    description: {
      default: [
        `${product?.name || 'Produk unggulan'} kami dibuat dengan bahan pilihan terbaik. ${product?.description || 'Kualitas dijamin dan rasa yang nikmat.'}\n\nHarga: ${formatPrice(product?.selling_price)}\n\nCocok untuk menemani aktivitas Anda sehari-hari. ${instructions || ''}`,
        `Nikmati ${product?.name || 'produk spesial'} dengan cita rasa yang khas. Dibuat dengan resep terbaik dan bahan berkualitas tinggi.\n\nHarga terjangkau: ${formatPrice(product?.selling_price)}\n\nSudah banyak pelanggan yang puas! ${instructions || ''}`,
        `${product?.name || 'Menu favorit'} yang selalu dinanti! ${product?.description || 'Rasa autentik yang membuat Anda ingin kembali lagi.'}\n\nDengan harga ${formatPrice(product?.selling_price)}, Anda mendapatkan kualitas terbaik. ${instructions || ''}`
      ]
    },
    promo: {
      weekend_promo: [
        `🎉 PROMO WEEKEND SPECIAL! 🎉\n\n${product?.name || 'Menu favorit'} hanya ${formatPrice(product?.selling_price)}!\n\n${goal === 'weekend_promo' ? 'Berlaku Sabtu-Minggu saja!' : ''}\n\nJangan lewatkan kesempatan ini!\n\n📍 ${params.business_name || 'Warung Kopi'}`,
        `✨ WEEKEND SALE ✨\n\n${product?.name || 'Produk pilihan'}\nHarga spesial: ${formatPrice(product?.selling_price)}\n\nPromo terbatas!\nAyo buruan order! ${instructions || ''}`,
        `🔥 HOT DEAL WEEKEND! 🔥\n\n${product?.name || 'Best seller'} cuma ${formatPrice(product?.selling_price)}\n\nStok terbatas!\nPesan sekarang juga!`
      ],
      product_intro: [
        `🌟 PRODUK BARU! 🌟\n\nPerkenalkan ${product?.name || 'menu terbaru'} kami!\n\nHarga launching: ${formatPrice(product?.selling_price)}\n\nYang pertama coba, yang pertama tau enaknya! ${instructions || ''}`,
        `✨ NEW ARRIVAL ✨\n\n${product?.name || 'Produk fresh'} kini hadir!\n\nHarga ${formatPrice(product?.selling_price)}\n\nBe the first to try!`,
        `🎊 LAUNCHING SPECIAL 🎊\n\n${product?.name || 'Menu baru'} sudah ready!\n\nHarga intro: ${formatPrice(product?.selling_price)}\n\nCoba sekarang! ${instructions || ''}`
      ],
      growth: [
        `💚 SHARE & WIN! 💚\n\nBeli ${product?.name || 'produk favorit'} cuma ${formatPrice(product?.selling_price)}\n\nShare post ini & tag 3 teman, dapatkan diskon special!\n\n${params.business_name || 'Warung Kopi'}`,
        `📢 PROMO SPESIAL!\n\n${product?.name || 'Menu hits'} - ${formatPrice(product?.selling_price)}\n\nFollow & share untuk info promo lainnya!\n\nAyo ikutan! ${instructions || ''}`,
        `🎁 SPECIAL OFFER 🎁\n\n${product?.name || 'Produk unggulan'} hanya ${formatPrice(product?.selling_price)}\n\nTag temanmu yang suka kopi!\n\nYuk ramaikan!`
      ]
    },
    ideas: {
      default: [
        `📸 Konten Instagram:\n- Foto ${product?.name || 'produk'} dengan lighting natural\n- Carousel sebelum-sesudah\n- Reels proses pembuatan\n- Story polling "Kopi atau Teh?"\n- Behind the scenes\n\n🎬 Konten TikTok:\n- Challenge #Kopi${platform}Challenge\n- Trending audio + product\n- Day in the life barista\n- Customer testimonial\n- Fun facts tentang kopi`,
        `💡 Ide Konten Minggu Ini:\n\n1. Tutorial cara brewing perfect ${product?.name || 'kopi'}\n2. Customer favorite picks\n3. Weekend special promo\n4. Meet the team\n5. Product comparison\n6. Tips menikmati kopi\n7. User generated content repost`,
        `🎨 Konten Kreatif:\n- Flat lay ${product?.name || 'menu'}\n- Time-lapse pembuatan\n- Before-after editing\n- Product styling tips\n- Q&A session\n- Giveaway campaign\n- Collab dengan influencer lokal`
      ]
    },
    hashtag: {
      instagram: [
        `#warungkopi #kopienak #kopiindonesia #coffeeshop #kopisusu #kopihits #baristaindonesia #coffeetime #coffeeaddict #kopikekinian #kedaikopi #ngopi #coffeelover #instacoffee #manualbrewing #espresso #latteart #coffeeoftheday #kopinusantara #anakkopi #hobikopi #coffeegram #kopitoleransi #kopipagi #coffeebreak #kopilokal #kedaikopibandung #coffeeculture #kopiracik #specialtycoffee`,
        `#kopi #coffee #cafe #coffeeshop #kopihits #kopisusu #ngopi #coffeetime #coffeeaddict #coffeelovers #barista #kopikekinian #kopinusantara #latteart #espresso #cappuccino #manualbrewing #coffeeoftheday #instacoffee #coffeegram #anakkopi #kedaikopi #warungkopi #coffeeculture #coffeebreak #hobikopi #specialtycoffee #kopiracik #coffeelife #indonesiancoffee`
      ],
      tiktok: [
        `#kopi #coffee #fyp #fypシ #viral #trending #kopihits #kopisusu #warungkopi #coffeeshop #barista #ngopi #kopikekinian #coffeetiktok #kopiviral #foodtiktok #culinary #jajanankekinian #murah #enak #recommended #anakkopi #latteart #espresso #cafehits #kedaikopi #kopiindonesia #coffeetime #kopinusantara #baristatiktok`,
        `#fyp #foryou #foryoupage #viral #trending #kopi #coffee #kopihits #kopisusu #ngopi #coffeeshop #warungkopi #barista #kopikekinian #coffeeaddict #anakkopi #latteart #espresso #kedaikopi #cafehits #kopilokal #indonesiancoffee #coffeetok #baristalife #manualbrewing #specialtycoffee #kopiviral #foodie #culinary #recommended`
      ],
      facebook: [
        `#kopi #coffee #warungkopi #kedaikopi #coffeeshop #kopihits #kopisusu #ngopi #barista #coffeelovers #coffeeaddict #kopikekinian #kopiindonesia #latteart #espresso #manualbrewing #anakkopi #coffeetime #specialtycoffee #indonesiancoffee #coffeeculture #hobikopi #kopilokal #kedaikopibandung #cafebandung #kuliner #jajananbandung #recommended #kopinusantara #coffeebreak`,
        `#kopienak #warungkopi #coffeeshop #ngopi #kopisusu #barista #kedaikopi #kopiindonesia #coffeelovers #latteart #espresso #cappuccino #anakkopi #kopihits #coffeetime #manualbrewing #specialtycoffee #coffeeaddict #kopilokal #indonesiancoffee #coffeeculture #hobikopi #baristalife #coffeebreak #kuliner #recommended #cafehits #kopiracik #kopinusantara #coffeeoftheday`
      ]
    },
    calendar: {
      default: [
        `📅 KALENDER KONTEN - MINGGU INI\n\nSenin:\n- Post: Product photo ${product?.name || 'menu unggulan'}\n- Story: Good morning motivation\n\nSelasa:\n- Reels: Behind the scenes\n- Story: Polling interaktif\n\nRabu:\n- Post: Customer testimonial\n- Story: Tips & tricks\n\nKamis:\n- Post: Promo announcement\n- Story: Q&A session\n\nJumat:\n- Reels: Weekend vibes\n- Story: Countdown promo\n\nSabtu:\n- Post: Weekend special\n- Story: Live event\n\nMinggu:\n- Post: User generated content\n- Story: Thank you message`,
        `🗓️ CONTENT PLAN BULAN INI\n\nMinggu 1:\n- Perkenalan ${product?.name || 'produk baru'}\n- Tutorial brewing\n- Customer stories\n\nMinggu 2:\n- Promo mid-month\n- Behind the scenes\n- Barista spotlight\n\nMinggu 3:\n- Product comparison\n- Tips memilih kopi\n- Collab content\n\nMinggu 4:\n- Closing promo\n- Monthly recap\n- Teaser next month`,
        `📋 POSTING SCHEDULE\n\nSetiap Hari:\n- Story pagi (7-9 AM)\n- Story sore (3-5 PM)\n\n3x Seminggu:\n- Feed post (Senin, Rabu, Jumat)\n- Reels (Selasa, Kamis, Sabtu)\n\nMingguan:\n- Live session (Minggu sore)\n- Giveaway announcement\n\nBulanan:\n- Promo besar\n- Event khusus\n- Monthly report`
      ]
    },
    cta: {
      default: [
        `Yuk order sekarang! 📲\nHub: 0812-3456-7890\nIG: @${params.business_name?.toLowerCase().replace(/\s/g, '') || 'warungkopi'}\nLokasi: ${params.business_address || 'Lihat bio'}`,
        `Pesan sekarang juga!\n📱 WA: 0812-3456-7890\n📍 ${params.business_address || 'Lokasi di bio'}\n⏰ Buka setiap hari 07.00-22.00`,
        `Order via:\n💬 DM Instagram\n📲 WhatsApp: 0812-3456-7890\n🛒 Marketplace: ${params.business_name || 'Warung Kopi'}\n\nDitunggu pesanannya! 🙏`,
        `Mau pesen?\n👉 Klik link di bio\n👉 DM langsung\n👉 WA 0812-3456-7890\n\nSiap kirim sekarang! 🚀`,
        `Jangan ragu, langsung order!\n📱 Fast response\n🚚 Delivery available\n💳 Payment easy\n\nHub: 0812-3456-7890`
      ]
    }
  };

  // Get template based on content type, platform, and tone
  let selectedTemplates = [];
  
  if (content_type === 'caption') {
    selectedTemplates = templates.caption[platform]?.[tone] || templates.caption.instagram.friendly;
  } else if (content_type === 'description') {
    selectedTemplates = templates.description.default;
  } else if (content_type === 'promo') {
    selectedTemplates = templates.promo[goal] || templates.promo.weekend_promo;
  } else if (content_type === 'ideas') {
    selectedTemplates = templates.ideas.default;
  } else if (content_type === 'hashtag') {
    selectedTemplates = templates.hashtag[platform] || templates.hashtag.instagram;
  } else if (content_type === 'calendar') {
    selectedTemplates = templates.calendar.default;
  } else if (content_type === 'cta') {
    selectedTemplates = templates.cta.default;
  }

  // Generate 3 versions
  const versions = [];
  for (let i = 0; i < 3; i++) {
    const template = selectedTemplates[i % selectedTemplates.length];
    
    // Extract title, body, cta from template
    let title = '';
    let body = template;
    let cta = '';
    let hashtags = [];

    // For caption, extract first line as title
    if (content_type === 'caption') {
      const lines = template.split('\n');
      title = lines[0].replace(/[🎉✨☕💛😍🔥🌟📍💬👋☀️😤😂📰⚠️🌈💯]/g, '').trim();
      body = lines.slice(1).join('\n').trim();
      
      // Extract hashtags if present
      const hashtagMatch = body.match(/#\w+/g);
      if (hashtagMatch) {
        hashtags = hashtagMatch;
        body = body.replace(/#\w+/g, '').trim();
      }
    } else if (content_type === 'description') {
      title = `Deskripsi ${product?.name || 'Produk'}`;
      body = template;
    } else if (content_type === 'promo') {
      const lines = template.split('\n');
      title = lines[0].replace(/[🎉✨☕💛😍🔥🌟📍💬👋☀️😤😂📰⚠️🌈💯🎊💚📢🎁]/g, '').trim();
      body = lines.slice(1).join('\n').trim();
    } else if (content_type === 'hashtag') {
      title = `Hashtag untuk ${platform}`;
      hashtags = template.split(' ').filter(h => h.startsWith('#'));
      body = `Gunakan hashtag berikut untuk meningkatkan reach konten Anda di ${platform}:`;
    } else if (content_type === 'ideas') {
      title = 'Ide Konten';
      body = template;
    } else if (content_type === 'calendar') {
      title = 'Kalender Konten';
      body = template;
    } else if (content_type === 'cta') {
      title = 'Call-to-Action';
      body = template;
      cta = template;
    }

    // Extract CTA from body
    if (!cta && content_type !== 'hashtag' && content_type !== 'calendar' && content_type !== 'ideas') {
      const ctaPatterns = [
        /yuk.*!/gi,
        /order.*!/gi,
        /pesan.*!/gi,
        /hub.*!/gi,
        /buruan.*!/gi,
        /ayo.*!/gi
      ];
      
      for (const pattern of ctaPatterns) {
        const match = body.match(pattern);
        if (match && !cta) {
          cta = match[0];
          break;
        }
      }
      
      if (!cta) {
        cta = templates.cta.default[i % templates.cta.default.length];
      }
    }

    versions.push({
      title: title.substring(0, 100),
      body: body.trim(),
      cta: cta.trim(),
      hashtags: hashtags.slice(0, 10)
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
