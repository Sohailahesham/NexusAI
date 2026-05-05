/* ═══════════════════════════════════════════
   config.js — Environment & Configuration Manager
   ═══════════════════════════════════════════ */

var ChatApp = window.ChatApp || {};

ChatApp.Config = (function () {
  /* ─── Storage Keys ─── */
  const STORAGE_PREFIX = "nexusai_";
  const KEYS = {
    // API Keys
    GROQ_API_KEY: "groq_api_key",
    OPENAI_API_KEY: "openai_api_key",

    // Defaults
    GROQ_MODEL: "groq_model_default",
    OPENAI_MODEL: "openai_model_default",

    // Settings
    DEBUG_MODE: "debug_mode",
    DEFAULT_THEME: "default_theme",
    ENABLE_ANIMATIONS: "enable_animations",
    REQUEST_TIMEOUT: "request_timeout",
    CHAT_HISTORY_LIMIT: "chat_history_limit",
  };

  /* ─── Default Configuration ─── */
  const DEFAULTS = {
    GROQ_API_KEY: "",
    OPENAI_API_KEY: "",
    GROQ_MODEL: "llama-3.3-70b-versatile",
    OPENAI_MODEL: "gpt-4",
    DEBUG_MODE: false,
    DEFAULT_THEME: "dark",
    ENABLE_ANIMATIONS: true,
    REQUEST_TIMEOUT: 30000,
    CHAT_HISTORY_LIMIT: 50,
  };

  /**
   * Load API keys from server environment variables
   */
  async function loadFromServer() {
    try {
      const response = await fetch("/api/config");
      if (!response.ok) throw new Error("Failed to load config from server");

      const serverConfig = await response.json();

      // Map server config to storage keys
      const envConfig = {
        GROQ_API_KEY: serverConfig.groqApiKey,
        OPENAI_API_KEY: serverConfig.openaiApiKey,
        GROQ_MODEL: serverConfig.groqModelDefault,
        OPENAI_MODEL: serverConfig.openaiModelDefault,
        DEBUG_MODE: serverConfig.debugMode,
      };

      return envConfig;
    } catch (err) {
      console.warn("[Config] Could not load from server:", err.message);
      return {};
    }
  }

  /**
   * Initialize config from environment or localStorage
   */
  function init(envConfig = {}) {
    // Set defaults in localStorage if not present
    for (const [key, defaultValue] of Object.entries(DEFAULTS)) {
      if (!getLocal(key) && envConfig[key]) {
        setLocal(key, envConfig[key]);
      }
    }

    if (DEFAULTS.DEBUG_MODE) {
      console.log("[Config] Initialized with defaults:", DEFAULTS);
    }
  }

  /**
   * Initialize config asynchronously (loads from server first)
   */
  async function initAsync() {
    const serverConfig = await loadFromServer();
    init(serverConfig);
  }

  /**
   * Get value from localStorage with prefix
   */
  function getLocal(key) {
    const storageKey = STORAGE_PREFIX + key.toLowerCase();
    return localStorage.getItem(storageKey);
  }

  /**
   * Set value in localStorage with prefix
   */
  function setLocal(key, value) {
    const storageKey = STORAGE_PREFIX + key.toLowerCase();
    if (value === null) {
      localStorage.removeItem(storageKey);
    } else {
      localStorage.setItem(storageKey, value);
    }
  }

  /**
   * Get config value (localStorage > environment > default)
   */
  function get(key, fallback = null) {
    const stored = getLocal(key);
    if (stored) return stored;
    if (fallback !== null) return fallback;
    return DEFAULTS[key] || null;
  }

  /**
   * Set config value
   */
  function set(key, value) {
    setLocal(key, value);
    if (DEFAULTS.DEBUG_MODE) {
      console.log(`[Config] Set ${key} =`, value);
    }
  }

  /**
   * Get all API keys
   */
  function getApiKeys() {
    return {
      groq: get("GROQ_API_KEY"),
      openai: get("OPENAI_API_KEY"),
    };
  }

  /**
   * Set API key for provider
   */
  function setApiKey(provider, key) {
    const keyMap = {
      groq: "GROQ_API_KEY",
      openai: "OPENAI_API_KEY",
    };

    if (keyMap[provider]) {
      set(keyMap[provider], key);
      return true;
    }
    return false;
  }

  /**
   * Get API key for provider
   */
  function getApiKey(provider) {
    const keyMap = {
      groq: "GROQ_API_KEY",
      openai: "OPENAI_API_KEY",
    };

    if (keyMap[provider]) {
      return get(keyMap[provider]);
    }
    return null;
  }

  /**
   * Check if API key is configured for provider
   */
  function hasApiKey(provider) {
    const key = getApiKey(provider);
    return key && key.trim() !== "";
  }

  /**
   * Get all configuration as object
   */
  function getAll() {
    const config = {};
    for (const [key, defaultValue] of Object.entries(DEFAULTS)) {
      config[key] = get(key, defaultValue);
    }
    return config;
  }

  /**
   * Reset all configuration to defaults
   */
  function reset() {
    for (const key of Object.keys(DEFAULTS)) {
      setLocal(key, null);
    }
    if (DEFAULTS.DEBUG_MODE) {
      console.log("[Config] Configuration reset to defaults");
    }
  }

  /**
   * Clear sensitive data (API keys)
   */
  function clearSensitiveData() {
    setLocal("GROQ_API_KEY", null);
    setLocal("OPENAI_API_KEY", null);
    if (DEFAULTS.DEBUG_MODE) {
      console.log("[Config] Sensitive data cleared");
    }
  }

  /**
   * Export configuration for debugging (without sensitive data)
   */
  function exportSafe() {
    const config = getAll();
    // Remove sensitive data
    delete config.GROQ_API_KEY;
    delete config.OPENAI_API_KEY;
    return config;
  }

  // Public API
  return {
    KEYS,
    DEFAULTS,
    init,
    initAsync,
    loadFromServer,
    get,
    set,
    getLocal,
    setLocal,
    getApiKeys,
    setApiKey,
    getApiKey,
    hasApiKey,
    getAll,
    reset,
    clearSensitiveData,
    exportSafe,
  };
})();

// Auto-initialize on load (async to load from server)
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    ChatApp.Config.initAsync();
  });
} else {
  ChatApp.Config.initAsync();
}
