import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// GET /api/receivables - List piutang/utang
router.get('/', async (req, res) => {
  try {
    const { business_id, direction = 'receivable', contact_id, status } = req.query;
    
    if (!business_id) {
      return res.status(400).json({ error: 'business_id required' });
    }

    let query = supabase
      .from('v_receivables')
      .select('*')
      .eq('business_id', business_id)
      .eq('direction', direction);
    
    // Filter by contact
    if (contact_id && contact_id !== 'all') {
      query = query.eq('contact_id', contact_id);
    }
    
    // Filter by status
    if (status && status !== 'all') {
      if (status === 'overdue') {
        query = query.eq('is_overdue', true);
      } else if (status === 'upcoming') {
        query = query.eq('is_overdue', false);
      }
    }
    
    query = query.order('due_date', { ascending: true, nullsFirst: false });
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Receivables query error:', error);
      return res.status(500).json({ error: 'Failed to fetch receivables' });
    }
    
    // Calculate summary
    const summary = {
      total_receivable: 0,
      total_payable: 0,
      total_overdue: 0,
      total_due_soon: 0,
      receivable_count: 0,
      payable_count: 0,
      overdue_count: 0,
      due_soon_count: 0
    };
    
    const today = new Date();
    const sevenDaysLater = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    // Get all receivables and payables for summary
    const { data: allData } = await supabase
      .from('v_receivables')
      .select('*')
      .eq('business_id', business_id);
    
    if (allData) {
      allData.forEach(item => {
        const outstanding = parseFloat(item.outstanding_amount || 0);
        const dueDate = item.due_date ? new Date(item.due_date) : null;
        
        if (item.direction === 'receivable') {
          summary.total_receivable += outstanding;
          summary.receivable_count++;
          
          if (item.is_overdue) {
            summary.total_overdue += outstanding;
            summary.overdue_count++;
          } else if (dueDate && dueDate <= sevenDaysLater) {
            summary.total_due_soon += outstanding;
            summary.due_soon_count++;
          }
        } else {
          summary.total_payable += outstanding;
          summary.payable_count++;
        }
      });
    }
    
    res.json({ 
      receivables: data || [],
      summary
    });
  } catch (error) {
    console.error('Receivables error:', error);
    res.status(500).json({ error: 'Failed to fetch receivables' });
  }
});

// POST /api/receivables/:transaction_id/payments - Record payment
router.post('/:transaction_id/payments', async (req, res) => {
  try {
    const { transaction_id } = req.params;
    const { business_id, amount, payment_method, paid_at, notes } = req.body;
    
    if (!business_id || !amount) {
      return res.status(400).json({ error: 'business_id and amount are required' });
    }
    
    // Insert payment record
    const { data: payment, error: paymentError } = await supabase
      .from('transaction_payments')
      .insert({
        business_id,
        transaction_id,
        amount: parseFloat(amount),
        payment_method: payment_method || 'cash',
        paid_at: paid_at || new Date().toISOString(),
        notes: notes || null
      })
      .select()
      .single();
    
    if (paymentError) {
      console.error('Payment insert error:', paymentError);
      return res.status(500).json({ error: 'Failed to record payment' });
    }
    
    // Get transaction and calculate new payment status
    const { data: transaction } = await supabase
      .from('transactions')
      .select('total_amount')
      .eq('id', transaction_id)
      .single();
    
    if (transaction) {
      // Get total paid
      const { data: payments } = await supabase
        .from('transaction_payments')
        .select('amount')
        .eq('transaction_id', transaction_id);
      
      const totalPaid = payments ? payments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0) : 0;
      const totalAmount = parseFloat(transaction.total_amount || 0);
      
      let newStatus = 'unpaid';
      if (totalPaid >= totalAmount) {
        newStatus = 'paid';
      } else if (totalPaid > 0) {
        newStatus = 'partial';
      }
      
      // Update transaction payment_status
      await supabase
        .from('transactions')
        .update({ payment_status: newStatus })
        .eq('id', transaction_id);
    }
    
    res.status(201).json({
      message: 'Payment recorded successfully',
      payment
    });
  } catch (error) {
    console.error('Record payment error:', error);
    res.status(500).json({ error: 'Failed to record payment' });
  }
});

// GET /api/receivables/:transaction_id/payments - Get payment history
router.get('/:transaction_id/payments', async (req, res) => {
  try {
    const { transaction_id } = req.params;
    const { business_id } = req.query;
    
    const { data, error } = await supabase
      .from('transaction_payments')
      .select('*')
      .eq('transaction_id', transaction_id)
      .eq('business_id', business_id)
      .order('paid_at', { ascending: false });
    
    if (error) {
      console.error('Payment history error:', error);
      return res.status(500).json({ error: 'Failed to fetch payment history' });
    }
    
    res.json({ payments: data || [] });
  } catch (error) {
    console.error('Payment history error:', error);
    res.status(500).json({ error: 'Failed to fetch payment history' });
  }
});

export default router;
