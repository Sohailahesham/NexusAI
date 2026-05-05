/* ═══════════════════════════════════════════
   api.js — Multi-Provider API Routing
   ═══════════════════════════════════════════ */

var ChatApp = window.ChatApp || {};

ChatApp.API = (function () {
  /* ─── Provider Configuration ─── */
  var PROVIDERS = {
    groq: {
      id: "groq",
      name: "Groq",
      baseUrl: "https://api.groq.com/openai/v1",
      authHeader: "Authorization",
      authPrefix: "Bearer ",
      models: [
        { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B", vision: false },
        {
          id: "llama-3.1-8b-instant",
          name: "Llama 3.1 8B Fast",
          vision: false,
        },
        {
          id: "meta-llama/llama-4-scout-17b-16e-instruct",
          name: "Llama 4 Scout (Vision)",
          vision: true,
        },
        { id: "mixtral-8x7b-32768", name: "Mixtral 8x7B", vision: false },
      ],
    },
    openai: {
      id: "openai",
      name: "OpenAI",
      baseUrl: "https://api.openai.com/v1",
      authHeader: "Authorization",
      authPrefix: "Bearer ",
      models: [
        { id: "gpt-4o", name: "GPT-4o", vision: true },
        { id: "gpt-4o-mini", name: "GPT-4o Mini", vision: true },
        { id: "gpt-4.1-nano", name: "GPT-4.1 Nano", vision: true },
      ],
    },
    gemini: {
      id: "gemini",
      name: "Google Gemini",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      authHeader: "Authorization",
      authPrefix: "Bearer ",
      models: [
        { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", vision: true },
        { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", vision: true },
        { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", vision: true },
      ],
    },
    anthropic: {
      id: "anthropic",
      name: "Anthropic",
      baseUrl: "https://api.anthropic.com/v1",
      authHeader: "x-api-key",
      authPrefix: "",
      corsWarning: true,
      models: [
        {
          id: "claude-sonnet-4-20250514",
          name: "Claude Sonnet 4",
          vision: true,
        },
        {
          id: "claude-3-5-haiku-20241022",
          name: "Claude 3.5 Haiku",
          vision: true,
        },
      ],
    },
    deepseek: {
      id: "deepseek",
      name: "DeepSeek",
      baseUrl: "https://api.deepseek.com",
      authHeader: "Authorization",
      authPrefix: "Bearer ",
      models: [
        { id: "deepseek-chat", name: "DeepSeek V3", vision: false },
        { id: "deepseek-reasoner", name: "DeepSeek R1", vision: false },
      ],
    },
  };

  var IMAGE_GEN_PROVIDER = {
    id: "bfl",
    name: "Black Forest Labs (FLUX)",
    baseUrl: "https://api.bfl.ai/v1",
  };

  /** Get API key from Config module */
  function getApiKey(providerId) {
    // Use Config module if available, fallback to localStorage
    if (typeof ChatApp !== "undefined" && ChatApp.Config) {
      var key = ChatApp.Config.getApiKey(providerId);
      if (key) return key;
    }

    // Fallback to direct localStorage
    return localStorage.getItem("nexusai_key_" + providerId) || "";
  }

  /** Set API key via Config module */
  function setApiKey(providerId, key) {
    // Use Config module if available
    if (typeof ChatApp !== "undefined" && ChatApp.Config) {
      ChatApp.Config.setApiKey(providerId, key);
      return;
    }

    // Fallback to direct localStorage
    if (key) {
      localStorage.setItem("nexusai_key_" + providerId, key);
    } else {
      localStorage.removeItem("nexusai_key_" + providerId);
    }
  }

  /** Find provider config for a given model ID */
  function getProviderForModel(modelId) {
    for (var key in PROVIDERS) {
      var prov = PROVIDERS[key];
      for (var i = 0; i < prov.models.length; i++) {
        if (prov.models[i].id === modelId) {
          return prov;
        }
      }
    }
    return null;
  }

  /** Find model config for a given model ID */
  function getModelConfig(modelId) {
    for (var key in PROVIDERS) {
      var prov = PROVIDERS[key];
      for (var i = 0; i < prov.models.length; i++) {
        if (prov.models[i].id === modelId) {
          return prov.models[i];
        }
      }
    }
    return null;
  }

  /** Active abort controller for streaming */
  var currentAbort = null;

  /** Abort current streaming request */
  function abortStream() {
    if (currentAbort) {
      currentAbort.abort();
      currentAbort = null;
    }
  }

  /**
   * Stream a chat completion
   * @param {Array} apiMessages  - OpenAI-format messages array
   * @param {string} modelId     - model identifier
   * @param {function} onChunk   - called with each text chunk
   * @param {function} onDone    - called when stream finishes
   * @param {function} onError   - called on error
   */
  async function streamChatCompletion(
    apiMessages,
    modelId,
    onChunk,
    onDone,
    onError,
  ) {
    var provider = getProviderForModel(modelId);
    if (!provider) {
      onError("Unknown model: " + modelId);
      return;
    }

    var apiKey = getApiKey(provider.id);
    if (!apiKey) {
      onError(
        "No API key configured for "
          + provider.name
          + ". Please go to Settings to add one.",
      );
      return;
    }

    if (provider.corsWarning) {
      onError(
        provider.name
          + " API does not support browser CORS. Use a CORS proxy or choose another provider.",
      );
      return;
    }

    currentAbort = new AbortController();

    var headers = { "Content-Type": "application/json" };
    headers[provider.authHeader] = provider.authPrefix + apiKey;

    var body = {
      model: modelId,
      messages: apiMessages,
      stream: true,
    };

    try {
      var res = await fetch(provider.baseUrl + "/chat/completions", {
        method: "POST",
        headers: headers,
        body: JSON.stringify(body),
        signal: currentAbort.signal,
      });

      if (!res.ok) {
        var errData;
        try {
          errData = await res.json();
        } catch (_) {
          errData = {};
        }
        var errMsg =
          (errData.error && errData.error.message) || "API Error " + res.status;
        onError(errMsg);
        return;
      }

      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      var buffer = "";

      while (true) {
        var result = await reader.read();
        if (result.done) break;

        buffer += decoder.decode(result.value, { stream: true });
        var lines = buffer.split("\n");
        buffer = lines.pop(); // keep incomplete line

        for (var i = 0; i < lines.length; i++) {
          var line = lines[i].trim();
          if (!line || !line.startsWith("data:")) continue;
          var data = line.slice(5).trim();
          if (data === "[DONE]") {
            onDone();
            currentAbort = null;
            return;
          }
          try {
            var parsed = JSON.parse(data);
            var delta =
              parsed.choices && parsed.choices[0] && parsed.choices[0].delta;
            if (delta && delta.content) {
              onChunk(delta.content);
            }
          } catch (e) {
            // skip malformed
          }
        }
      }
      onDone();
    } catch (err) {
      if (err.name === "AbortError") {
        onDone();
      } else {
        onError(err.message || "Network error");
      }
    }
    currentAbort = null;
  }

  /**
   * Generate an image using Black Forest Labs FLUX
   * @param {string} prompt
   * @param {function} onStatus - called with status updates
   * @returns {Promise<string>} image URL
   */
  async function generateImage(prompt, onStatus) {
    var apiKey = getApiKey("bfl");
    if (!apiKey)
      throw new Error("No BFL API key configured. Go to Settings to add one.");

    onStatus && onStatus("Submitting image generation request...");

    // 1. Submit
    var submitRes = await fetch(IMAGE_GEN_PROVIDER.baseUrl + "/flux-pro-1.1", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-key": apiKey },
      body: JSON.stringify({ prompt: prompt, width: 1024, height: 768 }),
    });

    if (!submitRes.ok) {
      var err;
      try {
        err = await submitRes.json();
      } catch (_) {
        err = {};
      }
      throw new Error(
        err.detail || "Image generation failed: " + submitRes.status,
      );
    }

    var submitData = await submitRes.json();
    var pollUrl =
      submitData.polling_url
      || IMAGE_GEN_PROVIDER.baseUrl + "/get_result?id=" + submitData.id;

    // 2. Poll
    onStatus && onStatus("Generating image...");
    var maxAttempts = 60;
    for (var attempt = 0; attempt < maxAttempts; attempt++) {
      await new Promise(function (r) {
        setTimeout(r, 2000);
      });

      var pollRes = await fetch(pollUrl, { headers: { "x-key": apiKey } });
      if (!pollRes.ok) continue;
      var pollData = await pollRes.json();

      if (
        pollData.status === "Ready"
        && pollData.result
        && pollData.result.sample
      ) {
        return pollData.result.sample;
      }
      if (pollData.status === "Failed" || pollData.status === "Error") {
        throw new Error("Image generation failed");
      }
      onStatus && onStatus("Generating image... (" + (attempt + 1) + "s)");
    }
    throw new Error("Image generation timed out");
  }

  return {
    PROVIDERS: PROVIDERS,
    IMAGE_GEN_PROVIDER: IMAGE_GEN_PROVIDER,
    getApiKey: getApiKey,
    setApiKey: setApiKey,
    getProviderForModel: getProviderForModel,
    getModelConfig: getModelConfig,
    streamChatCompletion: streamChatCompletion,
    generateImage: generateImage,
    abortStream: abortStream,
  };
})();
