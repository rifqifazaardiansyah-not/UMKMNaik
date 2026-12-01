import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// GET /api/dashboard - Dashboard summary
router.get('/', async (req, res) => {
  try {
    const { business_id, period = 'month' } = req.query;

    // If no business_id, return empty/welcome state
    if (!business_id) {
      return res.json({
        period_label: 'Selamat datang',
        sales_amount: 0,
        expense_amount: 0,
        platform_fee_amount: 0,
        operating_surplus: 0,
        sale_count: 0,
        daily_series: [],
        top_products: [],
        recent_transactions: [],
        attention_items: [{
          type: 'info',
          message: 'Lengkapi profil usaha Anda untuk mulai menggunakan fitur UMKMNaik'
        }],
        no_business: true
      });
    }

    // Calculate date range based on period
    const now = new Date();
    let startDate;
    
    switch (period) {
      case 'hari':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        break;
      case '7hari':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'bulan':
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Get summary from v_daily_summary view
    const { data: summary, error: summaryError } = await supabaseAdmin
      .from('v_daily_summary')
      .select('*')
      .eq('business_id', business_id)
      .gte('entry_date', startDate.toISOString().split('T')[0])
      .order('entry_date', { ascending: true });

    if (summaryError) {
      console.error('Summary error:', summaryError);
      return res.status(500).json({ error: 'Failed to fetch summary' });
    }

    // Aggregate totals
    const totals = summary.reduce((acc, day) => ({
      sales_amount: acc.sales_amount + parseFloat(day.sales_amount || 0),
      expense_amount: acc.expense_amount + parseFloat(day.expense_amount || 0),
      platform_fee_amount: acc.platform_fee_amount + parseFloat(day.platform_fee_amount || 0),
      operating_surplus: acc.operating_surplus + parseFloat(day.operating_surplus || 0),
      sale_count: acc.sale_count + (day.sale_count || 0)
    }), {
      sales_amount: 0,
      expense_amount: 0,
      platform_fee_amount: 0,
      operating_surplus: 0,
      sale_count: 0
    });

    // Get top products
    const { data: topProducts, error: productsError } = await supabaseAdmin
      .from('v_sale_items')
      .select('product_id, item_name, quantity, net_revenue')
      .eq('business_id', business_id)
      .gte('entry_date', startDate.toISOString().split('T')[0])
      .order('net_revenue', { ascending: false })
      .limit(5);

    // Get recent transactions
    const { data: recentTransactions, error: txError } = await supabaseAdmin
      .from('transactions')
      .select('id, transaction_date, description, total_amount, transaction_type, data_source_id')
      .eq('business_id', business_id)
      .is('deleted_at', null)
      .order('transaction_date', { ascending: false })
      .limit(10);

    // Get attention items (low stock, overdue payments, etc.)
    const { data: lowStock } = await supabaseAdmin
      .from('v_low_stock')
      .select('*')
      .eq('business_id', business_id);

    const { data: overdue } = await supabaseAdmin
      .from('v_receivables')
      .select('*')
      .eq('business_id', business_id)
      .eq('is_overdue', true);

    const attentionItems = [
      ...(lowStock || []).map(item => ({
        type: 'low_stock',
        message: `${item.name} stok menipis (${item.on_hand} ${item.unit})`
      })),
      ...(overdue || []).map(item => ({
        type: 'overdue',
        message: `${item.contact_name || 'Tanpa nama'} jatuh tempo Rp ${item.outstanding_amount?.toLocaleString('id-ID')}`
      }))
    ];

    res.json({
      period_label: period === 'hari' ? 'Hari ini' : period === '7hari' ? '7 hari terakhir' : 'Bulan ini',
      ...totals,
      daily_series: summary,
      top_products: topProducts || [],
      recent_transactions: recentTransactions || [],
      attention_items: attentionItems.slice(0, 5)
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

export default router;
