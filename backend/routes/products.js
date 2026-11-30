import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// GET /api/produk - List products
router.get('/', async (req, res) => {
  try {
    const { business_id, q, category } = req.query;

    let query = supabase
      .from('products')
      .select('*')
      .eq('business_id', business_id);

    if (q) {
      query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%`);
    }

    if (category && category !== 'all') {
      query = query.eq('product_category_id', category);
    }

    const { data, error } = await query.order('name');

    if (error) throw error;

    res.json({ products: data });
  } catch (error) {
    console.error('Products error:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// POST /api/produk - Create/Update product
router.post('/', async (req, res) => {
  try {
    const { id, business_id, ...productData } = req.body;

    if (id) {
      // Update
      const { data, error } = await supabase
        .from('products')
        .update(productData)
        .eq('id', id)
        .eq('business_id', business_id)
        .select()
        .single();

      if (error) throw error;
      res.json({ message: 'Product updated', product: data });
    } else {
      // Create
      const { data, error } = await supabase
        .from('products')
        .insert({ business_id, ...productData })
        .select()
        .single();

      if (error) throw error;
      res.status(201).json({ message: 'Product created', product: data });
    }
  } catch (error) {
    console.error('Product save error:', error);
    res.status(500).json({ error: 'Failed to save product' });
  }
});

export default router;
