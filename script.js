/**
 * Pidima Chat Assistant - Main JavaScript Module
 * A vanilla JavaScript chat interface with theme switching and typing indicators
 */

// ===================================
// CONFIGURATION & CONSTANTS
// ===================================
const CONFIG = {
  // Animation timings
  TYPING_DELAY: 1000,
  RESPONSE_DELAY: 2000,
  MESSAGE_ANIMATION_DURATION: 250,

  // Input constraints
  MAX_MESSAGE_LENGTH: 1000,

  // Local storage keys
  STORAGE_KEYS: {
    THEME: "pidima-chat-theme",
    MESSAGES: "pidima-chat-messages",
  },

  // Simulated AI responses
  AI_RESPONSES: [
    "I'd be happy to help you with that! Can you provide more details about what you're looking for?",
    "That's a great question! Let me think about the best way to explain this...",
    "Based on your query, I can suggest a few different approaches. Which one interests you most?",
    "I understand what you're asking. Here's what I'd recommend...",
    "Let me walk you through this step by step.",
    "That's an excellent point! Have you considered this perspective?",
    "I can help you with documentation, code examples, or general questions. What would be most useful?",
    "Thanks for that question! This is actually a common issue that many users face.",
  ],
};

// ===================================
// UTILITY FUNCTIONS
// ===================================
const Utils = {
  /**
   * Generate a unique ID for messages
   */
  generateId: () =>
    `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,

  /**
   * Format timestamp for display with relative time
   */
  formatTime: (timestamp) => {
    const now = Date.now();
    const diff = now - timestamp;

    if (diff < 60000) {
      // Less than 1 minute
      return "Just now";
    } else if (diff < 1800000) {
      // Less than 30 minutes
      const minutes = Math.floor(diff / 60000);
      return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    } else if (diff < 86400000) {
      // less than 1 day
      const date = new Date(timestamp);
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else {
      // More than 1 day - show date
      const date = new Date(timestamp);
      return date.toLocaleDateString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  },

  /**
   * Format exact timestamp for tooltip display
   */
  formatExactTime: (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString([], {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  },

  /**
   * Debounce function for performance optimization
   */
  debounce: (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  /**
   * Get random AI response
   */
  getRandomResponse: () => {
    return CONFIG.AI_RESPONSES[
      Math.floor(Math.random() * CONFIG.AI_RESPONSES.length)
    ];
  },

  /**
   * Sanitize HTML content
   */
  sanitizeHTML: (str) => {
    const temp = document.createElement("div");
    temp.textContent = str;
    return temp.innerHTML;
  },
};

// ===================================
// THEME MANAGER
// ===================================
const ThemeManager = {
  init() {
    const savedTheme = localStorage.getItem(CONFIG.STORAGE_KEYS.THEME);
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const theme = savedTheme || (prefersDark ? "dark" : "light");

    this.setTheme(theme);
    this.setupThemeToggle();
    this.watchSystemTheme();
  },

  setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(CONFIG.STORAGE_KEYS.THEME, theme);
  },

  toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const newTheme = current === "dark" ? "light" : "dark";
    this.setTheme(newTheme);
  },

  setupThemeToggle() {
    const themeToggle = document.getElementById("themeToggle");
    if (themeToggle) {
      themeToggle.addEventListener("click", () => this.toggleTheme());
    }
  },

  watchSystemTheme() {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    mediaQuery.addListener((e) => {
      // Only auto-switch if user hasn't manually set a preference
      if (!localStorage.getItem(CONFIG.STORAGE_KEYS.THEME)) {
        this.setTheme(e.matches ? "dark" : "light");
      }
    });
  },
};

// ===================================
// MESSAGE MANAGER
// ===================================
const MessageManager = {
  messages: [],
  messagesContainer: null,

  init() {
    this.messagesContainer = document.getElementById("chatMessages");
    this.loadMessages();
    this.renderMessages();
    this.startTimestampUpdates();
  },

  loadMessages() {
    try {
      const saved = localStorage.getItem(CONFIG.STORAGE_KEYS.MESSAGES);
      this.messages = saved ? JSON.parse(saved) : this.getDefaultMessages();
    } catch (error) {
      console.warn("Failed to load messages from localStorage:", error);
      this.messages = this.getDefaultMessages();
    }
  },

  saveMessages() {
    try {
      localStorage.setItem(
        CONFIG.STORAGE_KEYS.MESSAGES,
        JSON.stringify(this.messages)
      );
    } catch (error) {
      console.warn("Failed to save messages to localStorage:", error);
    }
  },

  getDefaultMessages() {
    return [
      {
        id: Utils.generateId(),
        type: "bot",
        content:
          "Hello! I'm your Pidima AI assistant. How can I help you with your documentation today?",
        timestamp: Date.now(),
      },
    ];
  },

  addMessage(type, content) {
    const message = {
      id: Utils.generateId(),
      type,
      content: Utils.sanitizeHTML(content.trim()),
      timestamp: Date.now(),
    };

    this.messages.push(message);
    this.saveMessages();
    this.renderMessage(message);
    this.scrollToBottom();

    return message;
  },

  renderMessages() {
    if (!this.messagesContainer) return;

    this.messagesContainer.innerHTML = "";
    this.messages.forEach((message) => this.renderMessage(message));
    this.scrollToBottom();
  },

  renderMessage(message) {
    if (!this.messagesContainer) return;

    const messageElement = document.createElement("div");
    messageElement.className = `message ${message.type}-message`;
    messageElement.setAttribute("data-message-id", message.id);
    messageElement.setAttribute(
      "data-timestamp",
      new Date(message.timestamp).toISOString()
    );

    messageElement.innerHTML = `
      <div class="message-content">
        <p>${message.content}</p>
      </div>
      <div class="message-timestamp" title="${Utils.formatExactTime(
        message.timestamp
      )}">${Utils.formatTime(message.timestamp)}</div>
    `;

    this.messagesContainer.appendChild(messageElement);
  },

  scrollToBottom() {
    if (this.messagesContainer) {
      this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
  },

  clearHistory() {
    this.messages = this.getDefaultMessages();
    this.saveMessages();
    this.renderMessages();
  },

  /**
   * Update all visible timestamps to show current relative time
   */
  updateTimestamps() {
    if (!this.messagesContainer) return;

    const messageElements = this.messagesContainer.querySelectorAll(".message");
    messageElements.forEach((element) => {
      const messageId = element.getAttribute("data-message-id");
      const message = this.messages.find((msg) => msg.id === messageId);

      if (message) {
        const timestampElement = element.querySelector(".message-timestamp");
        if (timestampElement) {
          timestampElement.textContent = Utils.formatTime(message.timestamp);
          timestampElement.title = Utils.formatExactTime(message.timestamp);
        }
      }
    });
  },

  /**
   * Start periodic timestamp updates
   */
  startTimestampUpdates() {
    // Update timestamps every minute
    this.timestampInterval = setInterval(() => {
      this.updateTimestamps();
    }, 60000); // 60 seconds
  },

  /**
   * Stop periodic timestamp updates
   */
  stopTimestampUpdates() {
    if (this.timestampInterval) {
      clearInterval(this.timestampInterval);
      this.timestampInterval = null;
    }
  },
};

// ===================================
// TYPING INDICATOR
// ===================================
const TypingIndicator = {
  element: null,
  isVisible: false,

  init() {
    this.element = document.getElementById("typingIndicator");
  },

  show() {
    if (this.element && !this.isVisible) {
      this.element.classList.add("visible");
      this.isVisible = true;
      MessageManager.scrollToBottom();
    }
  },

  hide() {
    if (this.element && this.isVisible) {
      this.element.classList.remove("visible");
      this.isVisible = false;
    }
  },
};

// ===================================
// CHAT INPUT MANAGER
// ===================================
const ChatInput = {
  form: null,
  input: null,
  sendButton: null,
  charCounter: null,

  init() {
    this.form = document.getElementById("chatForm");
    this.input = document.getElementById("chatInput");
    this.sendButton = document.getElementById("sendButton");
    this.charCounter = document.getElementById("charCount");

    if (!this.form || !this.input || !this.sendButton) {
      console.error("Chat input elements not found");
      return;
    }

    this.setupEventListeners();
    this.updateCharCounter();
    this.updateSendButton();
  },

  setupEventListeners() {
    // Form submission
    this.form.addEventListener("submit", (e) => this.handleSubmit(e));

    // Input events
    this.input.addEventListener("input", () => {
      this.updateCharCounter();
      this.updateSendButton();
      this.autoResize();
    });

    // Keyboard shortcuts
    this.input.addEventListener("keydown", (e) => this.handleKeydown(e));

    // Prevent empty submissions
    this.sendButton.addEventListener("click", (e) => {
      if (!this.isValidMessage()) {
        e.preventDefault();
      }
    });
  },

  handleSubmit(e) {
    e.preventDefault();

    const message = this.input.value.trim();
    if (!this.isValidMessage(message)) return;

    // Add user message
    MessageManager.addMessage("user", message);

    // Clear input
    this.clearInput();

    // Simulate AI response
    this.simulateAIResponse();
  },

  handleKeydown(e) {
    // Submit on Enter (but not Shift+Enter for new lines)
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      this.form.dispatchEvent(new Event("submit"));
    }
  },

  isValidMessage(message = this.input.value) {
    return (
      message.trim().length > 0 && message.length <= CONFIG.MAX_MESSAGE_LENGTH
    );
  },

  updateCharCounter() {
    if (this.charCounter) {
      const count = this.input.value.length;
      this.charCounter.textContent = count;

      // Visual feedback for approaching limit
      const isNearLimit = count > CONFIG.MAX_MESSAGE_LENGTH * 0.8;
      this.charCounter.style.color = isNearLimit
        ? "var(--color-warning)"
        : "inherit";
    }
  },

  updateSendButton() {
    if (this.sendButton) {
      this.sendButton.disabled = !this.isValidMessage();
    }
  },

  autoResize() {
    if (this.input) {
      this.input.style.height = "40px";
      this.input.style.height = Math.min(this.input.scrollHeight, 120) + "px";
    }
  },

  clearInput() {
    if (this.input) {
      this.input.value = "";
      this.input.style.height = "40px";
      this.updateCharCounter();
      this.updateSendButton();
      this.input.focus();
    }
  },

  simulateAIResponse() {
    // Show typing indicator
    TypingIndicator.show();

    // Simulate AI thinking time
    setTimeout(() => {
      TypingIndicator.hide();

      // Add AI response
      const response = Utils.getRandomResponse();
      MessageManager.addMessage("bot", response);
    }, CONFIG.TYPING_DELAY + CONFIG.RESPONSE_DELAY);
  },
};

// ===================================
// CHAT WIDGET MANAGER
// ===================================
const ChatWidget = {
  widget: null,
  toggleButton: null,
  isOpen: false,

  init() {
    this.widget = document.getElementById("chatWidget");
    this.toggleButton = document.getElementById("chatToggle");

    if (!this.widget || !this.toggleButton) {
      console.error("Chat widget elements not found");
      return;
    }

    this.setupEventListeners();
    this.loadState();
  },

  setupEventListeners() {
    this.toggleButton.addEventListener("click", () => this.toggle());

    // Close on outside click (desktop) or outside touch (mobile)
    const handleOutsideInteraction = (e) => {
      if (this.isOpen && !this.widget.contains(e.target)) {
        this.close();
      }
    };
    
    document.addEventListener("click", handleOutsideInteraction);
    document.addEventListener("touchstart", handleOutsideInteraction, { passive: true });

    // Escape key to close
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.isOpen) {
        this.close();
      }
    });

    // Handle mobile swipe to close (optional enhancement)
    this.setupMobileGestures();
  },

  /**
   * Setup mobile gesture handling
   */
  setupMobileGestures() {
    const chatWindow = document.getElementById('chatWindow');
    if (!chatWindow) return;

    let startY = 0;
    let currentY = 0;
    let isDragging = false;

    chatWindow.addEventListener('touchstart', (e) => {
      startY = e.touches[0].clientY;
      isDragging = true;
    }, { passive: true });

    chatWindow.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      currentY = e.touches[0].clientY;
      
      // Prevent overscroll when at top of messages
      const messagesContainer = document.getElementById('chatMessages');
      if (messagesContainer && messagesContainer.scrollTop === 0 && currentY > startY) {
        e.preventDefault();
      }
    }, { passive: false });

    chatWindow.addEventListener('touchend', () => {
      if (!isDragging) return;
      isDragging = false;
      
      // If swiped down significantly, close chat (optional)
      const deltaY = currentY - startY;
      if (deltaY > 100 && this.isOpen) {
        // Optional: this.close(); - uncomment to enable swipe-to-close
      }
    }, { passive: true });
  },

  toggle() {
    this.isOpen ? this.close() : this.open();
  },

  open() {
    if (!this.isOpen) {
      this.widget.classList.add("open");
      this.isOpen = true;
      this.saveState();

      // Focus input when opening
      setTimeout(() => {
        const input = document.getElementById("chatInput");
        if (input) input.focus();
      }, CONFIG.MESSAGE_ANIMATION_DURATION);
    }
  },

  close() {
    if (this.isOpen) {
      this.widget.classList.remove("open");
      this.isOpen = false;
      this.saveState();
    }
  },

  saveState() {
    try {
      localStorage.setItem("pidima-chat-open", this.isOpen.toString());
    } catch (error) {
      console.warn("Failed to save chat state:", error);
    }
  },

  loadState() {
    try {
      const saved = localStorage.getItem("pidima-chat-open");
      if (saved === "true") {
        this.open();
      }
    } catch (error) {
      console.warn("Failed to load chat state:", error);
    }
  },
};

// ===================================
// APPLICATION INITIALIZATION
// ===================================
const ChatApp = {
  init() {
    // Wait for DOM to be fully loaded
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => this.initialize());
    } else {
      this.initialize();
    }
  },

  initialize() {
    try {
      // Initialize all modules
      ThemeManager.init();
      MessageManager.init();
      TypingIndicator.init();
      ChatInput.init();
      ChatWidget.init();

      // Add global error handler
      this.setupErrorHandling();

      // Setup lifecycle handlers
      this.setupLifecycleHandlers();

      console.log("Pidima Chat Assistant initialized successfully");
    } catch (error) {
      console.error("Failed to initialize chat application:", error);
    }
  },

  setupErrorHandling() {
    window.addEventListener("error", (event) => {
      console.error("Global error:", event.error);
    });

    window.addEventListener("unhandledrejection", (event) => {
      console.error("Unhandled promise rejection:", event.reason);
    });
  },

  /**
   * Clean up resources and intervals
   */
  cleanup() {
    MessageManager.stopTimestampUpdates();
    console.log("Chat application cleaned up successfully");
  },

  /**
   * Setup application lifecycle handlers
   */
  setupLifecycleHandlers() {
    // Clean up resources when page is unloaded
    window.addEventListener("beforeunload", () => {
      this.cleanup();
    });

    // Handle page visibility changes (optional: pause updates when hidden)
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        // Page is hidden, could pause some operations
        console.log("Page hidden - chat running in background");
      } else {
        // Page is visible again, refresh timestamps
        MessageManager.updateTimestamps();
        console.log("Page visible - chat active");
      }
    });

    // Handle mobile-specific optimizations
    this.setupMobileOptimizations();
  },

  /**
   * Setup mobile-specific optimizations
   */
  setupMobileOptimizations() {
    // Detect mobile device
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    
    if (isMobile || isTouch) {
      document.body.classList.add('mobile-device');
      
      // Prevent zoom on input focus for iOS
      const viewportMeta = document.querySelector('meta[name="viewport"]');
      if (viewportMeta) {
        viewportMeta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
      }
      
      // Handle orientation changes
      window.addEventListener('orientationchange', () => {
        setTimeout(() => {
          // Refresh chat window positioning after orientation change
          if (ChatWidget.isOpen) {
            MessageManager.scrollToBottom();
          }
        }, 100);
      });

      // Add touch-friendly class for enhanced touch targets
      document.documentElement.classList.add('touch-device');
      
      console.log('Mobile optimizations enabled');
    }

    // Handle window resize for responsive adjustments
    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        if (ChatWidget.isOpen) {
          MessageManager.scrollToBottom();
        }
      }, 250);
    });
  },
};

// ===================================
// START THE APPLICATION
// ===================================
ChatApp.init();

// ===================================
// DEVELOPMENT UTILITIES
// ===================================
if (typeof window !== "undefined") {
  // Expose utilities for debugging
  window.PidimaChat = {
    ThemeManager,
    MessageManager,
    ChatWidget,
    Utils,
    CONFIG,
  };
}
