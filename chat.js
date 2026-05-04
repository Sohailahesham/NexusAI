/* ═══════════════════════════════════════════
   chat.js — Multi-Conversation State Management
   ═══════════════════════════════════════════ */

var ChatApp = window.ChatApp || {};

ChatApp.Chat = (function () {
    const CONVERSATIONS_KEY = 'nexusai_conversations';
    const ACTIVE_KEY = 'nexusai_active_chat';
    const LEGACY_KEY = 'nexusai_messages';

    let conversations = [];  // Array of conversation objects
    let activeId = null;     // Currently active conversation ID

    /* ─── Helpers ─── */

    function generateId(prefix) {
        return (prefix || 'id') + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);
    }

    /** Generate a chat title from the first user message */
    function generateTitle(text) {
        if (!text) return 'New Chat';
        // Take first 40 chars, trim at word boundary
        var title = text.substring(0, 50);
        if (title.length < text.length) {
            var lastSpace = title.lastIndexOf(' ');
            if (lastSpace > 20) title = title.substring(0, lastSpace);
            title += '…';
        }
        return title;
    }

    /* ─── Persistence ─── */

    function saveAll() {
        try {
            localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
            if (activeId) localStorage.setItem(ACTIVE_KEY, activeId);
        } catch (e) {
            console.warn('Failed to save conversations:', e);
        }
    }

    function loadAll() {
        try {
            var saved = localStorage.getItem(CONVERSATIONS_KEY);
            conversations = saved ? JSON.parse(saved) : [];
            activeId = localStorage.getItem(ACTIVE_KEY) || null;
        } catch (e) {
            conversations = [];
            activeId = null;
        }
    }

    /* ─── Migration from old single-conversation format ─── */

    function migrateLegacy() {
        try {
            var oldMessages = localStorage.getItem(LEGACY_KEY);
            if (oldMessages) {
                var msgs = JSON.parse(oldMessages);
                if (Array.isArray(msgs) && msgs.length > 0) {
                    var firstUserMsg = msgs.find(function (m) { return m.role === 'user'; });
                    var conv = {
                        id: generateId('conv'),
                        title: firstUserMsg ? generateTitle(firstUserMsg.content) : 'Imported Chat',
                        messages: msgs,
                        createdAt: msgs[0].timestamp || Date.now(),
                        updatedAt: Date.now()
                    };
                    conversations.push(conv);
                    activeId = conv.id;
                    saveAll();
                }
                localStorage.removeItem(LEGACY_KEY);
            }
        } catch (e) {
            // Skip migration silently
        }
    }

    /* ─── Conversation Management ─── */

    /** Create a new conversation and switch to it */
    function createConversation(title) {
        var conv = {
            id: generateId('conv'),
            title: title || 'New Chat',
            messages: [],
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        conversations.unshift(conv);  // newest first
        activeId = conv.id;
        saveAll();
        return conv;
    }

    /** Switch to a different conversation */
    function switchConversation(id) {
        var conv = conversations.find(function (c) { return c.id === id; });
        if (conv) {
            activeId = id;
            localStorage.setItem(ACTIVE_KEY, activeId);
            return conv;
        }
        return null;
    }

    /** Delete a conversation */
    function deleteConversation(id) {
        var idx = conversations.findIndex(function (c) { return c.id === id; });
        if (idx === -1) return;
        conversations.splice(idx, 1);

        // If we deleted the active conversation, switch to the first available or create new
        if (activeId === id) {
            if (conversations.length > 0) {
                activeId = conversations[0].id;
            } else {
                var newConv = createConversation();
                activeId = newConv.id;
                return; // createConversation already saves
            }
        }
        saveAll();
    }

    /** Rename a conversation */
    function renameConversation(id, newTitle) {
        var conv = conversations.find(function (c) { return c.id === id; });
        if (conv) {
            conv.title = newTitle;
            saveAll();
        }
    }

    /** Get all conversations (metadata only for sidebar) */
    function getAllConversations() {
        return conversations;
    }

    /** Get the active conversation object */
    function getActiveConversation() {
        return conversations.find(function (c) { return c.id === activeId; }) || null;
    }

    /** Get the active conversation ID */
    function getActiveId() {
        return activeId;
    }

    /* ─── Message Operations (on active conversation) ─── */

    function _getActiveMessages() {
        var conv = getActiveConversation();
        return conv ? conv.messages : [];
    }

    /** Add a new message to the active conversation and return it */
    function addMessage(role, content, extra) {
        var conv = getActiveConversation();
        if (!conv) return null;

        var msg = {
            id: generateId('msg'),
            role: role,            // 'user' | 'assistant' | 'system'
            content: content,
            timestamp: Date.now(),
            model: (extra && extra.model) || null,
            attachments: (extra && extra.attachments) || [],
            isGeneratedImage: (extra && extra.isGeneratedImage) || false,
            imageUrl: (extra && extra.imageUrl) || null
        };
        conv.messages.push(msg);
        conv.updatedAt = Date.now();

        // Auto-generate title from first user message
        if (role === 'user' && conv.title === 'New Chat') {
            conv.title = generateTitle(content);
        }

        saveAll();
        return msg;
    }

    /** Update a message's content by ID */
    function updateMessage(id, newContent) {
        var conv = getActiveConversation();
        if (!conv) return null;
        var msg = conv.messages.find(function (m) { return m.id === id; });
        if (msg) {
            msg.content = newContent;
            conv.updatedAt = Date.now();
            saveAll();
        }
        return msg;
    }

    /** Update a message's fields by ID */
    function updateMessageFields(id, fields) {
        var conv = getActiveConversation();
        if (!conv) return null;
        var msg = conv.messages.find(function (m) { return m.id === id; });
        if (msg) {
            Object.assign(msg, fields);
            conv.updatedAt = Date.now();
            saveAll();
        }
        return msg;
    }

    /** Delete a message by ID */
    function deleteMessage(id) {
        var conv = getActiveConversation();
        if (!conv) return;
        var idx = conv.messages.findIndex(function (m) { return m.id === id; });
        if (idx !== -1) {
            conv.messages.splice(idx, 1);
            conv.updatedAt = Date.now();
            saveAll();
        }
    }

    /** Delete all messages after a given ID (exclusive) */
    function deleteMessagesAfterId(id) {
        var conv = getActiveConversation();
        if (!conv) return;
        var idx = conv.messages.findIndex(function (m) { return m.id === id; });
        if (idx !== -1 && idx < conv.messages.length - 1) {
            conv.messages.splice(idx + 1);
            conv.updatedAt = Date.now();
            saveAll();
        }
    }

    /** Get the last message by role in the active conversation */
    function getLastByRole(role) {
        var msgs = _getActiveMessages();
        for (var i = msgs.length - 1; i >= 0; i--) {
            if (msgs[i].role === role) return msgs[i];
        }
        return null;
    }

    /** Build the API messages array (role + content with multimodal support) */
    function toApiMessages() {
        var msgs = _getActiveMessages();
        return msgs.map(function (m) {
            // Skip generated-image-only messages
            if (m.isGeneratedImage) return null;

            // If there are image attachments, use multimodal format
            var imageAttachments = (m.attachments || []).filter(function (a) { return a.type === 'image'; });
            if (imageAttachments.length > 0) {
                var contentParts = [{ type: 'text', text: m.content }];
                imageAttachments.forEach(function (att) {
                    contentParts.push({ type: 'image_url', image_url: { url: att.data } });
                });
                return { role: m.role, content: contentParts };
            }

            // If there are file attachments, prepend file content to the text
            var fileAttachments = (m.attachments || []).filter(function (a) { return a.type === 'file'; });
            var textContent = m.content;
            if (fileAttachments.length > 0) {
                var fileContext = fileAttachments.map(function (f) {
                    return '--- File: ' + f.name + ' ---\n' + f.content + '\n--- End of file ---';
                }).join('\n\n');
                textContent = fileContext + '\n\n' + textContent;
            }

            return { role: m.role, content: textContent };
        }).filter(Boolean);
    }

    /** Clear all messages in the active conversation */
    function clear() {
        var conv = getActiveConversation();
        if (conv) {
            conv.messages = [];
            conv.updatedAt = Date.now();
            saveAll();
        }
    }

    /** Get all messages in the active conversation */
    function getAll() {
        return _getActiveMessages();
    }

    /** Compatibility: load (re-reads from localStorage) */
    function load() {
        loadAll();
        return _getActiveMessages();
    }

    /** Compatibility: save */
    function save() {
        saveAll();
    }

    /* ─── Initialize ─── */
    loadAll();
    migrateLegacy();

    // Ensure at least one conversation exists
    if (conversations.length === 0) {
        createConversation();
    } else if (!activeId || !conversations.find(function (c) { return c.id === activeId; })) {
        activeId = conversations[0].id;
        localStorage.setItem(ACTIVE_KEY, activeId);
    }

    return {
        // Conversation management
        createConversation: createConversation,
        switchConversation: switchConversation,
        deleteConversation: deleteConversation,
        renameConversation: renameConversation,
        getAllConversations: getAllConversations,
        getActiveConversation: getActiveConversation,
        getActiveId: getActiveId,
        generateTitle: generateTitle,

        // Message operations (active conversation)
        addMessage: addMessage,
        updateMessage: updateMessage,
        updateMessageFields: updateMessageFields,
        deleteMessage: deleteMessage,
        deleteMessagesAfterId: deleteMessagesAfterId,
        getLastByRole: getLastByRole,
        toApiMessages: toApiMessages,
        clear: clear,
        getAll: getAll,
        load: load,
        save: save
    };
})();
