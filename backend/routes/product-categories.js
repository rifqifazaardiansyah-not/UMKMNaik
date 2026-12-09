import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// GET /api/product-categories - List all categories
router.get('/', async (req, res) => {
  try {
    const { business_id } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { data, error } = await supabaseAdmin
      .from('product_categories')
      .select('*')
      .eq('business_id', business_id)
      .order('name');

    if (error) {
      console.error('Product categories query error:', error);
      return res.status(500).json({ error: 'Failed to fetch categories', details: error.message });
    }

    res.json({ categories: data || [] });
  } catch (error) {
    console.error('Product categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// POST /api/product-categories - Create category
router.post('/', async (req, res) => {
  try {
    const { business_id, name } = req.body;
    
    if (!business_id || !name) {
      return res.status(400).json({ error: 'business_id and name required' });
    }

    const { data, error } = await supabaseAdmin
      .from('product_categories')
      .insert({ business_id, name })
      .select()
      .single();

    if (error) {
      console.error('Category create error:', error);
      return res.status(500).json({ error: 'Failed to create category', details: error.message });
    }

    res.status(201).json({ message: 'Category created', category: data });
  } catch (error) {
    console.error('Category save error:', error);
    res.status(500).json({ error: 'Failed to save category' });
  }
});

export default router;
