# 🚀 NexusAI — Advanced AI Chat Application

A modern, feature-rich web-based AI chat application with multi-provider API support, multiple AI models, multimodal capabilities, and a beautiful dual-theme interface.

## 🚀 Quick Start

### Setup
1. Make sure you have Node.js installed
2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your API key in `.env` file:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   ```
   Get your Groq API key from: https://console.groq.com

4. Start the server:
   ```bash
   npm start
   ```

5. Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

### Default Configuration
- **Default Provider**: Groq ✅
- **Default Model**: Llama 3.3 70B
- **API Key Source**: Automatically loaded from `.env` file

## ✨ Features

- **🤖 Multi-Provider Support**: Seamlessly switch between different AI providers (Groq, OpenAI, etc.)
- **🧠 Multiple AI Models**: Access various language models including:
  - Llama 3.3 70B (Groq)
  - Llama 3.1 8B Fast (Groq)
  - Llama 4 Scout with Vision (Groq)
  - Mixtral 8x7B (Groq)
  - And more...
- **🖼️ Multimodal Support**: Upload and process images alongside text
- **💾 Chat History**: Persistent chat storage with localStorage
- **🌓 Light/Dark Mode**: Beautiful dual-theme interface with theme persistence
- **⚡ Real-time Streaming**: Stream AI responses as they're generated
- **📎 File Attachments**: Support for file uploads and attachments
- **🎙️ Voice Input**: Integrated microphone support for voice messages
- **💬 Syntax Highlighting**: Beautiful code block rendering with copy-to-clipboard
- **📱 Responsive Design**: Mobile-friendly interface with collapsible sidebar
- **🎨 Modern UI**: Premium glassmorphism design with smooth animations

## 🛠️ Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **UI Library**: Material Icons
- **Markdown Renderer**: Marked.js
- **Code Highlighting**: Highlight.js
- **API Integration**: Fetch API with multiple providers
- **Storage**: Browser LocalStorage
- **Build Tool**: Node.js, npm

## 📋 Project Structure

```
.
├── index.html          # Main HTML structure
├── styles.css          # Complete styling with light/dark themes
├── theme.js            # Theme management and persistence
├── app.js              # Main application orchestrator
├── api.js              # Multi-provider API routing
├── chat.js             # Chat logic and management
├── ui.js               # DOM rendering and UI utilities
├── script.js           # Legacy API key handling
├── multimodal.js       # Image/file handling
├── package.json        # Project dependencies
└── README.md           # This file
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Installation

1. **Clone or download the project**

   ```bash
   git clone <repository-url>
   cd lab
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up API Keys**

   - Create a `.env` file in the project root (see `.env.example` if provided)
   - Add your API keys:

   ```env
   GROQ_API_KEY=your_groq_api_key_here
   ```

   - Or configure them directly in the Settings menu within the app

4. **Run the application**
   - Open `index.html` directly in your browser, OR
   - Use a local server (recommended):
   ```bash
   npx http-server
   ```
   - Then navigate to `http://localhost:8080`

## 🎯 Usage

### Basic Chat

1. **Select a Model**: Choose your preferred AI model from the dropdown in the toolbar
2. **Type a Message**: Enter your message in the input field
3. **Send**: Click the send button or press Enter
4. **Stream Response**: Watch the AI response stream in real-time

### Advanced Features

#### Theme Switching

- Click the theme toggle button (🌙/☀️) in the toolbar
- Your preference is automatically saved
- Auto-detects system theme on first visit

#### Multimodal Inputs

- Click the image attachment button to upload images
- Click the file attachment button for document uploads
- Supported: PNG, JPG, GIF, WebP (images), TXT, PDF, MD, CSV, JSON, JS, PY, HTML, CSS (files)

#### Voice Input

- Click the microphone button to use voice input
- Browser must have microphone permissions enabled

#### Chat Management

- **New Chat**: Click "New Chat" button in sidebar
- **Clear Chat**: Click the delete button in toolbar
- **Rename Chat**: Right-click or hover over a chat in sidebar
- **Delete Chat**: Use the trash icon next to chat names
- **Clear All**: Click "Clear all chats" in sidebar footer

#### Code Blocks

- Copy code with the copy button that appears on hover
- Syntax highlighting automatically applied
- Language detection from code fence

### Keyboard Shortcuts

- **Enter**: Send message
- **Shift + Enter**: New line in input

## ⚙️ Configuration

### API Keys

You can configure API keys in two ways:

**Option 1: Environment Variables (.env)**

```env
GROQ_API_KEY=gsk_xxxxxxxxxxxxx
OPENAI_API_KEY=sk_xxxxxxxxxxxxx
```

**Option 2: In-App Settings**

1. Click the Settings button (⚙️) in toolbar
2. Enter your API keys
3. Keys are saved to localStorage

### Supported Providers

- **Groq**: Fast and free language models
- **OpenAI**: GPT-4, GPT-4 Turbo, GPT-3.5 Turbo
- More providers can be added by extending `api.js`

## 🎨 Customization

### Theme Colors

Edit CSS variables in `styles.css`:

**Dark Mode (Default)**

```css
:root {
  --bg-primary: #0a0a0a;
  --text-primary: #e4e4e7;
  --accent: #6366f1;
  /* ... more variables ... */
}
```

**Light Mode**

```css
[data-theme="light"] {
  --bg-primary: #ffffff;
  --text-primary: #1a1a1a;
  --accent: #6366f1;
  /* ... more variables ... */
}
```

### Adding New Providers

Edit `api.js` and add to `PROVIDERS` object:

```javascript
{
  id: "provider_name",
  name: "Provider Display Name",
  baseUrl: "https://api.provider.com/v1",
  authHeader: "Authorization",
  authPrefix: "Bearer ",
  models: [
    { id: "model-id", name: "Model Name", vision: false }
  ]
}
```

## 📱 Responsive Design

- **Desktop**: Full sidebar, optimal chat width
- **Tablet**: Collapsible sidebar with overlay
- **Mobile**: Full-screen chat with hamburger menu

Sidebar automatically collapses on screens smaller than 768px.

## 🔒 Security & Privacy

- Chat history stored locally in browser (`localStorage`)
- No data sent to third-party servers except API providers
- API keys should be kept secure and not committed to version control
- Use `.gitignore` to exclude `.env` files

## 🐛 Troubleshooting

### API Key Issues

- Verify your API key is valid
- Check if provider supports the selected model
- Ensure API key has necessary permissions

### Theme Not Persisting

- Clear browser cache/cookies
- Check if localStorage is enabled
- Try a different browser

### Images Not Uploading

- Verify image format is supported (PNG, JPG, GIF, WebP)
- Check image file size
- Ensure multimodal.js is loaded

### Code Not Highlighting

- Verify highlight.js is loaded
- Check browser console for errors
- Ensure language is properly detected

## 📝 File Descriptions

| File            | Purpose                                                       |
| --------------- | ------------------------------------------------------------- |
| `app.js`        | Main application orchestrator, handles UI events and app flow |
| `api.js`        | Multi-provider API routing and provider configuration         |
| `chat.js`       | Chat history management and message handling                  |
| `ui.js`         | DOM rendering, markdown processing, UI utilities              |
| `theme.js`      | Light/dark mode management and persistence                    |
| `multimodal.js` | Image/file attachment and processing                          |
| `script.js`     | Legacy Groq API key handling                                  |
| `styles.css`    | Complete styling with CSS variables for theming               |

## 🤝 Contributing

Contributions are welcome! To contribute:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License - see the `LICENSE` file for details.

## 🙏 Acknowledgments

- [Groq](https://groq.com/) - Fast AI inference
- [Marked.js](https://marked.js.org/) - Markdown rendering
- [Highlight.js](https://highlightjs.org/) - Code syntax highlighting
- [Google Material Icons](https://fonts.google.com/icons) - Icon library
- [Inter Font](https://fonts.google.com/specimen/Inter) - Typography

## 📞 Support

For issues, questions, or suggestions:

- Open an issue on GitHub
- Check existing documentation
- Review troubleshooting section above

## 🗺️ Roadmap

- [ ] Voice output/text-to-speech
- [ ] Collaborative chat sharing
- [ ] Plugin system for extensions
- [ ] Export chat as PDF/Markdown
- [ ] Advanced prompt templates
- [ ] Chat search and filtering
- [ ] User authentication
- [ ] Cloud sync for chat history

---

**Made with ❤️ by the NexusAI team**

_Last Updated: May 2026_
