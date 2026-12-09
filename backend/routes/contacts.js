import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// GET /api/contacts - List contacts
router.get('/', async (req, res) => {
  try {
    const { business_id, type = 'all' } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }
    
    let query = supabaseAdmin
      .from('contacts')
      .select('*')
      .eq('business_id', business_id)
      .eq('is_active', true);
    
    if (type !== 'all') {
      query = query.or(`contact_type.eq.${type},contact_type.eq.both`);
    }
    
    const { data, error } = await query.order('name');
    
    if (error) {
      console.error('Contacts query error:', error);
      return res.status(500).json({ error: 'Failed to fetch contacts' });
    }
    
    res.json({ contacts: data || [] });
  } catch (error) {
    console.error('Contacts error:', error);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// POST /api/contacts - Create contact
router.post('/', async (req, res) => {
  try {
    const { business_id, name, contact_type, phone, email, address, notes } = req.body;
    
    if (!business_id || !name) {
      return res.status(400).json({ error: 'business_id and name required' });
    }
    
    const contactData = {
      business_id,
      name,
      contact_type: contact_type || 'customer',
      phone: phone || null,
      email: email || null,
      address: address || null,
      notes: notes || null,
      is_active: true
    };
    
    const { data, error } = await supabaseAdmin
      .from('contacts')
      .insert(contactData)
      .select()
      .single();
    
    if (error) {
      console.error('Contact create error:', error);
      return res.status(500).json({ error: 'Failed to create contact', details: error.message });
    }
    
    res.status(201).json({ message: 'Contact created', contact: data });
  } catch (error) {
    console.error('Contact save error:', error);
    res.status(500).json({ error: 'Failed to save contact' });
  }
});

// PUT /api/contacts/:id - Update contact
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { business_id, name, contact_type, phone, email, address, notes } = req.body;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }
    
    const contactData = {
      name,
      contact_type: contact_type || 'customer',
      phone: phone || null,
      email: email || null,
      address: address || null,
      notes: notes || null,
      updated_at: new Date().toISOString()
    };
    
    const { data, error } = await supabaseAdmin
      .from('contacts')
      .update(contactData)
      .eq('id', id)
      .eq('business_id', business_id)
      .select()
      .single();
    
    if (error) {
      console.error('Contact update error:', error);
      return res.status(500).json({ error: 'Failed to update contact', details: error.message });
    }
    
    res.json({ message: 'Contact updated', contact: data });
  } catch (error) {
    console.error('Contact update error:', error);
    res.status(500).json({ error: 'Failed to update contact' });
  }
});

// DELETE /api/contacts/:id - Soft delete contact
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { business_id } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }
    
    // Soft delete by setting is_active = false
    const { error } = await supabaseAdmin
      .from('contacts')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('business_id', business_id);
    
    if (error) {
      console.error('Contact delete error:', error);
      return res.status(500).json({ error: 'Failed to delete contact', details: error.message });
    }
    
    res.json({ message: 'Contact deleted' });
  } catch (error) {
    console.error('Contact delete error:', error);
    res.status(500).json({ error: 'Failed to delete contact' });
  }
});

export default router;
