import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// GET /api/expense-categories - Get all expense categories
router.get('/', async (req, res) => {
  try {
    const { business_id } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    // Get categories - prioritize business-specific, fallback to system default
    // First try business-specific
    let { data, error } = await supabase
      .from('expense_categories')
      .select('*')
      .eq('business_id', business_id)
      .eq('is_active', true)
      .order('name');

    // If no business-specific categories, use system defaults
    if (!data || data.length === 0) {
      const { data: systemData, error: systemError } = await supabase
        .from('expense_categories')
        .select('*')
        .is('business_id', null)
        .eq('system_flag', 1)
        .eq('is_active', true)
        .order('name');
      
      data = systemData;
      error = systemError;
    }

    if (error) {
      console.error('Expense categories query error:', error);
      return res.status(500).json({ error: 'Failed to fetch expense categories' });
    }

    res.json({ categories: data || [] });
  } catch (error) {
    console.error('Expense categories error:', error);
    res.status(500).json({ error: 'Failed to fetch expense categories' });
  }
});

// POST /api/expense-categories - Create new expense category
router.post('/', async (req, res) => {
  try {
    const { business_id, name, icon, color } = req.body;
    
    if (!business_id || !name) {
      return res.status(400).json({ error: 'business_id and name are required' });
    }

    const { data, error } = await supabase
      .from('expense_categories')
      .insert({
        business_id,
        name,
        icon: icon || null,
        color: color || null,
        is_active: true,
        system_flag: 0
      })
      .select()
      .single();

    if (error) {
      console.error('Create expense category error:', error);
      return res.status(500).json({ error: 'Failed to create expense category' });
    }

    res.status(201).json({
      message: 'Expense category created successfully',
      category: data
    });
  } catch (error) {
    console.error('Create expense category error:', error);
    res.status(500).json({ error: 'Failed to create expense category' });
  }
});

export default router;
