import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { business_id } = req.query;
    
    const { data, error } = await supabase
      .from('v_data_source_summary')
      .select('*')
      .eq('business_id', business_id);
    
    if (error) throw error;
    
    res.json({ data_sources: data });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch data sources' });
  }
});

export default router;
