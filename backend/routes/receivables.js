import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { business_id, direction = 'receivable' } = req.query;
    
    const { data, error } = await supabase
      .from('v_receivables')
      .select('*')
      .eq('business_id', business_id)
      .eq('direction', direction);
    
    if (error) throw error;
    
    res.json({ receivables: data });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch receivables' });
  }
});

export default router;
