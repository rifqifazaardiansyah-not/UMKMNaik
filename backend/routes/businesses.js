import express from 'express';
import { supabase, supabaseAdmin } from '../config/supabase.js';

const router = express.Router();

// Create new business (onboarding)
router.post('/', async (req, res) => {
  try {
    const { 
      user_id,
      business_name, 
      category, 
      city, 
      description, 
      main_products, 
      target_customers, 
      brand_tone,
      ai_auto_record 
    } = req.body;

    // Validate required fields
    if (!user_id || !business_name) {
      return res.status(400).json({ error: 'User ID and business name are required' });
    }

    // Check if user exists
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('id', user_id)
      .single();

    if (userError || !user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get category ID from name
    let categoryId = null;
    if (category) {
      const { data: categoryData, error: categoryError } = await supabaseAdmin
        .from('business_categories')
        .select('id')
        .eq('name', category)
        .single();

      if (!categoryError && categoryData) {
        categoryId = categoryData.id;
      }
    }

    // If category not found or not provided, use 'Lainnya' as default
    if (!categoryId) {
      const { data: defaultCategory } = await supabaseAdmin
        .from('business_categories')
        .select('id')
        .eq('name', 'Lainnya')
        .single();
      
      categoryId = defaultCategory?.id || 7; // 7 is typically 'Lainnya' ID
    }

    // Create business
    const { data: business, error: businessError } = await supabaseAdmin
      .from('businesses')
      .insert({
        owner_id: user_id,
        name: business_name,
        business_category_id: categoryId,
        location: city || null,
        description: description || null,
        target_customers: target_customers || null,
        main_products: main_products || null,
        brand_tone: brand_tone || 'Santai dan ramah',
        ai_auto_confirm: ai_auto_record === true,
        is_active: true
      })
      .select()
      .single();

    if (businessError) {
      console.error('Business creation error:', businessError);
      return res.status(500).json({ error: 'Failed to create business' });
    }

    // Get category name for response
    const { data: categoryInfo } = await supabaseAdmin
      .from('business_categories')
      .select('name')
      .eq('id', categoryId)
      .single();

    res.status(201).json({
      message: 'Business created successfully',
      business: {
        id: business.id,
        name: business.name,
        category: categoryInfo?.name || null,
        location: business.location,
        is_active: business.is_active
      }
    });
  } catch (error) {
    console.error('Create business error:', error);
    res.status(500).json({ error: 'Failed to create business' });
  }
});

// Get businesses for user
router.get('/', async (req, res) => {
  try {
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({ error: 'User ID required' });
    }

    const { data: businesses, error } = await supabaseAdmin
      .from('businesses')
      .select('id, name, business_category_id, location, is_active, created_at')
      .eq('owner_id', user_id)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Get businesses error:', error);
      return res.status(500).json({ error: 'Failed to fetch businesses' });
    }

    res.json({
      businesses: businesses || []
    });
  } catch (error) {
    console.error('Get businesses error:', error);
    res.status(500).json({ error: 'Failed to fetch businesses' });
  }
});

// Get single business details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: business, error } = await supabaseAdmin
      .from('businesses')
      .select(`
        id,
        name,
        business_category_id,
        location,
        description,
        target_customers,
        main_products,
        brand_tone,
        ai_auto_confirm,
        is_active,
        created_at
      `)
      .eq('id', id)
      .single();

    if (error) {
      console.error('Get business error:', error);
      return res.status(404).json({ error: 'Business not found' });
    }

    res.json({
      business
    });
  } catch (error) {
    console.error('Get business error:', error);
    res.status(500).json({ error: 'Failed to fetch business' });
  }
});

// Update business
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      business_name, 
      category, 
      city, 
      description, 
      main_products, 
      target_customers, 
      brand_tone,
      ai_auto_record 
    } = req.body;

    // Update business basic info
    const updateData = {};
    if (business_name) updateData.name = business_name;
    if (city !== undefined) updateData.location = city;
    if (description !== undefined) updateData.description = description;
    if (main_products !== undefined) updateData.main_products = main_products;
    if (target_customers !== undefined) updateData.target_customers = target_customers;
    if (brand_tone) updateData.brand_tone = brand_tone;
    if (ai_auto_record !== undefined) updateData.ai_auto_confirm = ai_auto_record;
    
    // Handle category name -> ID conversion
    if (category) {
      const { data: categoryData } = await supabaseAdmin
        .from('business_categories')
        .select('id')
        .eq('name', category)
        .single();
      
      if (categoryData) {
        updateData.business_category_id = categoryData.id;
      }
    }

    if (Object.keys(updateData).length > 0) {
      const { error: businessError } = await supabaseAdmin
        .from('businesses')
        .update(updateData)
        .eq('id', id);

      if (businessError) {
        console.error('Update business error:', businessError);
        return res.status(500).json({ error: 'Failed to update business' });
      }
    }

    res.json({
      message: 'Business updated successfully'
    });
  } catch (error) {
    console.error('Update business error:', error);
    res.status(500).json({ error: 'Failed to update business' });
  }
});

export default router;
