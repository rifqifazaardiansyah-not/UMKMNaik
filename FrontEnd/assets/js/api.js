/**
 * UMKMNaik API Client
 * Wrapper untuk fetch API ke backend Express
 */

import { API_BASE_URL } from './config.js';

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

  // === AI CHAT ===
  async sendAIMessage(conversationId, message) {
    if (!this.businessId) throw new Error('Business ID required');
    
    // Get user from localStorage
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    return this.fetch('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        business_id: this.businessId,
        user_id: user.id || null,
        conversation_id: conversationId,
        message: message
      })
    });
  }

  async getConversations() {
    if (!this.businessId) return { conversations: [] };
    return this.fetch(`/ai/conversations?business_id=${this.businessId}`);
  }

  async getConversationMessages(conversationId) {
    if (!this.businessId) throw new Error('Business ID required');
    return this.fetch(`/ai/conversations/${conversationId}/messages?business_id=${this.businessId}`);
  }

  async getPendingEntries() {
    if (!this.businessId) return { pending_entries: [] };
    return this.fetch(`/ai/entries/pending?business_id=${this.businessId}`);
  }

  async confirmEntry(entryId) {
    if (!this.businessId) throw new Error('Business ID required');
    
    return this.fetch(`/ai/entries/${entryId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({
        business_id: this.businessId
      })
    });
  }

  async rejectEntry(entryId) {
    if (!this.businessId) throw new Error('Business ID required');
    
    return this.fetch(`/ai/entries/${entryId}/reject`, {
      method: 'POST',
      body: JSON.stringify({
        business_id: this.businessId
      })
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
    
    return this.fetch(`/products?${params}`);
  }

  async getProductCategories() {
    if (!this.businessId) {
      return { categories: [] };
    }
    
    const params = new URLSearchParams({
      business_id: this.businessId
    });
    
    return this.fetch(`/product-categories?${params}`);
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
  async getReceivables(params = {}) {
    if (!this.businessId) {
      return { receivables: [], summary: {} };
    }
    
    const queryParams = new URLSearchParams({
      business_id: this.businessId,
      ...params
    });
    
    return this.fetch(`/receivables?${queryParams}`);
  }

  async recordPayment(transactionId, paymentData) {
    if (!this.businessId) throw new Error('Business ID required');
    
    return this.fetch(`/receivables/${transactionId}/payments`, {
      method: 'POST',
      body: JSON.stringify({
        business_id: this.businessId,
        ...paymentData
      })
    });
  }

  async getPaymentHistory(transactionId) {
    if (!this.businessId) throw new Error('Business ID required');
    return this.fetch(`/receivables/${transactionId}/payments?business_id=${this.businessId}`);
  }

  // === DATA SOURCES ===
  async getDataSources() {
    if (!this.businessId) throw new Error('Business ID required');
    return this.fetch(`/sumber-data?business_id=${this.businessId}`);
  }

  // === EXPENSE CATEGORIES ===
  async getExpenseCategories() {
    if (!this.businessId) {
      return { categories: [] };
    }
    return this.fetch(`/expense-categories?business_id=${this.businessId}`);
  }

  // === REPORTS ===
  async getMonthlyReport(months = 6) {
    if (!this.businessId) {
      return { monthly_data: [] };
    }
    return this.fetch(`/reports/monthly?business_id=${this.businessId}&months=${months}`);
  }

  async getExpenseByCategory(months = 6) {
    if (!this.businessId) {
      return { categories: [] };
    }
    return this.fetch(`/reports/expense-by-category?business_id=${this.businessId}&months=${months}`);
  }

  async getGrossProfit(months = 6) {
    if (!this.businessId) {
      return { gross_profit: {} };
    }
    return this.fetch(`/reports/gross-profit?business_id=${this.businessId}&months=${months}`);
  }

  async getDataHealth() {
    if (!this.businessId) {
      return { health: {}, issues: [] };
    }
    return this.fetch(`/reports/data-health?business_id=${this.businessId}`);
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
