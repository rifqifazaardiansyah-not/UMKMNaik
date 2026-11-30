import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase.js';

// Middleware untuk verify JWT token
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    // Verify token dengan Supabase Auth atau custom JWT
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Attach user ke request
    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
};

// Middleware untuk check business access
export const checkBusinessAccess = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const businessId = req.params.businessId || req.body.business_id || req.query.business_id;

    if (!businessId) {
      return res.status(400).json({ error: 'Business ID required' });
    }

    // Check if user is member of this business
    const { data, error } = await supabase
      .from('business_members')
      .select('role, is_active')
      .eq('business_id', businessId)
      .eq('user_id', userId)
      .single();

    if (error || !data || !data.is_active) {
      return res.status(403).json({ error: 'Access denied to this business' });
    }

    req.businessRole = data.role;
    req.businessId = businessId;
    next();
  } catch (error) {
    console.error('Business access check error:', error);
    res.status(500).json({ error: 'Failed to verify business access' });
  }
};

// Middleware untuk check role
export const requireRole = (roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.businessRole)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};
