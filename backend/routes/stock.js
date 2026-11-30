import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// GET /api/stok - Stock levels
router.get('/', async (req, res) => {
  try {
    const { business_id } = req.query;

    const { data, error } = await supabase
      .from('v_stock_levels')
      .select('*')
      .eq('business_id', business_id);

    if (error) throw error;

    res.json({ stock_levels: data });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stock' });
  }
});

// POST /api/stok/mutasi - Record stock movement
router.post('/mutasi', async (req, res) => {
  try {
    const { business_id, product_id, movement_type, quantity_delta, reason } = req.body;

    const { data, error } = await supabase
      .from('stock_movements')
      .insert({
        business_id,
        product_id,
        movement_type,
        quantity_delta,
        reason
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({ message: 'Stock movement recorded', movement: data });
  } catch (error) {
    res.status(500).json({ error: 'Failed to record stock movement' });
  }
});

export default router;
