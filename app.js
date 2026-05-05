/* ═══════════════════════════════════════════
   app.js — Main Application Orchestrator
   ═══════════════════════════════════════════ */

var ChatApp = window.ChatApp || {};

(function () {
  "use strict";

  var UI = ChatApp.UI;
  var Chat = ChatApp.Chat;
  var API = ChatApp.API;
  var MM = ChatApp.Multimodal;

  var isStreaming = false;

  /* ─── DOM References ─── */
  function $(id) {
    return document.getElementById(id);
  }

  /* ─── Initialization ─── */
  document.addEventListener("DOMContentLoaded", async function () {
    // Wait for config to load from server first
    if (ChatApp.Config && ChatApp.Config.initAsync) {
      await ChatApp.Config.initAsync();
      console.log("[App] Config loaded successfully");
    }

    UI.initMarked();
    UI.renderModelSelector();
    UI.renderChatList();
    UI.renderAllMessages();

    // Migrate legacy Groq API key from old script.js
    migrateLegacyKey();

    bindEvents();
    setupTextarea();

    // Initialize sidebar state for mobile
    initializeSidebarForMobile();
  });

  /** Close sidebar on mobile on initial load */
  function initializeSidebarForMobile() {
    if (window.innerWidth <= 768) {
      UI.closeSidebar();
    }
  }

  /** Handle window resize to manage sidebar visibility */
  window.addEventListener("resize", function () {
    if (window.innerWidth > 768) {
      // Desktop: always show sidebar
      UI.openSidebar();
    }
  });

  /** Migrate the old hardcoded key if settings are empty */
  function migrateLegacyKey() {
    if (!API.getApiKey("groq")) {
      // Check if there was an old key in the code or localStorage
      var old = localStorage.getItem("chatHistory");
      // The original code had a hardcoded key — user should re-enter in settings
    }
  }

  /* ─── Event Bindings ─── */
  function bindEvents() {
    // ─── Sidebar Events ───
    $("new-chat-btn").addEventListener("click", function () {
      Chat.createConversation();
      UI.renderChatList();
      UI.renderAllMessages();
      UI.closeSidebar();
      $("user-input").focus();
    });

    $("delete-all-chats-btn").addEventListener("click", function () {
      if (confirm("Delete ALL chats? This cannot be undone.")) {
        // Create one new empty chat
        Chat.getAllConversations().forEach(function (conv) {
          Chat.deleteConversation(conv.id);
        });
        Chat.createConversation();
        UI.renderChatList();
        UI.renderAllMessages();
        UI.showToast("All chats cleared", "info");
      }
    });

    $("sidebar-toggle-btn").addEventListener("click", function () {
      UI.toggleSidebar();
    });

    $("sidebar-overlay").addEventListener("click", function () {
      UI.closeSidebar();
    });

    // Send
    $("send-btn").addEventListener("click", handleSend);

    // Enter to send (Shift+Enter for newline)
    $("user-input").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    });

    // Input change — toggle send button
    $("user-input").addEventListener("input", function () {
      UI.updateSendButton();
    });

    // Settings
    $("settings-btn").addEventListener("click", function () {
      UI.openSettings();
    });
    $("settings-close-btn").addEventListener("click", function () {
      UI.closeSettings();
    });
    $("settings-save-btn").addEventListener("click", function () {
      UI.saveSettings();
      UI.closeSettings();
    });
    // Close modal on overlay click
    $("settings-modal").addEventListener("click", function (e) {
      if (e.target === this) UI.closeSettings();
    });

    // Clear chat
    $("clear-chat-btn").addEventListener("click", function () {
      if (Chat.getAll().length === 0) return;
      if (confirm("Clear all messages in this chat?")) {
        Chat.clear();
        UI.renderAllMessages();
        UI.renderChatList();
        UI.showToast("Chat cleared", "info");
      }
    });

    // Image attachment
    $("attach-image-btn").addEventListener("click", function () {
      $("image-input").click();
    });
    $("image-input").addEventListener("change", handleImageAttach);

    // File attachment
    $("attach-file-btn").addEventListener("click", function () {
      $("file-input").click();
    });
    $("file-input").addEventListener("change", handleFileAttach);

    // Mic / STT
    if (MM.isSttSupported()) {
      $("mic-btn").addEventListener("click", handleMic);
    } else {
      $("mic-btn").style.opacity = "0.3";
      $("mic-btn").title = "Speech recognition not supported in this browser";
    }

    // Stop streaming
    $("stop-btn").addEventListener("click", function () {
      API.abortStream();
      isStreaming = false;
      UI.showStopButton(false);
    });

    // Quick prompts
    document.querySelectorAll(".quick-prompt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        $("user-input").value = this.getAttribute("data-prompt");
        UI.updateSendButton();
        handleSend();
      });
    });

    // Regenerate callback
    ChatApp.onRegenerate = handleRegenerate;

    // Edit+Resend callback
    ChatApp.onEditResend = function () {
      // After editing, resend the conversation
      sendToAI();
    };
  }

  function setupTextarea() {
    var textarea = $("user-input");
    UI.initTextareaAutoResize(textarea);
  }

  /* ─── Send Message ─── */
  async function handleSend() {
    if (isStreaming) return;

    var input = $("user-input");
    var text = input.value.trim();
    var attachments = UI.getPendingAttachments();

    if (!text && attachments.length === 0) return;

    // Check for image generation command
    if (MM.isImageCommand(text)) {
      handleImageGeneration(text);
      input.value = "";
      input.style.height = "auto";
      UI.updateSendButton();
      UI.clearAttachments();
      return;
    }

    // Add user message
    Chat.addMessage("user", text, { attachments: attachments });
    UI.renderAllMessages();
    UI.renderChatList();

    // Clear input
    input.value = "";
    input.style.height = "auto";
    UI.updateSendButton();
    UI.clearAttachments();

    // Send to AI
    await sendToAI();
  }

  /* ─── Stream AI Response ─── */
  async function sendToAI() {
    if (isStreaming) return;

    var modelId = UI.getSelectedModel();
    if (!modelId) {
      UI.showToast("Please select a model", "error");
      return;
    }

    var apiMessages = Chat.toApiMessages();
    if (apiMessages.length === 0) return;

    // Check if model supports vision when images are attached
    var modelConfig = API.getModelConfig(modelId);
    var hasImages = apiMessages.some(function (m) {
      return (
        Array.isArray(m.content)
        && m.content.some(function (p) {
          return p.type === "image_url";
        })
      );
    });
    if (hasImages && modelConfig && !modelConfig.vision) {
      UI.showToast(
        "Selected model doesn't support vision. Choose a vision model (marked with 👁).",
        "warning",
      );
    }

    // Create a placeholder message
    var placeholder = Chat.addMessage("assistant", "", { model: modelId });
    var streamUI = UI.createStreamingMessage(placeholder.id, modelId);

    isStreaming = true;
    UI.showStopButton(true);

    await API.streamChatCompletion(
      apiMessages,
      modelId,
      // onChunk
      function (chunk) {
        streamUI.update(chunk);
      },
      // onDone
      function () {
        var finalText = streamUI.getText();
        Chat.updateMessage(placeholder.id, finalText);
        streamUI.finalize();
        UI.renderChatList();
        isStreaming = false;
        UI.showStopButton(false);
      },
      // onError
      function (errMsg) {
        Chat.updateMessage(placeholder.id, "⚠️ Error: " + errMsg);
        streamUI.finalize();
        isStreaming = false;
        UI.showStopButton(false);
        UI.showToast("Error: " + errMsg, "error");
      },
    );
  }

  /* ─── Regenerate ─── */
  function handleRegenerate(msgId) {
    if (isStreaming) return;

    // Remove the AI message
    Chat.deleteMessage(msgId);
    UI.renderAllMessages();

    // Re-send to AI
    sendToAI();
  }

  /* ─── Image Generation ─── */
  async function handleImageGeneration(text) {
    var prompt = MM.extractImagePrompt(text);

    // Add user message
    Chat.addMessage("user", text);
    UI.renderAllMessages();

    // Create AI placeholder
    var placeholder = Chat.addMessage("assistant", "", {
      isGeneratedImage: true,
    });
    var container = $("messages-container");
    var row = document.createElement("div");
    row.className = "message-row";
    row.id = "row-" + placeholder.id;
    row.innerHTML =
      '<div class="message-avatar ai-avatar"><span class="material-icons-round" style="font-size:18px">auto_awesome</span></div>'
      + '<div class="message-content">'
      + '<div class="message-header"><span class="message-sender">NexusAI</span>'
      + '<span class="message-model-badge">FLUX</span></div>'
      + '<div class="message-body"><div class="image-gen-status">'
      + '<div class="spinner"></div> <span id="img-status-text">Generating image...</span>'
      + "</div></div>"
      + "</div>";
    container.appendChild(row);
    UI.scrollToBottom();

    try {
      var imageUrl = await API.generateImage(prompt, function (status) {
        var statusEl = $("img-status-text");
        if (statusEl) statusEl.textContent = status;
      });

      Chat.updateMessageFields(placeholder.id, {
        content: 'Generated image for: "' + prompt + '"',
        imageUrl: imageUrl,
        isGeneratedImage: true,
      });

      UI.renderAllMessages();
      UI.renderChatList();
      UI.showToast("Image generated successfully!", "success");
    } catch (err) {
      Chat.updateMessage(
        placeholder.id,
        "⚠️ Image generation failed: " + err.message,
      );
      Chat.updateMessageFields(placeholder.id, { isGeneratedImage: false });
      UI.renderAllMessages();
      UI.showToast("Image generation failed: " + err.message, "error");
    }
  }

  /* ─── Image Attachment ─── */
  async function handleImageAttach() {
    var files = $("image-input").files;
    if (!files || files.length === 0) return;

    for (var i = 0; i < files.length; i++) {
      try {
        var att = await MM.readImageFile(files[i]);
        UI.addAttachment(att);
      } catch (err) {
        UI.showToast("Error: " + err.message, "error");
      }
    }
    $("image-input").value = "";
    UI.updateSendButton();
  }

  /* ─── File Attachment ─── */
  async function handleFileAttach() {
    var file = $("file-input").files[0];
    if (!file) return;

    try {
      UI.showToast("Reading file...", "info");
      var att = await MM.readFile(file);
      UI.addAttachment(att);
      UI.showToast("File attached: " + file.name, "success");
    } catch (err) {
      UI.showToast("Error reading file: " + err.message, "error");
    }
    $("file-input").value = "";
    UI.updateSendButton();
  }

  /* ─── Mic / STT ─── */
  function handleMic() {
    var micBtn = $("mic-btn");

    if (MM.getIsRecording()) {
      MM.stopRecording();
      micBtn.classList.remove("recording");
      return;
    }

    micBtn.classList.add("recording");

    MM.startRecording(
      function (transcript, isFinal) {
        $("user-input").value = transcript;
        UI.updateSendButton();
        if (isFinal) {
          micBtn.classList.remove("recording");
        }
      },
      function () {
        micBtn.classList.remove("recording");
      },
    );
  }
})();
