/* ═══════════════════════════════════════════
   ui.js — DOM Rendering & Event Helpers
   ═══════════════════════════════════════════ */

var ChatApp = window.ChatApp || {};

ChatApp.UI = (function () {
  /* ─── Element References ─── */
  function $(id) {
    return document.getElementById(id);
  }

  /* ─── Markdown Renderer ─── */
  function initMarked() {
    if (typeof marked !== "undefined") {
      marked.setOptions({ breaks: true, gfm: true });
    }
  }

  /** Render markdown text to HTML */
  function renderMarkdown(text) {
    if (typeof marked !== "undefined") {
      try {
        var html = marked.parse(text);
        return html;
      } catch (e) {
        return escapeHtml(text);
      }
    }
    return escapeHtml(text).replace(/\n/g, "<br>");
  }

  /** Escape HTML entities */
  function escapeHtml(text) {
    var div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  /** Post-process rendered HTML — add code copy buttons & highlight */
  function postProcessMessage(el) {
    // Highlight code blocks
    el.querySelectorAll("pre code").forEach(function (block) {
      if (typeof hljs !== "undefined") {
        hljs.highlightElement(block);
      }
      // Add code header with copy button
      var pre = block.parentElement;
      if (pre.querySelector(".code-header")) return;
      var lang = (block.className.match(/language-(\S+)/) || [])[1] || "";
      var header = document.createElement("div");
      header.className = "code-header";
      header.innerHTML =
        "<span>"
        + (lang || "code")
        + "</span>"
        + '<button class="copy-code-btn" title="Copy code">'
        + '<span class="material-icons-round">content_copy</span> Copy</button>';
      header
        .querySelector(".copy-code-btn")
        .addEventListener("click", function () {
          navigator.clipboard.writeText(block.textContent).then(function () {
            header.querySelector(".copy-code-btn").innerHTML =
              '<span class="material-icons-round">check</span> Copied!';
            setTimeout(function () {
              header.querySelector(".copy-code-btn").innerHTML =
                '<span class="material-icons-round">content_copy</span> Copy';
            }, 2000);
          });
        });
      pre.insertBefore(header, block);
    });

    // Make links open in new tab
    el.querySelectorAll("a").forEach(function (a) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
  }

  /** Format a timestamp */
  function formatTime(ts) {
    var d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  /* ─── Model Selector ─── */

  function renderModelSelector() {
    var select = $("model-select");
    if (!select) return;
    select.innerHTML = "";
    var providers = ChatApp.API.PROVIDERS;
    var groqFirstModel = null;

    for (var key in providers) {
      var prov = providers[key];
      var group = document.createElement("optgroup");
      group.label = prov.name + (prov.corsWarning ? " ⚠️" : "");
      prov.models.forEach(function (model) {
        var opt = document.createElement("option");
        opt.value = model.id;
        opt.textContent = model.name + (model.vision ? " 👁" : "");
        group.appendChild(opt);

        // Save the first Groq model as default
        if (key === "groq" && !groqFirstModel) {
          groqFirstModel = model.id;
        }
      });
      select.appendChild(group);
    }

    // Restore last selected, or default to first Groq model
    var saved = localStorage.getItem("nexusai_selected_model");
    if (saved) {
      select.value = saved;
    } else if (groqFirstModel) {
      select.value = groqFirstModel;
      localStorage.setItem("nexusai_selected_model", groqFirstModel);
    }

    select.addEventListener("change", function () {
      localStorage.setItem("nexusai_selected_model", select.value);
    });
  }

  function getSelectedModel() {
    var sel = $("model-select");
    return sel ? sel.value : "";
  }

  /* ─── Settings Modal ─── */

  function renderSettings() {
    var body = $("settings-body");
    if (!body) return;
    body.innerHTML = "";

    var providers = ChatApp.API.PROVIDERS;

    // API Key sections
    var allProviders = Object.keys(providers).map(function (k) {
      return providers[k];
    });
    // Add BFL
    allProviders.push({
      id: "bfl",
      name: "Black Forest Labs (FLUX) — Image Generation",
      corsWarning: false,
    });

    allProviders.forEach(function (prov) {
      var section = document.createElement("div");
      section.className = "settings-section";

      var title = document.createElement("div");
      title.className = "settings-section-title";
      title.textContent = prov.name;
      section.appendChild(title);

      var field = document.createElement("div");
      field.className = "settings-field";

      var label = document.createElement("label");
      label.textContent = "API Key";
      label.setAttribute("for", "key-" + prov.id);
      field.appendChild(label);

      var input = document.createElement("input");
      input.type = "password";
      input.id = "key-" + prov.id;
      input.placeholder = "Enter your " + prov.name + " API key";
      input.value = ChatApp.API.getApiKey(prov.id);
      input.autocomplete = "off";
      field.appendChild(input);

      if (prov.corsWarning) {
        var note = document.createElement("div");
        note.className = "field-note warning";
        note.textContent =
          "⚠️ This provider may require a CORS proxy for browser use.";
        field.appendChild(note);
      }

      section.appendChild(field);
      body.appendChild(section);
    });
  }

  function saveSettings() {
    var providers = ChatApp.API.PROVIDERS;
    var allIds = Object.keys(providers).map(function (k) {
      return providers[k].id;
    });
    allIds.push("bfl");

    allIds.forEach(function (id) {
      var input = $("key-" + id);
      if (input) {
        ChatApp.API.setApiKey(id, input.value.trim());
      }
    });

    showToast("Settings saved!", "success");
  }

  function openSettings() {
    renderSettings();
    $("settings-modal").classList.add("open");
  }

  function closeSettings() {
    $("settings-modal").classList.remove("open");
  }

  /* ─── Message Rendering ─── */

  function renderAllMessages() {
    var container = $("messages-container");
    var welcome = $("welcome-screen");
    var messages = ChatApp.Chat.getAll();

    container.innerHTML = "";

    if (messages.length === 0) {
      welcome.style.display = "";
      return;
    }
    welcome.style.display = "none";

    messages.forEach(function (msg) {
      var el = createMessageElement(msg);
      container.appendChild(el);
    });

    scrollToBottom();
  }

  function createMessageElement(msg) {
    var row = document.createElement("div");
    row.className = "message-row" + (msg.role === "user" ? " user-row" : "");
    row.id = "row-" + msg.id;

    if (msg.role === "user") {
      row.innerHTML = renderUserMessage(msg);
    } else {
      row.innerHTML = renderAIMessage(msg);
    }

    // Attach action events after HTML is set
    setTimeout(function () {
      attachMessageActions(row, msg);
    }, 0);
    return row;
  }

  function renderUserMessage(msg) {
    var attachHtml = "";
    if (msg.attachments && msg.attachments.length > 0) {
      msg.attachments.forEach(function (att) {
        if (att.type === "image") {
          attachHtml +=
            '<img class="user-attachment" src="'
            + att.data
            + '" alt="'
            + escapeHtml(att.name)
            + '">';
        } else {
          attachHtml +=
            '<div style="font-size:12px;opacity:.7;margin-top:4px;">📎 '
            + escapeHtml(att.name)
            + "</div>";
        }
      });
    }

    return (
      '<div class="user-bubble">'
      + escapeHtml(msg.content)
      + attachHtml
      + "</div>"
      + '<div class="message-actions">'
      + '<button class="msg-action-btn action-edit" title="Edit">'
      + '<span class="material-icons-round">edit</span></button>'
      + '<button class="msg-action-btn action-delete" title="Delete">'
      + '<span class="material-icons-round">delete</span></button>'
      + "</div>"
    );
  }

  function renderAIMessage(msg) {
    var modelBadge = msg.model
      ? '<span class="message-model-badge">'
        + escapeHtml(getModelShortName(msg.model))
        + "</span>"
      : "";

    var bodyHtml = "";
    if (msg.isGeneratedImage && msg.imageUrl) {
      bodyHtml =
        '<div class="generated-image-container"><img src="'
        + msg.imageUrl
        + '" alt="Generated image"></div>';
      if (msg.content) bodyHtml += "<p>" + escapeHtml(msg.content) + "</p>";
    } else {
      bodyHtml = renderMarkdown(msg.content || "");
    }

    return (
      '<div class="message-avatar ai-avatar"><span class="material-icons-round" style="font-size:18px">auto_awesome</span></div>'
      + '<div class="message-content">'
      + '<div class="message-header">'
      + '<span class="message-sender">NexusAI</span>'
      + modelBadge
      + '<span class="message-time">'
      + formatTime(msg.timestamp)
      + "</span>"
      + "</div>"
      + '<div class="message-body" id="body-'
      + msg.id
      + '">'
      + bodyHtml
      + "</div>"
      + '<div class="message-actions">'
      + '<button class="msg-action-btn action-copy" title="Copy">'
      + '<span class="material-icons-round">content_copy</span> Copy</button>'
      + '<button class="msg-action-btn action-tts" title="Read aloud">'
      + '<span class="material-icons-round">volume_up</span> Read</button>'
      + '<button class="msg-action-btn action-regenerate" title="Regenerate">'
      + '<span class="material-icons-round">refresh</span> Regenerate</button>'
      + '<button class="msg-action-btn action-delete" title="Delete">'
      + '<span class="material-icons-round">delete</span></button>'
      + "</div>"
      + "</div>"
    );
  }

  function getModelShortName(modelId) {
    var config = ChatApp.API.getModelConfig(modelId);
    return config ? config.name : modelId;
  }

  function attachMessageActions(row, msg) {
    // Copy
    var copyBtn = row.querySelector(".action-copy");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        navigator.clipboard.writeText(msg.content).then(function () {
          showToast("Copied to clipboard", "success");
        });
      });
    }

    // TTS
    var ttsBtn = row.querySelector(".action-tts");
    if (ttsBtn) {
      ttsBtn.addEventListener("click", function () {
        if (ChatApp.Multimodal.isSpeaking()) {
          ChatApp.Multimodal.stopSpeaking();
          ttsBtn.innerHTML =
            '<span class="material-icons-round">volume_up</span> Read';
        } else {
          ChatApp.Multimodal.speak(msg.content, function () {
            ttsBtn.innerHTML =
              '<span class="material-icons-round">volume_up</span> Read';
          });
          ttsBtn.innerHTML =
            '<span class="material-icons-round">stop</span> Stop';
        }
      });
    }

    // Delete
    var deleteBtn = row.querySelector(".action-delete");
    if (deleteBtn) {
      deleteBtn.addEventListener("click", function () {
        ChatApp.Chat.deleteMessage(msg.id);
        renderAllMessages();
      });
    }

    // Edit (user messages)
    var editBtn = row.querySelector(".action-edit");
    if (editBtn) {
      editBtn.addEventListener("click", function () {
        startEditMessage(msg);
      });
    }

    // Regenerate (AI messages)
    var regenBtn = row.querySelector(".action-regenerate");
    if (regenBtn) {
      regenBtn.addEventListener("click", function () {
        if (typeof ChatApp.onRegenerate === "function") {
          ChatApp.onRegenerate(msg.id);
        }
      });
    }

    // Post-process markdown (highlight code, etc.)
    var bodyEl = row.querySelector(".message-body");
    if (bodyEl && msg.role === "assistant") {
      postProcessMessage(bodyEl);
    }
  }

  /* ─── Edit Message ─── */

  function startEditMessage(msg) {
    var row = $("row-" + msg.id);
    if (!row) return;

    var bubble = row.querySelector(".user-bubble");
    if (!bubble) return;

    var originalText = msg.content;
    bubble.innerHTML =
      '<textarea class="edit-textarea">'
      + escapeHtml(originalText)
      + "</textarea>"
      + '<div class="edit-actions">'
      + '<button class="edit-save">Save & Resend</button>'
      + '<button class="edit-cancel">Cancel</button>'
      + "</div>";

    var textarea = bubble.querySelector(".edit-textarea");
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);

    bubble.querySelector(".edit-cancel").addEventListener("click", function () {
      renderAllMessages();
    });

    bubble.querySelector(".edit-save").addEventListener("click", function () {
      var newText = textarea.value.trim();
      if (!newText) return;
      // Delete all messages after this one, update content, and resend
      ChatApp.Chat.deleteMessagesAfterId(msg.id);
      ChatApp.Chat.updateMessage(msg.id, newText);
      renderAllMessages();
      if (typeof ChatApp.onEditResend === "function") {
        ChatApp.onEditResend();
      }
    });
  }

  /* ─── Streaming Message ─── */

  /**
   * Create a streaming placeholder message row
   * Returns an object with update() and finalize() methods
   */
  function createStreamingMessage(msgId, modelId) {
    var container = $("messages-container");
    var welcome = $("welcome-screen");
    if (welcome) welcome.style.display = "none";

    var row = document.createElement("div");
    row.className = "message-row";
    row.id = "row-" + msgId;

    var modelBadge = modelId
      ? '<span class="message-model-badge">'
        + escapeHtml(getModelShortName(modelId))
        + "</span>"
      : "";

    row.innerHTML =
      '<div class="message-avatar ai-avatar"><span class="material-icons-round" style="font-size:18px">auto_awesome</span></div>'
      + '<div class="message-content">'
      + '<div class="message-header">'
      + '<span class="message-sender">NexusAI</span>'
      + modelBadge
      + '<span class="message-time">'
      + formatTime(Date.now())
      + "</span>"
      + "</div>"
      + '<div class="message-body" id="body-'
      + msgId
      + '">'
      + '<div class="typing-indicator">'
      + '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>'
      + "</div>"
      + "</div>"
      + "</div>";

    container.appendChild(row);
    scrollToBottom();

    var accumulatedText = "";

    return {
      update: function (chunk) {
        accumulatedText += chunk;
        var bodyEl = $("body-" + msgId);
        if (bodyEl) {
          bodyEl.innerHTML = renderMarkdown(accumulatedText);
          postProcessMessage(bodyEl);
        }
        scrollToBottom();
      },
      finalize: function () {
        // Re-render with full action buttons
        var msg = ChatApp.Chat.getAll().find(function (m) {
          return m.id === msgId;
        });
        if (msg && row.parentElement) {
          row.innerHTML = renderAIMessage(msg);
          var bodyEl = row.querySelector(".message-body");
          if (bodyEl) postProcessMessage(bodyEl);
          attachMessageActions(row, msg);
        }
      },
      getText: function () {
        return accumulatedText;
      },
    };
  }

  /* ─── Attachments Preview ─── */

  var pendingAttachments = [];

  function addAttachment(att) {
    pendingAttachments.push(att);
    renderAttachments();
  }

  function clearAttachments() {
    pendingAttachments = [];
    renderAttachments();
  }

  function getPendingAttachments() {
    return pendingAttachments.slice();
  }

  function renderAttachments() {
    var bar = $("attachments-bar");
    if (!bar) return;
    bar.innerHTML = "";

    if (pendingAttachments.length === 0) return;

    pendingAttachments.forEach(function (att, idx) {
      var chip = document.createElement("div");
      chip.className = "attachment-chip";

      if (att.type === "image") {
        chip.innerHTML =
          '<img src="'
          + att.data
          + '" alt="preview">'
          + "<span>"
          + escapeHtml(att.name)
          + "</span>";
      } else {
        chip.innerHTML =
          '<span class="material-icons-round" style="font-size:18px;color:var(--accent)">description</span>'
          + "<span>"
          + escapeHtml(att.name)
          + "</span>";
      }

      var removeBtn = document.createElement("button");
      removeBtn.className = "remove-attachment";
      removeBtn.innerHTML = '<span class="material-icons-round">close</span>';
      removeBtn.addEventListener("click", function () {
        pendingAttachments.splice(idx, 1);
        renderAttachments();
      });
      chip.appendChild(removeBtn);
      bar.appendChild(chip);
    });
  }

  /* ─── Sidebar Chat List ─── */

  function renderChatList() {
    var list = $("chat-list");
    if (!list) return;

    list.innerHTML = "";
    var allConvs = ChatApp.Chat.getAllConversations();
    var activeId = ChatApp.Chat.getActiveId();

    allConvs.forEach(function (conv) {
      var item = document.createElement("div");
      item.className =
        "chat-list-item" + (conv.id === activeId ? " active" : "");
      item.id = "chat-item-" + conv.id;

      var createdDate = new Date(conv.createdAt).toLocaleDateString([], {
        month: "short",
        day: "numeric",
      });

      item.innerHTML =
        '<span class="chat-list-icon material-icons-round">chat_bubble_outline</span>'
        + '<div class="chat-list-info">'
        + '<div class="chat-list-title">'
        + escapeHtml(conv.title)
        + "</div>"
        + '<div class="chat-list-date">'
        + createdDate
        + "</div>"
        + "</div>"
        + '<div class="chat-list-actions">'
        + '<button class="chat-action-btn action-delete-chat" title="Delete chat">'
        + '<span class="material-icons-round" style="font-size:16px">close</span>'
        + "</button>"
        + "</div>";

      item.addEventListener("click", function (e) {
        if (!e.target.closest(".action-delete-chat")) {
          // Switch to this conversation
          ChatApp.Chat.switchConversation(conv.id);
          UI.renderChatList();
          UI.renderAllMessages();
          UI.closeSidebar();
        }
      });

      var deleteBtn = item.querySelector(".action-delete-chat");
      if (deleteBtn) {
        deleteBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          if (confirm('Delete chat "' + conv.title + '"?')) {
            ChatApp.Chat.deleteConversation(conv.id);
            UI.renderChatList();
            UI.renderAllMessages();
          }
        });
      }

      list.appendChild(item);
    });
  }

  function openSidebar() {
    var sidebar = $("sidebar");
    var overlay = $("sidebar-overlay");
    if (sidebar) {
      sidebar.classList.add("open");
      sidebar.classList.remove("collapsed");
    }
    if (overlay) overlay.classList.add("visible");
  }

  function closeSidebar() {
    var sidebar = $("sidebar");
    var overlay = $("sidebar-overlay");
    if (sidebar) {
      sidebar.classList.remove("open");
      sidebar.classList.add("collapsed");
    }
    if (overlay) overlay.classList.remove("visible");
  }

  function toggleSidebar() {
    var sidebar = $("sidebar");
    if (sidebar && sidebar.classList.contains("open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  }

  /* ─── Utilities ─── */

  function scrollToBottom() {
    var area = $("chat-area");
    if (area) {
      requestAnimationFrame(function () {
        area.scrollTop = area.scrollHeight;
      });
    }
  }

  function showToast(message, type) {
    var container = $("toast-container");
    if (!container) return;
    var toast = document.createElement("div");
    toast.className = "toast " + (type || "info");
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(function () {
      toast.style.opacity = "0";
      toast.style.transition = "opacity .3s ease";
      setTimeout(function () {
        toast.remove();
      }, 300);
    }, 3500);
  }

  function showStopButton(show) {
    var btn = $("stop-btn");
    if (btn) btn.style.display = show ? "" : "none";
  }

  /** Auto-resize textarea */
  function initTextareaAutoResize(textarea) {
    textarea.addEventListener("input", function () {
      this.style.height = "auto";
      this.style.height = Math.min(this.scrollHeight, 180) + "px";
    });
  }

  /** Toggle send button active state */
  function updateSendButton() {
    var input = $("user-input");
    var btn = $("send-btn");
    if (input && btn) {
      var hasContent =
        input.value.trim().length > 0 || pendingAttachments.length > 0;
      btn.classList.toggle("active", hasContent);
      btn.disabled = !hasContent;
    }
  }

  return {
    initMarked: initMarked,
    renderModelSelector: renderModelSelector,
    getSelectedModel: getSelectedModel,
    openSettings: openSettings,
    closeSettings: closeSettings,
    saveSettings: saveSettings,
    renderAllMessages: renderAllMessages,
    renderChatList: renderChatList,
    openSidebar: openSidebar,
    closeSidebar: closeSidebar,
    toggleSidebar: toggleSidebar,
    createStreamingMessage: createStreamingMessage,
    addAttachment: addAttachment,
    clearAttachments: clearAttachments,
    getPendingAttachments: getPendingAttachments,
    scrollToBottom: scrollToBottom,
    showToast: showToast,
    showStopButton: showStopButton,
    initTextareaAutoResize: initTextareaAutoResize,
    updateSendButton: updateSendButton,
    escapeHtml: escapeHtml,
  };
})();
