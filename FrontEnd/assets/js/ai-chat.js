/**
 * AI Chat Manager for Catat Otomatis
 * Handles chat UI, message sending, and confirmation flow
 */

import api from './api.js';

class AIChatManager {
  constructor() {
    this.conversationId = this.loadConversationId(); // Load from storage
    this.pendingEntries = [];
    this.isProcessing = false;
    this.messageHistory = [];
  }

  /**
   * Load conversation ID from localStorage
   */
  loadConversationId() {
    const businessId = localStorage.getItem('business_id');
    if (!businessId) {
      console.warn('⚠️ No business ID in localStorage');
      return null;
    }
    
    // Get conversation ID for this business
    const key = `ai_conversation_${businessId}`;
    const conversationId = localStorage.getItem(key);
    
    console.log('📂 Loading conversation ID from storage');
    console.log('🔑 Storage key:', key);
    console.log('💬 Conversation ID:', conversationId || 'NOT FOUND');
    
    return conversationId;
  }

  /**
   * Save conversation ID to localStorage
   */
  saveConversationId(conversationId) {
    const businessId = localStorage.getItem('business_id');
    if (!businessId || !conversationId) {
      console.warn('⚠️ Cannot save conversation ID:', { businessId, conversationId });
      return;
    }
    
    const key = `ai_conversation_${businessId}`;
    localStorage.setItem(key, conversationId);
    this.conversationId = conversationId;
    console.log('💾 Conversation ID saved:', conversationId);
    console.log('🔑 Storage key:', key);
  }

  /**
   * Initialize chat on page load
   */
  async init() {
    console.log('🤖 AI Chat Manager initialized');
    console.log('💬 Conversation ID:', this.conversationId || 'New conversation');
    
    // Load chat history if conversation exists
    if (this.conversationId) {
      await this.loadChatHistory();
    }
    
    // Load pending entries
    await this.loadPendingEntries();
    
    // Setup form handler
    this.setupFormHandler();
    
    // Setup new conversation button
    this.setupNewConversationButton();
    
    // Setup example chips
    this.setupExampleChips();
    
    // Setup auto-confirm checkbox from business settings
    this.loadAutoConfirmSetting();
  }

  /**
   * Load chat history from server
   */
  async loadChatHistory() {
    try {
      const businessId = localStorage.getItem('business_id');
      if (!businessId || !this.conversationId) return;

      console.log('📥 Loading chat history...');
      
      const response = await api.fetch(`/ai/conversations/${this.conversationId}/messages?business_id=${businessId}`);
      
      if (response.messages && response.messages.length > 0) {
        // Hide empty state
        const emptyState = document.getElementById('chat-empty-state');
        if (emptyState) emptyState.style.display = 'none';
        
        // Add messages to UI
        response.messages.forEach(msg => {
          this.addMessageToUI(msg.role, msg.content, false); // false = don't scroll
        });
        
        // Scroll to bottom after all loaded
        this.scrollToBottom();
        
        console.log(`✅ Loaded ${response.messages.length} messages`);
      }
    } catch (error) {
      console.error('Load chat history error:', error);
      // If conversation not found or error, start fresh
      this.conversationId = null;
      this.saveConversationId(null);
    }
  }

  /**
   * Setup form submit handler
   */
  setupFormHandler() {
    const form = document.getElementById('catat-ai-form');
    const input = document.getElementById('pesan-ai');
    const sendBtn = document.getElementById('send-ai-btn');
    
    if (!form || !input) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const message = input.value.trim();
      if (!message || this.isProcessing) return;

      // Disable input
      this.isProcessing = true;
      input.disabled = true;
      sendBtn.disabled = true;

      try {
        // Clear input immediately
        input.value = '';
        
        // Add user message to UI
        this.addMessageToUI('user', message);
        
        // Show typing indicator
        this.showTypingIndicator();
        
        // Send to AI
        const result = await api.sendAIMessage(this.conversationId, message);
        
        console.log('📦 API Response:', result);
        console.log('  - conversation_id:', result.conversation_id);
        console.log('  - message:', result.message?.substring(0, 50));
        console.log('  - extracted_data:', result.extracted_data);
        console.log('  - confidence:', result.confidence);
        console.log('  - parsed_entry_id:', result.parsed_entry_id);
        console.log('  - product_not_found:', result.product_not_found);
        console.log('  - stock_insufficient:', result.stock_insufficient);
        
        // Update conversation ID
        if (result.conversation_id) {
          this.saveConversationId(result.conversation_id); // Save to storage
        }
        
        // Remove typing indicator
        this.removeTypingIndicator();
        
        // Add AI response
        this.addMessageToUI('assistant', result.message);
        
        // Handle special cases
        if (result.product_not_found) {
          console.log('⚠️ Product not found, suggested:', result.suggested_product);
          // User needs to create product first or confirm to create
          // TODO: Show product creation form
          return;
        }
        
        if (result.stock_insufficient) {
          console.log('❌ Stock insufficient:', result.stock_info);
          // Transaction blocked, user needs to add stock first
          // No card to show
          return;
        }
        
        // If extracted data, show confirmation card
        if (result.extracted_data && result.parsed_entry_id) {
          console.log('✅ Extracted data found, showing confirmation card...');
          this.showConfirmationCard(result.parsed_entry_id, result.extracted_data, result.confidence);
          
          // Add to sidebar manually (don't reload entire pending list)
          this.addPendingEntryToSidebar(result.parsed_entry_id, result.extracted_data, result.confidence);
          
        } else {
          console.log('⚠️ No extracted data or parsed_entry_id');
          if (!result.extracted_data) console.log('  - extracted_data is null/undefined');
          if (!result.parsed_entry_id) console.log('  - parsed_entry_id is null/undefined');
        }
        
        // Show toast
        if (window.UMKMUp && window.UMKMUp.showToast) {
          window.UMKMUp.showToast('Pesan terkirim');
        }
        
      } catch (error) {
        console.error('Send message error:', error);
        this.removeTypingIndicator();
        this.addMessageToUI('system', 'Maaf, terjadi kesalahan. Silakan coba lagi.');
        
        if (window.UMKMUp && window.UMKMUp.showToast) {
          window.UMKMUp.showToast('Gagal mengirim pesan: ' + error.message);
        }
      } finally {
        // Re-enable input
        this.isProcessing = false;
        input.disabled = false;
        sendBtn.disabled = false;
        input.focus();
      }
    });
  }

  /**
   * Setup example chip buttons
   */
  setupExampleChips() {
    const chips = document.querySelectorAll('[data-example]');
    const input = document.getElementById('pesan-ai');
    
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        if (input) {
          input.value = chip.dataset.example;
          input.focus();
        }
      });
    });
  }

  /**
   * Setup new conversation button
   */
  setupNewConversationButton() {
    const btn = document.getElementById('new-conversation-btn');
    if (!btn) {
      console.warn('⚠️ New conversation button not found');
      return;
    }

    btn.addEventListener('click', () => {
      if (this.isProcessing) return;
      
      // Confirm if there are messages
      if (this.messageHistory.length > 0) {
        const confirmed = confirm('Mulai percakapan baru? Riwayat saat ini akan disimpan dan Anda bisa mengaksesnya kembali nanti.');
        if (!confirmed) return;
      }
      
      // Clear conversation
      this.startNewConversation();
    });
  }

  /**
   * Start new conversation
   */
  startNewConversation() {
    // Clear conversation ID
    this.conversationId = null;
    this.saveConversationId(null);
    
    // Clear UI
    const chatStream = document.getElementById('chat-stream');
    const emptyState = document.getElementById('chat-empty-state');
    
    if (chatStream) {
      chatStream.innerHTML = '';
      if (emptyState) {
        chatStream.appendChild(emptyState);
        emptyState.style.display = 'block';
      } else {
        chatStream.innerHTML = '<div class="empty-state" id="chat-empty-state">Percakapan baru dimulai. Ketik atau klik mikrofon untuk mencatat transaksi.</div>';
      }
    }
    
    // Clear history
    this.messageHistory = [];
    
    console.log('🆕 New conversation started');
    
    // Show toast
    if (window.UMKMUp && window.UMKMUp.showToast) {
      window.UMKMUp.showToast('Percakapan baru dimulai');
    }
  }

  /**
   * Add message to chat UI
   */
  addMessageToUI(role, content, autoScroll = true) {
    const chatStream = document.getElementById('chat-stream');
    const emptyState = document.getElementById('chat-empty-state');
    
    if (!chatStream) return;
    
    // Hide empty state
    if (emptyState) {
      emptyState.style.display = 'none';
    }
    
    // Create message bubble
    const messageEl = document.createElement('div');
    messageEl.className = `chat-message ${role}`;
    
    if (role === 'user') {
      messageEl.innerHTML = `
        <div class="bubble user">
          <div class="message-content">${this.escapeHtml(content)}</div>
        </div>
      `;
    } else if (role === 'assistant') {
      messageEl.innerHTML = `
        <div class="bubble assistant">
          <div class="message-content">${this.escapeHtml(content)}</div>
        </div>
      `;
    } else if (role === 'system') {
      messageEl.innerHTML = `
        <div class="bubble system">
          <div class="message-content">${this.escapeHtml(content)}</div>
        </div>
      `;
    }
    
    chatStream.appendChild(messageEl);
    
    // Scroll to bottom if autoScroll enabled
    if (autoScroll) {
      this.scrollToBottom();
    }
    
    // Store in history
    this.messageHistory.push({ role, content });
  }

  /**
   * Scroll chat to bottom
   */
  scrollToBottom() {
    const chatStream = document.getElementById('chat-stream');
    if (chatStream) {
      setTimeout(() => {
        chatStream.scrollTop = chatStream.scrollHeight;
      }, 100);
    }
  }

  /**
   * Show typing indicator
   */
  showTypingIndicator() {
    const chatStream = document.getElementById('chat-stream');
    if (!chatStream) return;
    
    const indicator = document.createElement('div');
    indicator.className = 'chat-message assistant';
    indicator.id = 'typing-indicator';
    indicator.innerHTML = `
      <div class="bubble assistant">
        <div class="typing-indicator">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    `;
    
    chatStream.appendChild(indicator);
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  /**
   * Remove typing indicator
   */
  removeTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) {
      indicator.remove();
    }
  }

  /**
   * Show confirmation card after data extraction
   */
  showConfirmationCard(entryId, data, confidence) {
    const chatStream = document.getElementById('chat-stream');
    if (!chatStream) return;
    
    const items = data.items || [];
    const totalAmount = data.total_amount || 0;
    
    const card = document.createElement('div');
    card.className = 'chat-message assistant';
    card.innerHTML = `
      <div class="confirmation-card" data-entry-id="${entryId}">
        <div class="card-header">
          <strong>📋 Data yang akan dicatat:</strong>
          <span class="tag ${confidence > 0.9 ? 'ok' : 'warn'}">
            ${Math.round(confidence * 100)}% yakin
          </span>
        </div>
        <div class="card-body">
          <div class="data-preview">
            <div class="field-row">
              <span class="label">Jenis:</span>
              <span class="value">${data.transaction_type === 'sale' ? '💰 Penjualan' : '💸 Pengeluaran'}</span>
            </div>
            ${items.map(item => `
              <div class="field-row">
                <span class="label">${item.product_name}:</span>
                <span class="value">${item.quantity || 1} ${item.unit || 'pcs'} × Rp ${this.formatCurrency(item.unit_price || item.total_price)}</span>
              </div>
            `).join('')}
            <div class="field-row total">
              <span class="label">Total:</span>
              <span class="value"><strong>Rp ${this.formatCurrency(totalAmount)}</strong></span>
            </div>
            ${data.payment_method ? `
              <div class="field-row">
                <span class="label">Pembayaran:</span>
                <span class="value">${this.getPaymentMethodLabel(data.payment_method)}</span>
              </div>
            ` : ''}
          </div>
        </div>
        <div class="card-actions">
          <button class="btn ghost" onclick="window.aiChat.rejectEntry('${entryId}')">
            ✗ Batal
          </button>
          <button class="btn pri" onclick="window.aiChat.confirmEntry('${entryId}')">
            ✓ Konfirmasi & Simpan
          </button>
        </div>
      </div>
    `;
    
    chatStream.appendChild(card);
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  /**
   * Confirm entry and create transaction
   */
  async confirmEntry(entryId) {
    try {
      // Find card in BOTH locations
      // Chat: .confirmation-card is wrapped in .chat-message
      // Sidebar: .pending-entry is standalone
      let chatCard = null;
      const confirmationCardEl = document.querySelector(`.confirmation-card[data-entry-id="${entryId}"]`);
      if (confirmationCardEl) {
        // Find parent .chat-message wrapper
        chatCard = confirmationCardEl.closest('.chat-message');
        if (!chatCard) {
          // Fallback: maybe structure changed, use the card itself
          chatCard = confirmationCardEl;
        }
      }
      
      const sidebarCard = document.querySelector(`.pending-entry[data-entry-id="${entryId}"]`);
      
      console.log('🔍 Confirm - Looking for cards:');
      console.log('  Entry ID:', entryId);
      console.log('  Chat .confirmation-card found:', !!confirmationCardEl);
      console.log('  Chat .chat-message wrapper found:', !!chatCard);
      console.log('  Sidebar .pending-entry found:', !!sidebarCard);
      
      // Disable ALL buttons in both cards to prevent double-click
      const allButtons = [];
      if (chatCard) {
        allButtons.push(...chatCard.querySelectorAll('button'));
      }
      if (sidebarCard) {
        allButtons.push(...sidebarCard.querySelectorAll('button'));
      }
      allButtons.forEach(btn => btn.disabled = true);
      
      console.log('✅ Confirming entry via API:', entryId);
      
      // Confirm via API
      const result = await api.confirmEntry(entryId);
      
      console.log('✅ API response:', result);
      
      // Remove CHAT card with animation
      if (chatCard) {
        console.log('🎬 Animating chat card removal...');
        chatCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        chatCard.style.opacity = '0';
        chatCard.style.transform = 'scale(0.9)';
        setTimeout(() => {
          chatCard.remove();
          console.log('🗑️ ✅ Chat card removed from DOM');
        }, 320);
      } else {
        console.log('⚠️ Chat card not found, skipping removal');
      }
      
      // Remove SIDEBAR card with animation
      if (sidebarCard) {
        console.log('🎬 Animating sidebar card removal...');
        sidebarCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        sidebarCard.style.opacity = '0';
        sidebarCard.style.transform = 'translateX(20px)';
        setTimeout(() => {
          sidebarCard.remove();
          console.log('🗑️ ✅ Sidebar card removed from DOM');
          
          // Update counter after removal
          this.updatePendingCounter();
        }, 320);
      } else {
        console.log('⚠️ Sidebar card not found, updating counter anyway');
        this.updatePendingCounter();
      }
      
      // Add success message to chat
      this.addMessageToUI('system', '✅ Transaksi berhasil dicatat ke database!');
      
      // Show toast
      if (window.UMKMUp && window.UMKMUp.showToast) {
        window.UMKMUp.showToast('✅ Transaksi berhasil dicatat!');
      }
      
      // DON'T reload pending entries - cards already removed client-side
      
      // Optional: Clear conversation context to avoid AI confusion
      // Uncomment if you want fresh context after each transaction
      // this.startNewConversation();
      
    } catch (error) {
      console.error('❌ Confirm entry error:', error);
      
      // Re-enable buttons on error
      const confirmationCardEl = document.querySelector(`.confirmation-card[data-entry-id="${entryId}"]`);
      const chatCard = confirmationCardEl?.closest('.chat-message') || confirmationCardEl;
      const sidebarCard = document.querySelector(`.pending-entry[data-entry-id="${entryId}"]`);
      
      const allButtons = [];
      if (chatCard) {
        allButtons.push(...chatCard.querySelectorAll('button'));
      }
      if (sidebarCard) {
        allButtons.push(...sidebarCard.querySelectorAll('button'));
      }
      allButtons.forEach(btn => btn.disabled = false);
      
      // Show error message
      this.addMessageToUI('system', '❌ Gagal menyimpan: ' + error.message);
      
      if (window.UMKMUp && window.UMKMUp.showToast) {
        window.UMKMUp.showToast('❌ Gagal menyimpan transaksi');
      }
    }
  }

  /**
   * Reject entry
   */
  async rejectEntry(entryId) {
    // Confirm rejection first
    if (!confirm('Yakin ingin membatalkan data ini?')) {
      return;
    }
    
    try {
      // Find card in BOTH locations
      // Chat: .confirmation-card is wrapped in .chat-message
      // Sidebar: .pending-entry is standalone
      let chatCard = null;
      const confirmationCardEl = document.querySelector(`.confirmation-card[data-entry-id="${entryId}"]`);
      if (confirmationCardEl) {
        chatCard = confirmationCardEl.closest('.chat-message');
        if (!chatCard) {
          chatCard = confirmationCardEl;
        }
      }
      
      const sidebarCard = document.querySelector(`.pending-entry[data-entry-id="${entryId}"]`);
      
      console.log('🔍 Reject - Looking for cards:');
      console.log('  Entry ID:', entryId);
      console.log('  Chat .confirmation-card found:', !!confirmationCardEl);
      console.log('  Chat .chat-message wrapper found:', !!chatCard);
      console.log('  Sidebar .pending-entry found:', !!sidebarCard);
      
      console.log('✗ Rejecting entry via API:', entryId);
      
      // Reject via API
      await api.rejectEntry(entryId);
      
      console.log('✅ API response: entry rejected');
      
      // Remove CHAT card with animation
      if (chatCard) {
        console.log('🎬 Animating chat card removal...');
        chatCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        chatCard.style.opacity = '0';
        chatCard.style.transform = 'scale(0.9)';
        setTimeout(() => {
          chatCard.remove();
          console.log('🗑️ ✅ Chat card removed from DOM');
        }, 320);
      } else {
        console.log('⚠️ Chat card not found, skipping removal');
      }
      
      // Remove SIDEBAR card with animation
      if (sidebarCard) {
        console.log('🎬 Animating sidebar card removal...');
        sidebarCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        sidebarCard.style.opacity = '0';
        sidebarCard.style.transform = 'translateX(20px)';
        setTimeout(() => {
          sidebarCard.remove();
          console.log('🗑️ ✅ Sidebar card removed from DOM');
          
          // Update counter after removal
          this.updatePendingCounter();
        }, 320);
      } else {
        console.log('⚠️ Sidebar card not found, updating counter anyway');
        this.updatePendingCounter();
      }
      
      // Add message to chat
      this.addMessageToUI('system', '❌ Data dibatalkan.');
      
      // Show toast
      if (window.UMKMUp && window.UMKMUp.showToast) {
        window.UMKMUp.showToast('Data pencatatan dibatalkan');
      }
      
      // DON'T reload pending entries - cards already removed client-side
      
    } catch (error) {
      console.error('❌ Reject entry error:', error);
      
      // Show error
      this.addMessageToUI('system', '❌ Gagal membatalkan: ' + error.message);
      
      if (window.UMKMUp && window.UMKMUp.showToast) {
        window.UMKMUp.showToast('Gagal membatalkan: ' + error.message);
      }
    }
  }

  /**
   * Add single pending entry to sidebar (without reloading entire list)
   */
  addPendingEntryToSidebar(entryId, data, confidence) {
    const listEl = document.getElementById('pending-list');
    const countEl = document.getElementById('pending-count');
    
    if (!listEl) return;
    
    // Remove empty state if exists
    const emptyState = listEl.querySelector('.empty-state');
    if (emptyState) {
      emptyState.remove();
    }
    
    const items = data.items || [];
    const firstItem = items[0] || {};
    
    // Create new entry card
    const entryCard = document.createElement('div');
    entryCard.className = 'pending-entry';
    entryCard.setAttribute('data-entry-id', entryId);
    entryCard.innerHTML = `
      <div class="entry-preview">
        <div class="entry-type">
          ${data.transaction_type === 'sale' ? '💰 Penjualan' : '💸 Pengeluaran'}
        </div>
        <div class="entry-title">${firstItem.product_name || 'Item'}</div>
        <div class="entry-amount">Rp ${this.formatCurrency(data.total_amount || 0)}</div>
        <div class="entry-confidence">
          <span class="tag ${confidence > 0.9 ? 'ok' : 'warn'}">
            ${Math.round(confidence * 100)}% yakin
          </span>
        </div>
      </div>
      <div class="entry-actions">
        <button class="btn-icon" title="Konfirmasi" onclick="window.aiChat.confirmEntry('${entryId}')">
          ✓
        </button>
        <button class="btn-icon" title="Batal" onclick="window.aiChat.rejectEntry('${entryId}')">
          ✗
        </button>
      </div>
    `;
    
    // Add to top of list
    listEl.insertBefore(entryCard, listEl.firstChild);
    
    // Update counter
    if (countEl) {
      const currentCount = parseInt(countEl.textContent) || 0;
      countEl.textContent = currentCount + 1;
    }
    
    console.log('➕ Pending entry added to sidebar:', entryId);
  }

  /**
   * Update pending counter only
   */
  updatePendingCounter() {
    const countEl = document.getElementById('pending-count');
    const listEl = document.getElementById('pending-list');
    
    if (countEl && listEl) {
      const remaining = listEl.querySelectorAll('.pending-entry').length;
      countEl.textContent = remaining;
      
      // Show empty state if no more entries
      if (remaining === 0) {
        listEl.innerHTML = '<div class="empty-state">Tidak ada entri menunggu konfirmasi.</div>';
      }
    }
  }

  /**
   * Load pending entries
   */
  async loadPendingEntries() {
    try {
      const result = await api.getPendingEntries();
      this.pendingEntries = result.pending_entries || [];
      
      console.log('📥 Loaded pending entries:', this.pendingEntries.length);
      
      // Filter out entries that are not actually pending
      this.pendingEntries = this.pendingEntries.filter(entry => {
        const isPending = entry.status === 'pending';
        if (!isPending) {
          console.warn('⚠️ Non-pending entry found:', entry.id, 'status:', entry.status);
        }
        return isPending;
      });
      
      console.log('📋 After filtering:', this.pendingEntries.length, 'pending entries');
      
      // Update UI
      this.updatePendingEntriesUI();
      
    } catch (error) {
      console.error('Load pending entries error:', error);
    }
  }

  /**
   * Update pending entries sidebar
   */
  updatePendingEntriesUI() {
    const countEl = document.getElementById('pending-count');
    const listEl = document.getElementById('pending-list');
    
    if (!listEl) return;
    
    // Update count
    if (countEl) {
      countEl.textContent = this.pendingEntries.length;
    }
    
    // Update list
    if (this.pendingEntries.length === 0) {
      listEl.innerHTML = '<div class="empty-state">Tidak ada entri menunggu konfirmasi.</div>';
      return;
    }
    
    listEl.innerHTML = this.pendingEntries.map(entry => {
      const data = entry.parsed_data;
      const items = data.items || [];
      const firstItem = items[0] || {};
      
      return `
        <div class="pending-entry" data-entry-id="${entry.id}">
          <div class="entry-preview">
            <div class="entry-type">
              ${data.transaction_type === 'sale' ? '💰 Penjualan' : '💸 Pengeluaran'}
            </div>
            <div class="entry-title">${firstItem.product_name || 'Item'}</div>
            <div class="entry-amount">Rp ${this.formatCurrency(data.total_amount || 0)}</div>
            <div class="entry-confidence">
              <span class="tag ${entry.confidence > 0.9 ? 'ok' : 'warn'}">
                ${Math.round(entry.confidence * 100)}% yakin
              </span>
            </div>
          </div>
          <div class="entry-actions">
            <button class="btn-icon" title="Konfirmasi" onclick="window.aiChat.confirmEntry('${entry.id}')">
              ✓
            </button>
            <button class="btn-icon" title="Batal" onclick="window.aiChat.rejectEntry('${entry.id}')">
              ✗
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Load auto-confirm setting
   */
  loadAutoConfirmSetting() {
    const checkbox = document.getElementById('auto-confirm-chk');
    if (!checkbox) return;
    
    // Load from business settings or localStorage
    const autoConfirm = localStorage.getItem('ai_auto_confirm') === 'true';
    checkbox.checked = autoConfirm;
    
    // Save on change
    checkbox.addEventListener('change', (e) => {
      localStorage.setItem('ai_auto_confirm', e.target.checked);
    });
  }

  /**
   * Utility: Format currency
   */
  formatCurrency(amount) {
    return Number(amount).toLocaleString('id-ID');
  }

  /**
   * Utility: Get payment method label
   */
  getPaymentMethodLabel(method) {
    const labels = {
      'cash': '💵 Tunai',
      'transfer': '🏦 Transfer',
      'qris': '📱 QRIS',
      'other': 'Lainnya'
    };
    return labels[method] || method;
  }

  /**
   * Utility: Escape HTML
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Create global instance
window.aiChat = new AIChatManager();

export default window.aiChat;
