// require("dotenv").config();
// const API_KEY = process.env.API_KEY;

// Use API key from config (stored in localStorage or .env)
const API_KEY = ChatApp.Config.getApiKey("groq") || "";

let messages = JSON.parse(localStorage.getItem("chatHistory")) || [];

document.addEventListener("DOMContentLoaded", () => {
  const chatHistory = document.getElementById("chat-history");
  const userInput = document.getElementById("user-input");
  const sendButton = document.getElementById("send-button");
  const modelSelect = document.getElementById("model-select");

  // 🧠 render old chat from localStorage
  function renderMessages() {
    chatHistory.innerHTML = "";

    messages.forEach((msg) => {
      const messageDiv = document.createElement("div");
      messageDiv.classList.add("message", msg.role === "user" ? "user" : "ai");

      const bubbleDiv = document.createElement("div");
      bubbleDiv.classList.add("message-bubble");
      bubbleDiv.textContent = msg.content;

      messageDiv.appendChild(bubbleDiv);
      chatHistory.appendChild(messageDiv);
    });

    chatHistory.scrollTop = chatHistory.scrollHeight;
  }

  renderMessages();

  async function getAIResponse(messages) {
    const selectedModel = modelSelect.value;

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: selectedModel,
        messages: messages,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error?.message || "API Error");
    }

    return data.choices?.[0]?.message?.content;
  }

  sendButton.addEventListener("click", async () => {
    const messageText = userInput.value.trim();
    if (!messageText) return;

    // 👤 user message
    messages.push({ role: "user", content: messageText });
    renderMessages();

    userInput.value = "";

    try {
      // 🤖 AI response
      const aiReply = await getAIResponse(messages);

      messages.push({ role: "assistant", content: aiReply });
      renderMessages();

      // 💾 save full chat
      localStorage.setItem("chatHistory", JSON.stringify(messages));
    } catch (err) {
      console.error(err);
      messages.push({ role: "assistant", content: "Error getting response" });
      renderMessages();
    }
  });

  userInput.addEventListener("keypress", (event) => {
    if (event.key === "Enter") {
      sendButton.click();
    }
  });
});
