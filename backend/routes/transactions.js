import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// GET /api/transactions - List all transactions
router.get('/', async (req, res) => {
  try {
    const { 
      business_id, 
      period = 'month', 
      type = 'all',
      source = 'all',
      status = 'all',
      q = '',
      page = 1,
      limit = 50
    } = req.query;

    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    let query = supabase
      .from('transactions')
      .select('*', { count: 'exact' })
      .eq('business_id', business_id)
      .is('deleted_at', null);

    // Filter by type
    if (type !== 'all') {
      query = query.eq('transaction_type', type);
    }

    // Filter by source
    if (source !== 'all') {
      query = query.eq('data_source_id', source);
    }

    // Filter by status
    if (status !== 'all') {
      query = query.eq('transaction_status', status);
    }

    // Search
    if (q) {
      query = query.or(`description.ilike.%${q}%,source_reference.ilike.%${q}%`);
    }

    // Pagination
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 50);
    const offset = (pageNum - 1) * limitNum;
    query = query
      .order('transaction_date', { ascending: false })
      .range(offset, offset + limitNum - 1);

    const { data, error, count } = await query;

    if (error) {
      console.error('Transactions query error:', error);
      return res.status(500).json({ error: 'Failed to fetch transactions' });
    }

    res.json({
      transactions: data,
      total: count,
      page: pageNum,
      limit: limitNum,
      total_pages: Math.ceil(count / limitNum)
    });
  } catch (error) {
    console.error('Transactions error:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// POST /api/transactions - Create new transaction
router.post('/', async (req, res) => {
  try {
    const {
      business_id,
      data_source_id,
      transaction_type,
      transaction_date,
      description,
      items = [], // Array of { product_id, item_name, quantity, unit_price, unit_cost }
      discount_amount = 0,
      fee_amount = 0,
      payment_method,
      payment_status = 'paid',
      contact_id,
      due_date,
      expense_category_id,
      notes
    } = req.body;

    // Validate required fields
    if (!business_id || !data_source_id || !transaction_type || !description) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (items.length === 0) {
      return res.status(400).json({ error: 'At least one item is required' });
    }

    // Calculate subtotal from items
    const subtotal = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price);
    }, 0);

    const total_amount = subtotal - discount_amount;
    const net_amount = total_amount - fee_amount;

    // Insert transaction
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        business_id,
        data_source_id,
        transaction_type,
        transaction_date: transaction_date || new Date().toISOString(),
        description,
        subtotal,
        discount_amount,
        fee_amount,
        total_amount,
        net_amount,
        payment_method,
        payment_status,
        transaction_status: 'completed',
        contact_id,
        due_date,
        expense_category_id,
        notes
      })
      .select()
      .single();

    if (txError) {
      console.error('Transaction insert error:', txError);
      return res.status(500).json({ error: 'Failed to create transaction', details: txError.message });
    }

    // Insert transaction items
    const itemsToInsert = items.map(item => ({
      business_id,
      transaction_id: transaction.id,
      product_id: item.product_id || null,
      item_name: item.item_name || item.product_name,
      quantity: item.quantity,
      unit: item.unit || 'pcs',
      unit_price: item.unit_price,
      unit_cost: item.unit_cost || null,
      subtotal: item.quantity * item.unit_price
    }));

    const { error: itemsError } = await supabase
      .from('transaction_items')
      .insert(itemsToInsert);

    if (itemsError) {
      console.error('Transaction items insert error:', itemsError);
      // Rollback: delete the transaction
      await supabase.from('transactions').delete().eq('id', transaction.id);
      return res.status(500).json({ error: 'Failed to create transaction items' });
    }

    res.status(201).json({
      message: 'Transaction created successfully',
      transaction
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

// GET /api/transactions/:id - Get transaction detail
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { business_id } = req.query;

    // Get transaction
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', id)
      .eq('business_id', business_id)
      .is('deleted_at', null)
      .single();

    if (txError || !transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    // Get items
    const { data: items } = await supabase
      .from('transaction_items')
      .select('*')
      .eq('transaction_id', id);

    // Get payments
    const { data: payments } = await supabase
      .from('transaction_payments')
      .select('*')
      .eq('transaction_id', id)
      .order('paid_at', { ascending: false });

    // Get adjustments
    const { data: adjustments } = await supabase
      .from('transaction_adjustments')
      .select('*')
      .eq('transaction_id', id)
      .order('adjustment_date', { ascending: false });

    res.json({
      ...transaction,
      items: items || [],
      payments: payments || [],
      adjustments: adjustments || []
    });
  } catch (error) {
    console.error('Transaction detail error:', error);
    res.status(500).json({ error: 'Failed to fetch transaction detail' });
  }
});

// PUT /api/transactions/:id - Update transaction
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      business_id,
      description,
      transaction_date,
      discount_amount,
      fee_amount,
      payment_method,
      payment_status,
      contact_id,
      due_date,
      notes
    } = req.body;

    // Update transaction
    const { data, error } = await supabase
      .from('transactions')
      .update({
        description,
        transaction_date,
        discount_amount,
        fee_amount,
        payment_method,
        payment_status,
        contact_id,
        due_date,
        notes,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('business_id', business_id)
      .select()
      .single();

    if (error) {
      console.error('Transaction update error:', error);
      return res.status(500).json({ error: 'Failed to update transaction' });
    }

    res.json({
      message: 'Transaction updated successfully',
      transaction: data
    });
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

// DELETE /api/transactions/:id - Soft delete transaction
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { business_id } = req.query;

    // Soft delete (set deleted_at)
    const { data, error } = await supabase
      .from('transactions')
      .update({
        deleted_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('business_id', business_id)
      .select()
      .single();

    if (error) {
      console.error('Transaction delete error:', error);
      return res.status(500).json({ error: 'Failed to delete transaction' });
    }

    res.json({
      message: 'Transaction deleted successfully',
      transaction: data
    });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

export default router;
