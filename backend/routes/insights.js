import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// GET /api/insights/latest - Get latest insight for business
router.get('/latest', async (req, res) => {
  try {
    const { business_id } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { data, error } = await supabaseAdmin
      .from('ai_insights')
      .select('*')
      .eq('business_id', business_id)
      .eq('status', 'completed')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows found
        return res.json({ insight: null });
      }
      console.error('Latest insight query error:', error);
      return res.status(500).json({ error: 'Failed to fetch latest insight' });
    }

    // Calculate REAL data_basis from database
    const periodStart = data.period_start;
    const periodEnd = data.period_end;
    
    // Get sales transactions
    const { data: salesData } = await supabaseAdmin
      .from('transactions')
      .select('total_amount')
      .eq('business_id', business_id)
      .eq('transaction_type', 'sale')
      .gte('transaction_date', periodStart)
      .lte('transaction_date', periodEnd);
    
    // Get expense transactions
    const { data: expenseData } = await supabaseAdmin
      .from('transactions')
      .select('total_amount')
      .eq('business_id', business_id)
      .eq('transaction_type', 'expense')
      .gte('transaction_date', periodStart)
      .lte('transaction_date', periodEnd);
    
    // Calculate totals
    const totalSales = (salesData || []).reduce((sum, t) => sum + parseFloat(t.total_amount || 0), 0);
    const totalExpense = (expenseData || []).reduce((sum, t) => sum + parseFloat(t.total_amount || 0), 0);
    const surplus = totalSales - totalExpense;
    const transactionCount = (salesData || []).length + (expenseData || []).length;
    
    // Update data_basis with real calculation
    const realDataBasis = {
      total_sales: totalSales,
      total_expense: totalExpense,
      surplus: surplus,
      transaction_count: transactionCount,
      gross_margin_pct: totalSales > 0 ? Math.round((surplus / totalSales) * 100) : 0
    };
    
    // Merge real data with insight
    const insightWithRealData = {
      ...data,
      data_basis: realDataBasis
    };

    res.json({ insight: insightWithRealData });
  } catch (error) {
    console.error('Latest insight error:', error);
    res.status(500).json({ error: 'Failed to fetch latest insight' });
  }
});

// GET /api/insights - List all insights for business
router.get('/', async (req, res) => {
  try {
    const { business_id, limit = 10 } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { data, error } = await supabaseAdmin
      .from('ai_insights')
      .select('id, insight_type, period_start, period_end, status, summary, created_at, completed_at')
      .eq('business_id', business_id)
      .order('created_at', { ascending: false })
      .limit(parseInt(limit));

    if (error) {
      console.error('Insights query error:', error);
      return res.status(500).json({ error: 'Failed to fetch insights' });
    }

    res.json({ insights: data || [] });
  } catch (error) {
    console.error('Insights error:', error);
    res.status(500).json({ error: 'Failed to fetch insights' });
  }
});

// POST /api/insights/generate - Generate new insight with real data calculation
router.post('/generate', async (req, res) => {
  try {
    const { business_id, insight_type, period_start, period_end, compare } = req.body;
    
    if (!business_id || !period_start || !period_end) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Calculate REAL data from database for the requested period
    const { data: salesData } = await supabaseAdmin
      .from('transactions')
      .select('total_amount')
      .eq('business_id', business_id)
      .eq('transaction_type', 'sale')
      .gte('transaction_date', period_start)
      .lte('transaction_date', period_end);
    
    const { data: expenseData } = await supabaseAdmin
      .from('transactions')
      .select('total_amount')
      .eq('business_id', business_id)
      .eq('transaction_type', 'expense')
      .gte('transaction_date', period_start)
      .lte('transaction_date', period_end);
    
    // Calculate totals
    const totalSales = (salesData || []).reduce((sum, t) => sum + parseFloat(t.total_amount || 0), 0);
    const totalExpense = (expenseData || []).reduce((sum, t) => sum + parseFloat(t.total_amount || 0), 0);
    const surplus = totalSales - totalExpense;
    const transactionCount = (salesData || []).length + (expenseData || []).length;
    const grossMarginPct = totalSales > 0 ? Math.round((surplus / totalSales) * 100) : 0;
    
    // Generate AI-like insights based on real data
    const findings = generateFindings(totalSales, totalExpense, surplus, grossMarginPct, transactionCount);
    const risks = generateRisks(totalSales, totalExpense, surplus);
    const recommendations = generateRecommendations(totalSales, totalExpense, surplus, grossMarginPct);
    
    // Generate summary
    const summary = generateSummary(totalSales, totalExpense, surplus, grossMarginPct, transactionCount);
    
    // For MVP: Create new insight record
    const { data: newInsight, error: insertError } = await supabaseAdmin
      .from('ai_insights')
      .insert({
        business_id,
        insight_type: insight_type || 'comprehensive',
        period_start,
        period_end,
        status: 'completed',
        summary,
        findings,
        risks,
        recommendations,
        is_data_sufficient: transactionCount >= 5,
        completed_at: new Date().toISOString()
      })
      .select()
      .single();

    if (insertError) {
      console.error('Insert insight error:', insertError);
    }

    // Return insight with real calculated data
    res.json({ 
      insight: {
        id: newInsight?.id || 'generated',
        business_id,
        insight_type: insight_type || 'comprehensive',
        period_start,
        period_end,
        status: 'completed',
        summary,
        findings,
        risks,
        recommendations,
        data_basis: {
          total_sales: totalSales,
          total_expense: totalExpense,
          surplus: surplus,
          transaction_count: transactionCount,
          gross_margin_pct: grossMarginPct
        }
      },
      message: 'Insight generated from real data'
    });
  } catch (error) {
    console.error('Generate insight error:', error);
    res.status(500).json({ error: 'Failed to generate insight' });
  }
});

// Helper: Generate findings based on real data
function generateFindings(sales, expense, surplus, margin, txCount) {
  const positive = [];
  const negative = [];
  
  // Positive findings
  if (surplus > 0) {
    positive.push({
      title: `Surplus Operasional Positif`,
      description: `Bisnis menghasilkan surplus Rp ${formatRupiah(surplus)} (margin ${margin}%)`,
      impact: 'high'
    });
  }
  
  if (sales > expense * 1.5) {
    positive.push({
      title: 'Rasio Penjualan vs Pengeluaran Sehat',
      description: `Penjualan ${Math.round(sales/expense * 100)}% dari pengeluaran, menunjukkan efisiensi operasional baik`,
      impact: 'medium'
    });
  }
  
  if (txCount >= 10) {
    positive.push({
      title: 'Aktivitas Transaksi Aktif',
      description: `Total ${txCount} transaksi dalam periode ini menunjukkan bisnis operasional konsisten`,
      impact: 'medium'
    });
  }
  
  // Negative findings
  if (surplus < 0) {
    negative.push({
      title: 'Surplus Operasional Negatif',
      description: `Pengeluaran melebihi penjualan sebesar Rp ${formatRupiah(Math.abs(surplus))}. Margin ${margin}%`,
      impact: 'high'
    });
  }
  
  if (sales < 500000 && txCount < 10) {
    negative.push({
      title: 'Penjualan & Transaksi Rendah',
      description: `Hanya ${txCount} transaksi dengan total penjualan Rp ${formatRupiah(sales)}. Perlu tingkatkan marketing`,
      impact: 'high'
    });
  }
  
  if (margin < 20 && surplus > 0) {
    negative.push({
      title: 'Margin Laba Tipis',
      description: `Margin hanya ${margin}%, dibawah standar industri F&B (30-40%). Review pricing atau efisiensi cost`,
      impact: 'medium'
    });
  }
  
  return { positive, negative };
}

// Helper: Generate risks based on real data
function generateRisks(sales, expense, surplus) {
  const risks = [];
  
  if (surplus < 0) {
    risks.push({
      title: 'Cashflow Negatif',
      description: `Pengeluaran lebih besar dari penjualan. Jika berlanjut, akan mengancam keberlanjutan bisnis`,
      severity: 'high',
      mitigation: 'Kurangi pengeluaran non-esensial, tingkatkan penjualan, atau tambah modal kerja'
    });
  }
  
  if (sales > 0 && expense / sales > 0.8) {
    risks.push({
      title: 'Rasio Pengeluaran Tinggi',
      description: `Pengeluaran mencapai ${Math.round(expense/sales * 100)}% dari penjualan. Margin sangat tipis`,
      severity: 'medium',
      mitigation: 'Audit pengeluaran, negosiasi harga supplier, atau naikkan harga jual'
    });
  }
  
  return risks;
}

// Helper: Generate recommendations based on real data
function generateRecommendations(sales, expense, surplus, margin) {
  const urgent = [];
  const strategic = [];
  
  // Urgent recommendations
  if (surplus < 0) {
    urgent.push({
      title: 'Kurangi Pengeluaran Segera',
      description: `Fokus pada pengeluaran esensial saja. Tunda pembelian non-urgent. Target break-even dalam 1-2 bulan`,
      priority: 'high'
    });
    
    urgent.push({
      title: 'Tingkatkan Penjualan',
      description: `Jalankan promo khusus, aktifkan social media marketing, atau coba strategi buy 1 get 1 untuk boost traffic`,
      priority: 'high'
    });
  }
  
  if (margin < 30 && surplus > 0) {
    urgent.push({
      title: 'Review Harga Jual',
      description: `Margin ${margin}% terlalu tipis. Pertimbangkan naikkan harga 5-10% atau kurangi porsi cost`,
      priority: 'high'
    });
  }
  
  // Strategic recommendations
  if (sales < 1000000) {
    strategic.push({
      title: 'Ekspansi Channel Penjualan',
      description: `Penjualan masih kecil. Coba buka delivery online (GoFood, GrabFood) atau partnership dengan kantor nearby`,
      priority: 'medium'
    });
  }
  
  strategic.push({
    title: 'Manfaatkan Data Eksternal',
    description: `Gunakan data trend konsumen, kompetitor, dan event lokal untuk timing promo yang tepat`,
    priority: 'medium'
  });
  
  if (expense > 500000) {
    strategic.push({
      title: 'Optimasi Efisiensi Operasional',
      description: `Review setiap pengeluaran. Cari supplier alternatif dengan harga lebih kompetitif tanpa mengorbankan kualitas`,
      priority: 'low'
    });
  }
  
  return { urgent, strategic };
}

// Helper: Generate summary
function generateSummary(sales, expense, surplus, margin, txCount) {
  if (surplus > 0) {
    return `Bisnis menunjukkan performa ${margin > 30 ? 'baik' : 'cukup'} dengan ${txCount} transaksi. Total penjualan Rp ${formatRupiah(sales)} dan pengeluaran Rp ${formatRupiah(expense)}, menghasilkan surplus Rp ${formatRupiah(surplus)} (margin ${margin}%). ${margin < 30 ? 'Margin masih bisa ditingkatkan.' : 'Pertahankan performa ini.'}`;
  } else {
    return `Bisnis mengalami deficit operasional dengan ${txCount} transaksi. Penjualan Rp ${formatRupiah(sales)} belum cukup menutup pengeluaran Rp ${formatRupiah(expense)}, menghasilkan deficit Rp ${formatRupiah(Math.abs(surplus))}. Perlu tindakan segera untuk meningkatkan penjualan atau mengurangi pengeluaran.`;
  }
}

// Helper: Format Rupiah
function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID').format(Math.round(amount));
}

export default router;
