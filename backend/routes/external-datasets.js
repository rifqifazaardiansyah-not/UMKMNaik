import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// GET /api/external-datasets - List external datasets
router.get('/', async (req, res) => {
  try {
    const { business_id } = req.query;
    
    // External datasets can be business-specific or global (business_id = null)
    let query = supabaseAdmin
      .from('external_datasets')
      .select('*')
      .eq('is_active', true);

    if (business_id) {
      query = query.or(`business_id.eq.${business_id},business_id.is.null`);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      console.error('External datasets query error:', error);
      return res.status(500).json({ error: 'Failed to fetch datasets' });
    }

    res.json({ datasets: data || [] });
  } catch (error) {
    console.error('External datasets error:', error);
    res.status(500).json({ error: 'Failed to fetch datasets' });
  }
});

// GET /api/external-datasets/:id - Get dataset detail
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('external_datasets')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('External dataset query error:', error);
      return res.status(500).json({ error: 'Failed to fetch dataset' });
    }

    res.json({ dataset: data });
  } catch (error) {
    console.error('External dataset error:', error);
    res.status(500).json({ error: 'Failed to fetch dataset' });
  }
});

export default router;
