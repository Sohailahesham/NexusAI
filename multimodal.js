/* ═══════════════════════════════════════════
   multimodal.js — Vision, Files, TTS, STT
   ═══════════════════════════════════════════ */

var ChatApp = window.ChatApp || {};

ChatApp.Multimodal = (function () {

    /* ─── Image Upload ─── */

    /**
     * Read an image file as base64 data URL
     * @param {File} file
     * @returns {Promise<{name: string, data: string, type: string}>}
     */
    function readImageFile(file) {
        return new Promise(function (resolve, reject) {
            if (!file.type.startsWith('image/')) {
                reject(new Error('Not an image file'));
                return;
            }
            if (file.size > 20 * 1024 * 1024) {
                reject(new Error('Image too large (max 20MB)'));
                return;
            }
            var reader = new FileReader();
            reader.onload = function () {
                resolve({ name: file.name, data: reader.result, type: 'image' });
            };
            reader.onerror = function () { reject(new Error('Failed to read image')); };
            reader.readAsDataURL(file);
        });
    }

    /* ─── File Upload ─── */

    /**
     * Read a text-based file
     * @param {File} file
     * @returns {Promise<{name: string, content: string, type: string}>}
     */
    function readTextFile(file) {
        return new Promise(function (resolve, reject) {
            if (file.size > 10 * 1024 * 1024) {
                reject(new Error('File too large (max 10MB)'));
                return;
            }
            var reader = new FileReader();
            reader.onload = function () {
                resolve({ name: file.name, content: reader.result, type: 'file' });
            };
            reader.onerror = function () { reject(new Error('Failed to read file')); };
            reader.readAsText(file);
        });
    }

    /**
     * Read a PDF file and extract text (uses pdf.js from CDN)
     * @param {File} file
     * @returns {Promise<{name: string, content: string, type: string}>}
     */
    async function readPdfFile(file) {
        if (file.size > 20 * 1024 * 1024) {
            throw new Error('PDF too large (max 20MB)');
        }

        // Dynamically load pdf.js if not already loaded
        if (!window.pdfjsLib) {
            await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.min.mjs', true);
            if (window.pdfjsLib) {
                window.pdfjsLib.GlobalWorkerOptions.workerSrc =
                    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs';
            }
        }

        if (!window.pdfjsLib) {
            // Fallback: just read as text (may be garbled)
            return readTextFile(file);
        }

        var arrayBuffer = await file.arrayBuffer();
        var pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        var textParts = [];

        for (var i = 1; i <= pdf.numPages; i++) {
            var page = await pdf.getPage(i);
            var content = await page.getTextContent();
            var pageText = content.items.map(function (item) { return item.str; }).join(' ');
            textParts.push(pageText);
        }

        return { name: file.name, content: textParts.join('\n\n'), type: 'file' };
    }

    /** Helper: dynamically load a script */
    function loadScript(src, isModule) {
        return new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.src = src;
            if (isModule) script.type = 'module';
            script.onload = resolve;
            script.onerror = function () { resolve(); }; // Don't reject, just continue
            document.head.appendChild(script);
        });
    }

    /**
     * Read any supported file
     * @param {File} file
     * @returns {Promise<Object>}
     */
    async function readFile(file) {
        var ext = file.name.split('.').pop().toLowerCase();
        if (ext === 'pdf') {
            return readPdfFile(file);
        }
        var textExts = ['txt', 'md', 'csv', 'json', 'js', 'py', 'html', 'css', 'xml', 'yaml', 'yml', 'log'];
        if (textExts.indexOf(ext) !== -1) {
            return readTextFile(file);
        }
        return readTextFile(file); // try text as fallback
    }

    /* ─── Text-to-Speech (TTS) ─── */

    var currentUtterance = null;

    /** Check if TTS is supported */
    function isTtsSupported() {
        return 'speechSynthesis' in window;
    }

    /** Speak text aloud */
    function speak(text, onEnd) {
        if (!isTtsSupported()) return;
        stopSpeaking();

        // Strip markdown formatting for cleaner speech
        var cleanText = text
            .replace(/```[\s\S]*?```/g, ' code block ')
            .replace(/`([^`]+)`/g, '$1')
            .replace(/\*\*([^*]+)\*\*/g, '$1')
            .replace(/\*([^*]+)\*/g, '$1')
            .replace(/#{1,6}\s/g, '')
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/[>\-|]/g, ' ')
            .trim();

        currentUtterance = new SpeechSynthesisUtterance(cleanText);
        currentUtterance.rate = 1;
        currentUtterance.pitch = 1;

        // Try to use a nice voice
        var voices = speechSynthesis.getVoices();
        var preferred = voices.find(function (v) {
            return v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha');
        });
        if (preferred) currentUtterance.voice = preferred;

        currentUtterance.onend = function () {
            currentUtterance = null;
            onEnd && onEnd();
        };
        currentUtterance.onerror = function () {
            currentUtterance = null;
            onEnd && onEnd();
        };

        speechSynthesis.speak(currentUtterance);
    }

    /** Stop speaking */
    function stopSpeaking() {
        if (speechSynthesis.speaking) {
            speechSynthesis.cancel();
        }
        currentUtterance = null;
    }

    /** Check if currently speaking */
    function isSpeaking() {
        return speechSynthesis.speaking;
    }

    /* ─── Speech-to-Text (STT) ─── */

    var recognition = null;
    var isRecording = false;

    /** Check if STT is supported */
    function isSttSupported() {
        return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
    }

    /**
     * Start voice recognition
     * @param {function} onResult - called with transcribed text
     * @param {function} onEnd - called when recognition ends
     */
    function startRecording(onResult, onEnd) {
        if (!isSttSupported()) return;
        if (isRecording) { stopRecording(); return; }

        var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.interimResults = true;
        recognition.continuous = false;
        recognition.maxAlternatives = 1;

        recognition.onresult = function (event) {
            var transcript = '';
            for (var i = 0; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            onResult && onResult(transcript, event.results[event.results.length - 1].isFinal);
        };

        recognition.onend = function () {
            isRecording = false;
            onEnd && onEnd();
        };

        recognition.onerror = function (event) {
            console.warn('STT error:', event.error);
            isRecording = false;
            onEnd && onEnd();
        };

        recognition.start();
        isRecording = true;
    }

    /** Stop voice recognition */
    function stopRecording() {
        if (recognition) {
            recognition.stop();
            recognition = null;
        }
        isRecording = false;
    }

    /** Check if currently recording */
    function getIsRecording() {
        return isRecording;
    }

    /* ─── Image Generation Detection ─── */

    /** Check if a message is an image generation command */
    function isImageCommand(text) {
        return /^\/image\s+/i.test(text.trim());
    }

    /** Extract the prompt from an image command */
    function extractImagePrompt(text) {
        return text.trim().replace(/^\/image\s+/i, '');
    }

    return {
        readImageFile: readImageFile,
        readFile: readFile,
        isTtsSupported: isTtsSupported,
        speak: speak,
        stopSpeaking: stopSpeaking,
        isSpeaking: isSpeaking,
        isSttSupported: isSttSupported,
        startRecording: startRecording,
        stopRecording: stopRecording,
        getIsRecording: getIsRecording,
        isImageCommand: isImageCommand,
        extractImagePrompt: extractImagePrompt
    };
})();
