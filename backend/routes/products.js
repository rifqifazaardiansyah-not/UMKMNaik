import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// GET /api/products - List products with current stock
router.get('/', async (req, res) => {
  try {
    const { business_id, q, category } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    let query = supabaseAdmin
      .from('products')
      .select('*, product_categories(name)')
      .eq('business_id', business_id);

    if (q) {
      query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%`);
    }

    if (category && category !== 'all') {
      query = query.eq('product_category_id', category);
    }

    const { data: products, error } = await query.order('name');

    if (error) {
      console.error('Products query error:', error);
      return res.status(500).json({ error: 'Failed to fetch products', details: error.message });
    }

    // Get current stock for each product
    const productsWithStock = await Promise.all(
      (products || []).map(async (product) => {
        if (product.track_stock) {
          const { data: stockData } = await supabaseAdmin
            .from('stock_movements')
            .select('quantity, movement_type')
            .eq('product_id', product.id)
            .eq('business_id', business_id);
          
          const currentStock = (stockData || []).reduce((sum, sm) => {
            return sm.movement_type === 'in' ? sum + parseFloat(sm.quantity) : sum - parseFloat(sm.quantity);
          }, 0);
          
          return { ...product, current_stock: currentStock };
        }
        return { ...product, current_stock: null };
      })
    );

    res.json({ products: productsWithStock });
  } catch (error) {
    console.error('Products error:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// POST /api/products - Create product
router.post('/', async (req, res) => {
  try {
    const { business_id, name, product_category_id, selling_price, cost_price, product_kind, unit, sku, description, highlights, track_stock, min_stock, is_active } = req.body;
    
    if (!business_id || !name) {
      return res.status(400).json({ error: 'business_id and name required' });
    }
    
    const productData = {
      business_id,
      name,
      product_category_id: product_category_id || null,
      selling_price: selling_price || 0,
      cost_price: cost_price || null,
      product_kind: product_kind || 'goods',
      unit: unit || 'pcs',
      sku: sku || null,
      description: description || null,
      highlights: highlights || null,
      track_stock: track_stock || false,
      min_stock: min_stock || null,
      is_active: is_active !== undefined ? is_active : true
    };

    const { data, error } = await supabaseAdmin
      .from('products')
      .insert(productData)
      .select()
      .single();

    if (error) {
      console.error('Product create error:', error);
      return res.status(500).json({ error: 'Failed to create product', details: error.message });
    }
    
    res.status(201).json({ message: 'Product created', product: data });
  } catch (error) {
    console.error('Product save error:', error);
    res.status(500).json({ error: 'Failed to save product' });
  }
});

// PUT /api/products/:id - Update product
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { business_id, name, product_category_id, selling_price, cost_price, product_kind, unit, sku, description, highlights, track_stock, min_stock, is_active } = req.body;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }
    
    const productData = {
      name,
      product_category_id: product_category_id || null,
      selling_price: selling_price || 0,
      cost_price: cost_price || null,
      product_kind: product_kind || 'goods',
      unit: unit || 'pcs',
      sku: sku || null,
      description: description || null,
      highlights: highlights || null,
      track_stock: track_stock || false,
      min_stock: min_stock || null,
      is_active: is_active !== undefined ? is_active : true,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabaseAdmin
      .from('products')
      .update(productData)
      .eq('id', id)
      .eq('business_id', business_id)
      .select()
      .single();

    if (error) {
      console.error('Product update error:', error);
      return res.status(500).json({ error: 'Failed to update product', details: error.message });
    }
    
    res.json({ message: 'Product updated', product: data });
  } catch (error) {
    console.error('Product update error:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/products/:id - Delete product
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { business_id } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }
    
    const { error } = await supabaseAdmin
      .from('products')
      .delete()
      .eq('id', id)
      .eq('business_id', business_id);
    
    if (error) {
      console.error('Product delete error:', error);
      return res.status(500).json({ error: 'Failed to delete product', details: error.message });
    }
    
    res.json({ message: 'Product deleted' });
  } catch (error) {
    console.error('Product delete error:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

export default router;
