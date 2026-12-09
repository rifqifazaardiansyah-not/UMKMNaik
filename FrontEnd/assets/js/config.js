/**
 * Frontend Configuration
 * Auto-detect environment and set API base URL
 */

// Detect if running from Live Server (different port) or served by backend
const isLiveServer = window.location.port !== '3001' && window.location.port !== '';

export const API_BASE_URL = isLiveServer 
  ? 'http://localhost:3001/api'  // Live Server -> hit backend API
  : '/api';                        // Served by backend -> relative URL

export const FRONTEND_MODE = isLiveServer ? 'development' : 'production';

console.log('🔧 Frontend mode:', FRONTEND_MODE);
console.log('📡 API Base URL:', API_BASE_URL);
