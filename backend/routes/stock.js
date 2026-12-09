import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// GET /api/stok - Redirect to stock-levels for compatibility
router.get('/', async (req, res) => {
  try {
    const { business_id } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    // Get all products with track_stock enabled
    const { data: products, error: prodError } = await supabaseAdmin
      .from('products')
      .select('id, name, unit, track_stock, min_stock')
      .eq('business_id', business_id)
      .eq('track_stock', true)
      .order('name');

    if (prodError) {
      console.error('Products query error:', prodError);
      return res.status(500).json({ error: 'Failed to fetch products' });
    }

    // Calculate stock for each product
    const stockLevels = await Promise.all(
      (products || []).map(async (product) => {
        // Get all stock movements for this product
        const { data: movements } = await supabaseAdmin
          .from('stock_movements')
          .select('movement_type, quantity_delta')
          .eq('product_id', product.id)
          .eq('business_id', business_id);
        
        // Calculate totals
        let totalIn = 0;
        let totalOut = 0;
        let totalAdjustment = 0;
        
        (movements || []).forEach(m => {
          const qty = parseFloat(m.quantity_delta || 0);
          
          if (m.movement_type === 'opening' || m.movement_type === 'production') {
            totalIn += qty;
          } else if (m.movement_type === 'waste') {
            totalOut += Math.abs(qty);
          } else if (m.movement_type === 'adjustment') {
            totalAdjustment += qty;
          }
        });
        
        const currentStock = totalIn - totalOut + totalAdjustment;
        
        return {
          product_id: product.id,
          product_name: product.name,
          unit: product.unit,
          min_stock: product.min_stock,
          current_stock: currentStock,
          total_in: totalIn,
          total_out: totalOut,
          total_adjustment: totalAdjustment
        };
      })
    );

    res.json({ stock_levels: stockLevels });
  } catch (error) {
    console.error('Stock levels error:', error);
    res.status(500).json({ error: 'Failed to fetch stock levels' });
  }
});

// GET /api/stok/movements - List stock movements history
router.get('/movements', async (req, res) => {
  try {
    const { business_id, limit = 50 } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    const { data: movements, error } = await supabaseAdmin
      .from('stock_movements')
      .select('*, products(name, unit)')
      .eq('business_id', business_id)
      .order('occurred_at', { ascending: false })
      .limit(parseInt(limit));

    if (error) {
      console.error('Stock movements query error:', error);
      return res.status(500).json({ error: 'Failed to fetch movements' });
    }

    // Transform data
    const transformedMovements = (movements || []).map(m => ({
      id: m.id,
      product_id: m.product_id,
      product_name: m.products?.name || 'Unknown',
      movement_type: m.movement_type,
      quantity_delta: m.quantity_delta,
      unit_cost: m.unit_cost,
      reason: m.reason,
      occurred_at: m.occurred_at,
      created_at: m.created_at
    }));

    res.json({ movements: transformedMovements });
  } catch (error) {
    console.error('Stock movements error:', error);
    res.status(500).json({ error: 'Failed to fetch stock movements' });
  }
});

// POST /api/stok/mutasi - Record stock movement
router.post('/mutasi', async (req, res) => {
  try {
    const { business_id, product_id, movement_type, quantity_delta, unit_cost, occurred_at, reason } = req.body;
    
    if (!business_id || !product_id || !movement_type || !quantity_delta) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const movementData = {
      business_id,
      product_id,
      movement_type,
      quantity_delta,
      unit_cost: unit_cost || null,
      occurred_at: occurred_at || new Date().toISOString(),
      reason: reason || null
    };

    const { data, error } = await supabaseAdmin
      .from('stock_movements')
      .insert(movementData)
      .select()
      .single();

    if (error) {
      console.error('Stock movement insert error:', error);
      return res.status(500).json({ error: 'Failed to record stock movement', details: error.message });
    }

    res.status(201).json({ message: 'Stock movement recorded', movement: data });
  } catch (error) {
    console.error('Stock movement error:', error);
    res.status(500).json({ error: 'Failed to record stock movement' });
  }
});

export default router;
