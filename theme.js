/* ═══════════════════════════════════════════
   theme.js — Light/Dark Mode Manager
   ═══════════════════════════════════════════ */

const ThemeManager = (function () {
  const STORAGE_KEY = "nexusai-theme";
  const DARK_THEME = "dark";
  const LIGHT_THEME = "light";

  /**
   * Initialize theme manager on DOM ready
   */
  function init() {
    // Set initial theme
    const savedTheme = getSavedTheme();
    const initialTheme = savedTheme || getSystemTheme();
    setTheme(initialTheme);

    // Setup theme toggle button
    const themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) {
      themeBtn.addEventListener("click", toggleTheme);
    }

    // Listen for system theme changes
    if (window.matchMedia) {
      window
        .matchMedia("(prefers-color-scheme: dark)")
        .addEventListener("change", (e) => {
          if (!getSavedTheme()) {
            setTheme(e.matches ? DARK_THEME : LIGHT_THEME);
          }
        });
    }
  }

  /**
   * Get saved theme from localStorage
   */
  function getSavedTheme() {
    return localStorage.getItem(STORAGE_KEY);
  }

  /**
   * Get system theme preference
   */
  function getSystemTheme() {
    if (window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? DARK_THEME
        : LIGHT_THEME;
    }
    return DARK_THEME; // Default fallback
  }

  /**
   * Get current theme
   */
  function getCurrentTheme() {
    return document.documentElement.getAttribute("data-theme") || DARK_THEME;
  }

  /**
   * Set theme and update UI
   */
  function setTheme(theme) {
    // Validate theme
    if (theme !== DARK_THEME && theme !== LIGHT_THEME) {
      theme = DARK_THEME;
    }

    // Apply theme to DOM
    document.documentElement.setAttribute("data-theme", theme);

    // Save to localStorage
    localStorage.setItem(STORAGE_KEY, theme);

    // Update button icon
    updateThemeIcon(theme);

    // Dispatch custom event
    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }));
  }

  /**
   * Toggle between light and dark themes
   */
  function toggleTheme() {
    const currentTheme = getCurrentTheme();
    const newTheme = currentTheme === DARK_THEME ? LIGHT_THEME : DARK_THEME;
    setTheme(newTheme);
  }

  /**
   * Update theme toggle button icon
   */
  function updateThemeIcon(theme) {
    const themeBtn = document.getElementById("theme-toggle-btn");
    if (!themeBtn) return;

    const icon = themeBtn.querySelector(".material-icons-round");
    if (!icon) return;

    if (theme === LIGHT_THEME) {
      icon.textContent = "light_mode";
      themeBtn.title = "Switch to dark mode";
    } else {
      icon.textContent = "dark_mode";
      themeBtn.title = "Switch to light mode";
    }
  }

  // Public API
  return {
    init,
    toggleTheme,
    setTheme,
    getCurrentTheme,
    getSavedTheme,
    getSystemTheme,
  };
})();

// Initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    ThemeManager.init();
  });
} else {
  ThemeManager.init();
}
