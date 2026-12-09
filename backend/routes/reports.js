import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// GET /api/reports/monthly - Monthly summary report
router.get('/monthly', async (req, res) => {
  try {
    const { business_id, months = 6 } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - parseInt(months));
    
    // Get monthly summary - aggregate by month
    const { data, error } = await supabaseAdmin
      .from('v_monthly_summary')
      .select('*')
      .eq('business_id', business_id)
      .gte('month_start', startDate.toISOString().slice(0, 10))
      .order('month_start', { ascending: true });
    
    if (error) {
      console.error('Monthly summary query error:', error);
      return res.status(500).json({ error: 'Failed to fetch monthly summary', details: error.message });
    }
    
    // Transform data to expected format
    const monthlyData = (data || []).map(row => ({
      period_month: row.month_start ? row.month_start.slice(0, 7) : '', // YYYY-MM
      sale_amount: row.sales_amount || 0,
      expense_amount: row.expense_amount || 0,
      platform_fee_amount: row.platform_fee_amount || 0,
      transaction_count: (parseInt(row.sale_count) || 0) + (parseInt(row.expense_count) || 0)
    }));
    
    res.json({ monthly_data: monthlyData });
  } catch (error) {
    console.error('Monthly report error:', error);
    res.status(500).json({ error: 'Failed to fetch monthly report', details: error.message });
  }
});

// GET /api/reports/expense-by-category - Expense breakdown by category
router.get('/expense-by-category', async (req, res) => {
  try {
    const { business_id, months = 6 } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - parseInt(months));
    
    // Get expense by category and aggregate
    const { data, error } = await supabaseAdmin
      .from('v_expense_by_category')
      .select('expense_category_id, category_name, amount, tx_count')
      .eq('business_id', business_id)
      .gte('entry_date', startDate.toISOString().slice(0, 10));
    
    if (error) {
      console.error('Expense by category query error:', error);
      return res.status(500).json({ error: 'Failed to fetch expense by category', details: error.message });
    }
    
    // Aggregate by category
    const categoryMap = {};
    (data || []).forEach(row => {
      const catId = row.expense_category_id || 'uncategorized';
      if (!categoryMap[catId]) {
        categoryMap[catId] = {
          category_id: catId,
          category_name: row.category_name || 'Lain-lain',
          total_amount: 0,
          transaction_count: 0
        };
      }
      categoryMap[catId].total_amount += parseFloat(row.amount || 0);
      categoryMap[catId].transaction_count += parseInt(row.tx_count || 0);
    });
    
    // Get category icons
    const categoryIds = Object.keys(categoryMap).filter(id => id !== 'uncategorized');
    let categoryIcons = {};
    
    if (categoryIds.length > 0) {
      const { data: categories } = await supabaseAdmin
        .from('expense_categories')
        .select('id, icon')
        .in('id', categoryIds);
      
      if (categories) {
        categories.forEach(cat => {
          categoryIcons[cat.id] = cat.icon;
        });
      }
    }
    
    // Add icons to result
    const result = Object.values(categoryMap).map(cat => ({
      ...cat,
      icon: categoryIcons[cat.category_id] || '📋'
    }));
    
    res.json({ categories: result });
  } catch (error) {
    console.error('Expense by category error:', error);
    res.status(500).json({ error: 'Failed to fetch expense by category', details: error.message });
  }
});

// GET /api/reports/gross-profit - Gross profit summary
router.get('/gross-profit', async (req, res) => {
  try {
    const { business_id, months = 6 } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    // For now, return simple calculation until view is fixed
    const totals = {
      total_revenue: 0,
      total_cogs: 0,
      total_gross_profit: 0,
      avg_margin_pct: 0,
      transaction_count: 0
    };
    
    res.json({ gross_profit: totals });
  } catch (error) {
    console.error('Gross profit error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch gross profit', 
      details: error.message
    });
  }
});

// GET /api/reports/data-health - Data integrity check
router.get('/data-health', async (req, res) => {
  try {
    const { business_id } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    // Get integrity issues
    const { data, error } = await supabaseAdmin
      .from('v_integrity_issues')
      .select('*')
      .eq('business_id', business_id);
    
    if (error) {
      console.error('Data health query error:', error);
      return res.status(500).json({ error: 'Failed to fetch data health' });
    }
    
    // Count by issue type
    const summary = {
      subtotal_mismatch: 0,
      payment_exceeds_total: 0,
      negative_stock: 0,
      missing_cogs: 0,
      total_issues: 0
    };
    
    if (data) {
      data.forEach(issue => {
        summary.total_issues++;
        if (issue.issue_type === 'subtotal_mismatch') summary.subtotal_mismatch++;
        if (issue.issue_type === 'payment_exceeds_total') summary.payment_exceeds_total++;
        if (issue.issue_type === 'negative_stock') summary.negative_stock++;
        if (issue.issue_type === 'missing_cogs') summary.missing_cogs++;
      });
    }
    
    res.json({ 
      health: summary,
      issues: data || []
    });
  } catch (error) {
    console.error('Data health error:', error);
    res.status(500).json({ error: 'Failed to fetch data health' });
  }
});

export default router;
