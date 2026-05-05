/**
 * server.js - Simple Node.js server that serves the app with environment variables
 * Loads .env file and injects API keys for client-side initialization
 */

require("dotenv").config();
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3001;

// Create server
const server = http.createServer((req, res) => {
  // API endpoint to get environment variables
  if (req.url === "/api/config" && req.method === "GET") {
    const config = {
      groqApiKey: process.env.GROQ_API_KEY || "",
      openaiApiKey: process.env.OPENAI_API_KEY || "",
      groqModelDefault:
        process.env.GROQ_MODEL_DEFAULT || "llama-3.3-70b-versatile",
      openaiModelDefault: process.env.OPENAI_MODEL_DEFAULT || "gpt-4",
      appEnv: process.env.APP_ENV || "development",
      debugMode: process.env.DEBUG_MODE === "true",
    };

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(config));
    return;
  }

  // Serve static files
  let filePath = path.join(__dirname, req.url === "/" ? "index.html" : req.url);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("404 Not Found");
      return;
    }

    const ext = path.extname(filePath);
    const contentTypes = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".json": "application/json",
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".gif": "image/gif",
      ".svg": "image/svg+xml",
    };

    const contentType = contentTypes[ext] || "text/plain";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════╗
║       NexusAI Server Running ✅             ║
╚════════════════════════════════════════════╝

📍 Server: http://localhost:${PORT}
🔑 API Keys Loaded: ${process.env.GROQ_API_KEY ? "✓ Groq" : "✗ Groq"} ${process.env.OPENAI_API_KEY ? "✓ OpenAI" : "✗ OpenAI"}
⚙️  Default Provider: Groq
📦 Environment: ${process.env.APP_ENV || "development"}
  `);
});
