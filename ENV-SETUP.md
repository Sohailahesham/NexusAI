# 🔐 Environment Setup Guide

This guide explains how to set up and manage sensitive data (API keys) in NexusAI using environment variables and the configuration system.

## 📋 Table of Contents

1. [Quick Start](#quick-start)
2. [Configuration Files](#configuration-files)
3. [API Keys Setup](#api-keys-setup)
4. [Security Best Practices](#security-best-practices)
5. [Troubleshooting](#troubleshooting)

## 🚀 Quick Start

### Step 1: Create `.env` File

1. Copy the `.env.example` file to create `.env`:

   ```bash
   cp .env.example .env
   ```

2. Open `.env` and fill in your API keys:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   OPENAI_API_KEY=your_openai_api_key_here
   ```

### Step 2: Get Your API Keys

#### Groq (Free & Fast)

- Visit: https://console.groq.com
- Sign up or login
- Navigate to API Keys section
- Copy your API key
- Paste into `.env`:
  ```env
  GROQ_API_KEY=gsk_xxxxxxxxxxxx
  ```

#### OpenAI (GPT-4, etc.)

- Visit: https://platform.openai.com/api-keys
- Create or copy your API key
- Paste into `.env`:
  ```env
  OPENAI_API_KEY=sk_xxxxxxxxxxxx
  ```

#### Other Providers

Follow the same pattern for other supported providers:

- **Anthropic (Claude)**: Get from https://console.anthropic.com
- **Google Gemini**: Get from https://aistudio.google.com
- **DeepSeek**: Get from https://platform.deepseek.com

### Step 3: Run the Application

```bash
npx http-server
```

Then open `http://localhost:8080` in your browser.

## 📄 Configuration Files

### `.env` (Git-ignored, never commit!)

- Contains your sensitive API keys
- **Must be kept secret** and never committed to version control
- Already listed in `.gitignore`

### `.env.example`

- Template file showing required environment variables
- Safe to commit to version control
- Use as reference for setting up `.env`

## 🔑 API Keys Setup

### Configuring API Keys

You have three ways to provide API keys:

#### Option 1: Direct `.env` File (Recommended)

```env
GROQ_API_KEY=gsk_xxxxxxxxxxxxx
OPENAI_API_KEY=sk_xxxxxxxxxxxxx
```

#### Option 2: In-App Settings (Runtime)

1. Open the app in browser
2. Click Settings (⚙️) button
3. Enter your API keys in the settings panel
4. Keys are saved to browser's localStorage

#### Option 3: JavaScript Console (Development)

```javascript
// Get current API key
ChatApp.Config.getApiKey("groq");

// Set API key at runtime
ChatApp.Config.setApiKey("groq", "gsk_xxxxxxxxxxxxx");

// View all config
ChatApp.Config.getAll();
```

### Checking API Key Status

```javascript
// Check if API key is set for a provider
ChatApp.Config.hasApiKey("groq"); // returns: true/false

// Get API key (returns empty string if not set)
ChatApp.Config.getApiKey("openai");

// Get all API keys
ChatApp.Config.getApiKeys();
```

## 🔒 Security Best Practices

### ✅ DO

- ✅ Keep API keys in `.env` file (git-ignored)
- ✅ Store API keys in browser localStorage (encrypted by browser)
- ✅ Use environment-specific keys if available
- ✅ Rotate keys periodically
- ✅ Add `.env` to `.gitignore` (already done)
- ✅ Clear sensitive data when needed:
  ```javascript
  ChatApp.Config.clearSensitiveData();
  ```

### ❌ DON'T

- ❌ Commit `.env` file to version control
- ❌ Share API keys in chat, emails, or public forums
- ❌ Hardcode API keys in source code
- ❌ Push API keys to public repositories
- ❌ Use production keys in development
- ❌ Share your `.env` file with untrusted users

## 🛡️ Browser Storage Security

NexusAI stores API keys in **browser localStorage**:

**Security Features:**

- Stored locally on your machine only
- Not transmitted to third parties (except to the API provider itself)
- Each browser/device has separate storage
- Clear browser storage to remove keys:
  ```javascript
  ChatApp.Config.clearSensitiveData();
  ```

**Limitations:**

- Anyone with access to your computer can view localStorage
- LocalStorage data persists after browser close
- Clearing browser cache may remove stored keys

## 🔄 Environment Variables Reference

### API Configuration

| Variable               | Description          | Example                   |
| ---------------------- | -------------------- | ------------------------- |
| `GROQ_API_KEY`         | Groq API key         | `gsk_xxxxx`               |
| `OPENAI_API_KEY`       | OpenAI API key       | `sk_xxxxx`                |
| `GROQ_MODEL_DEFAULT`   | Default Groq model   | `llama-3.3-70b-versatile` |
| `OPENAI_MODEL_DEFAULT` | Default OpenAI model | `gpt-4`                   |

### Application Settings

| Variable             | Description          | Default       |
| -------------------- | -------------------- | ------------- |
| `APP_ENV`            | Environment mode     | `development` |
| `DEBUG_MODE`         | Enable debug logging | `true`        |
| `DEFAULT_THEME`      | Initial theme        | `dark`        |
| `REQUEST_TIMEOUT`    | API timeout (ms)     | `30000`       |
| `CHAT_HISTORY_LIMIT` | Max chats to keep    | `50`          |
| `ENABLE_ANIMATIONS`  | UI animations        | `true`        |

## 📝 Configuration API

### Basic Methods

```javascript
// Get a value
ChatApp.Config.get("DEBUG_MODE");

// Set a value
ChatApp.Config.set("DEBUG_MODE", true);

// Get all configuration
ChatApp.Config.getAll();

// Export safe config (without API keys)
ChatApp.Config.exportSafe();
```

### API Key Methods

```javascript
// Get API key for provider
ChatApp.Config.getApiKey("groq");

// Set API key for provider
ChatApp.Config.setApiKey("groq", "gsk_xxxxx");

// Check if API key is configured
ChatApp.Config.hasApiKey("openai");

// Get all API keys
ChatApp.Config.getApiKeys();
```

### Storage Methods

```javascript
// Get raw localStorage value
ChatApp.Config.getLocal("GROQ_API_KEY");

// Set raw localStorage value
ChatApp.Config.setLocal("GROQ_API_KEY", "value");

// Clear all sensitive data
ChatApp.Config.clearSensitiveData();

// Reset everything to defaults
ChatApp.Config.reset();
```

## 🚨 Troubleshooting

### "API Key Invalid" Error

**Cause**: API key is not set or incorrect

**Solution**:

1. Verify API key in Settings
2. Check `.env` file has correct key
3. Regenerate API key from provider dashboard
4. Restart browser/clear localStorage

### "No API Key Found" Warning

**Cause**: App couldn't find any API key

**Solution**:

```javascript
// Set API key manually
ChatApp.Config.setApiKey("groq", "your_key_here");

// Verify it was set
ChatApp.Config.getApiKey("groq");
```

### Settings Not Persisting

**Cause**: Browser's localStorage might be disabled or full

**Solution**:

1. Check if localStorage is enabled in browser
2. Clear browser cache/storage
3. Try a different browser
4. Check if you're in private/incognito mode

### .env File Not Working

**Cause**: This is a client-side app, `.env` is for reference only

**Note**: The `.env` file in a browser app is for documentation. API keys must be:

- Set in Settings UI, OR
- Set via JavaScript console

See [Configuration Files](#configuration-files) section for details.

## 📚 Additional Resources

- [Groq API Documentation](https://console.groq.com/docs)
- [OpenAI API Reference](https://platform.openai.com/docs)
- [Anthropic Claude API](https://docs.anthropic.com)
- [Google Gemini API](https://ai.google.dev)

## 🤝 Support

For issues with environment setup:

1. Check this guide thoroughly
2. Review [Troubleshooting](#troubleshooting) section
3. Check browser console for errors (F12)
4. Clear localStorage and try again
5. Open an issue on GitHub

---

**Last Updated**: May 2026
