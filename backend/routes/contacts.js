import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { business_id, type = 'all' } = req.query;
    
    let query = supabase.from('contacts').select('*').eq('business_id', business_id);
    
    if (type !== 'all') {
      query = query.or(`contact_type.eq.${type},contact_type.eq.both`);
    }
    
    const { data, error } = await query.order('name');
    if (error) throw error;
    
    res.json({ contacts: data });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

export default router;
