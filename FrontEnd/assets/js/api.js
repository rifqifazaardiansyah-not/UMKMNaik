/**
 * UMKMNaik API Client
 * Wrapper untuk fetch API ke backend Express
 */

const API_BASE_URL = '/api'; // Relative URL - same server

class UMKMNaikAPI {
  constructor() {
    this.token = localStorage.getItem('token');
    this.businessId = localStorage.getItem('business_id');
  }

  // Helper method untuk fetch dengan auth header
  async fetch(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  }

  // === AUTH ===
  async register(name, email, password) {
    return this.fetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
  }

  async login(email, password) {
    const result = await this.fetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    
    if (result.user) {
      // Store user data
      localStorage.setItem('user', JSON.stringify(result.user));
      
      // Store businesses
      if (result.businesses && result.businesses.length > 0) {
        localStorage.setItem('businesses', JSON.stringify(result.businesses));
        
        // Auto-select first business
        const firstBusiness = result.businesses[0];
        this.setBusinessId(firstBusiness.id);
        localStorage.setItem('current_business', JSON.stringify(firstBusiness));
      }
    }
    
    return result;
  }

  async logout() {
    const result = await this.fetch('/auth/logout', { method: 'POST' });
    
    // Clear all local storage
    localStorage.removeItem('user');
    localStorage.removeItem('business_id');
    localStorage.removeItem('businesses');
    localStorage.removeItem('current_business');
    this.token = null;
    this.businessId = null;
    
    return result;
  }

  // === BUSINESSES ===
  async createBusiness(data) {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!user.id) throw new Error('User not logged in');
    
    return this.fetch('/businesses', {
      method: 'POST',
      body: JSON.stringify({
        user_id: user.id,
        ...data
      })
    });
  }

  async getBusinesses() {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!user.id) throw new Error('User not logged in');
    
    return this.fetch(`/businesses?user_id=${user.id}`);
  }

  async getBusinessDetail(businessId) {
    return this.fetch(`/businesses/${businessId}`);
  }

  async updateBusiness(businessId, data) {
    return this.fetch(`/businesses/${businessId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  // === DASHBOARD ===
  async getDashboard(period = 'month') {
    // Allow dashboard call without business_id for welcome state
    const params = new URLSearchParams({ period });
    if (this.businessId) {
      params.append('business_id', this.businessId);
    }
    return this.fetch(`/dashboard?${params}`);
  }

  // === TRANSACTIONS ===
  async getTransactions(filters = {}) {
    if (!this.businessId) {
      // Return empty state if no business
      return { transactions: [] };
    }
    
    const params = new URLSearchParams({
      business_id: this.businessId,
      ...filters
    });
    
    return this.fetch(`/transactions?${params}`);
  }

  async getTransactionDetail(id) {
    if (!this.businessId) throw new Error('Business ID required');
    return this.fetch(`/transactions/${id}?business_id=${this.businessId}`);
  }

  async createTransaction(data) {
    if (!this.businessId) throw new Error('Business ID required');
    
    return this.fetch('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        business_id: this.businessId,
        ...data
      })
    });
  }

  async updateTransaction(id, data) {
    if (!this.businessId) throw new Error('Business ID required');
    
    return this.fetch(`/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        business_id: this.businessId,
        ...data
      })
    });
  }

  async deleteTransaction(id) {
    if (!this.businessId) throw new Error('Business ID required');
    
    return this.fetch(`/transactions/${id}?business_id=${this.businessId}`, {
      method: 'DELETE'
    });
  }

  // === PRODUCTS ===
  async getProducts(filters = {}) {
    if (!this.businessId) {
      // Return empty state if no business
      return { products: [] };
    }
    
    const params = new URLSearchParams({
      business_id: this.businessId,
      ...filters
    });
    
    return this.fetch(`/produk?${params}`);
  }

  async saveProduct(data) {
    if (!this.businessId) throw new Error('Business ID required');
    
    return this.fetch('/produk', {
      method: 'POST',
      body: JSON.stringify({
        business_id: this.businessId,
        ...data
      })
    });
  }

  // === STOCK ===
  async getStock() {
    if (!this.businessId) {
      // Return empty state if no business
      return { stock_levels: [] };
    }
    return this.fetch(`/stok?business_id=${this.businessId}`);
  }

  async recordStockMovement(data) {
    if (!this.businessId) throw new Error('Business ID required');
    
    return this.fetch('/stok/mutasi', {
      method: 'POST',
      body: JSON.stringify({
        business_id: this.businessId,
        ...data
      })
    });
  }

  // === CONTACTS ===
  async getContacts(type = 'all') {
    if (!this.businessId) throw new Error('Business ID required');
    return this.fetch(`/kontak?business_id=${this.businessId}&type=${type}`);
  }

  // === RECEIVABLES ===
  async getReceivables(direction = 'receivable') {
    if (!this.businessId) throw new Error('Business ID required');
    return this.fetch(`/receivables?business_id=${this.businessId}&direction=${direction}`);
  }

  // === DATA SOURCES ===
  async getDataSources() {
    if (!this.businessId) throw new Error('Business ID required');
    return this.fetch(`/sumber-data?business_id=${this.businessId}`);
  }

  // Set business context
  setBusinessId(businessId) {
    this.businessId = businessId;
    localStorage.setItem('business_id', businessId);
  }
}

// Export instance
const api = new UMKMNaikAPI();
window.UMKMNaikAPI = api;

export default api;
