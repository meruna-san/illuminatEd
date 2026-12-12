
// ==========================================
// ILLUMINATED — AI STUDIO INTERFACE
// ==========================================

(function () {
    "use strict";

    const tools = {
        assistant: {
            title: "Study Assistant",
            subtitle: "A study partner for the things you're figuring out.",
            description: "Ask questions, explore concepts, and work through difficult topics.",
            placeholder: "What are you studying today?",
            button: "Ask AI",
            format: "text"
        },
        flashcards: {
            title: "Smart Flashcards",
            subtitle: "Turn your material into active-recall cards.",
            description: "Paste your study material and generate focused question-and-answer cards.",
            placeholder: "Paste your notes, textbook material, or topic here...",
            button: "Generate Flashcards",
            format: "json"
        },
        notes: {
            title: "Smart Notes",
            subtitle: "Make your study material easier to review.",
            description: "Transform your material into structured notes, key points, and review questions.",
            placeholder: "Paste the material you want organized...",
            button: "Generate Notes",
            format: "json"
        },
        quiz: {
            title: "AI Quiz",
            subtitle: "Test what you actually understand.",
            description: "Generate a quiz from your material and check your understanding.",
            placeholder: "Paste the material you want to be tested on...",
            button: "Generate Quiz",
            format: "json"
        }
    };

    let activeTool = null;
let lastResult = null;
let isGenerating = false;

// PHILENOVA CHAT STATE
let activeConversationId = null;
let activeConversationTitle = "New conversation";
let conversations = [];
let isChatSending = false;
let isChatLoading = false;
let historyOpen = false;
let menuOpen = false;

    const root = () => document.getElementById("ai-studio-page");

    function foldSidebarForNova() {
    const sidebar = document.querySelector(".app-sidebar");

    if (!sidebar) return;

    const isExpanded = sidebar.getBoundingClientRect().width > 150;

    if (isExpanded && typeof window.toggleSidebar === "function") {
        window.toggleSidebar();
    }
}

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function foldSidebarForPhilenova() {
    const sidebar = document.querySelector(".app-sidebar");
    const toggle = document.getElementById("sidebar-toggle-btn");
    const label = toggle?.querySelector(".toggle-text");

    if (!sidebar || !toggle) return;

    const labelStyle = label ? getComputedStyle(label) : null;

    const labelVisible = label &&
        labelStyle.display !== "none" &&
        labelStyle.visibility !== "hidden" &&
        label.getBoundingClientRect().width > 0;

    const sidebarExpanded =
        labelVisible ||
        sidebar.getBoundingClientRect().width > 150;

    if (sidebarExpanded) {
        toggle.click();
    }
}

   function showHome() {
    activeTool = null;

    root()?.classList.remove("nova-mode");

    render();
}

function openTool(toolName) {
    if (!tools[toolName]) return;

    activeTool = toolName;
    lastResult = null;

    if (toolName === "assistant") {
        foldSidebarForPhilenova();
    }

    render();
}

    function renderHome() {
        const container = root();
        if (!container) return;

        container.innerHTML = `
            <div class="ai-studio-shell">
                <div class="ai-studio-heading">
                    <h1>AI Study Studio<span>.</span></h1>
                    <p>Your study space, enhanced with AI.</p>
                </div>

                <div class="ai-tools-grid">
                    <button class="ai-tool-card" data-tool="assistant">
                        <span class="ai-tool-icon">✦</span>
                        <span class="ai-tool-label">01 / LEARN</span>
                        <h2>Study Assistant</h2>
                        <p>Understand difficult concepts, ask questions, and learn step by step.</p>
                        <span class="ai-card-action">Open assistant ↗</span>
                    </button>

                    <button class="ai-tool-card" data-tool="flashcards">
                        <span class="ai-tool-icon">▤</span>
                        <span class="ai-tool-label">02 / REMEMBER</span>
                        <h2>Smart Flashcards</h2>
                        <p>Turn your study material into active-recall flashcards.</p>
                        <span class="ai-card-action">Create flashcards ↗</span>
                    </button>

                    <button class="ai-tool-card" data-tool="notes">
                        <span class="ai-tool-icon">⌁</span>
                        <span class="ai-tool-label">03 / ORGANIZE</span>
                        <h2>Smart Notes</h2>
                        <p>Organize information into clear, structured study notes.</p>
                        <span class="ai-card-action">Create notes ↗</span>
                    </button>

                    <button class="ai-tool-card" data-tool="quiz">
                        <span class="ai-tool-icon">◎</span>
                        <span class="ai-tool-label">04 / PRACTICE</span>
                        <h2>AI Quiz</h2>
                        <p>Generate questions that test your understanding.</p>
                        <span class="ai-card-action">Take a quiz ↗</span>
                    </button>
                </div>

                <div class="ai-studio-footnote">
                    <span>ILLUMINATED AI</span>
                </div>
            </div>
        `;

        container.querySelectorAll("[data-tool]").forEach(button => {
            button.addEventListener("click", () => {
                openTool(button.dataset.tool);
            });
        });
    }

    


function renderWorkspace() {
    const container = root();
    const config = tools[activeTool];

    if (!container || !config) return;

    if (activeTool === "assistant") {
        container.classList.add("nova-mode");

        container.innerHTML = `
            <div class="nova-fullscreen">

                <header class="nova-header">

                    <div class="nova-identity">
                        <div class="nova-symbol">✦</div>

                        <div>
                            <h2>Philenova</h2>
                            <span id="nova-chat-title">Your study companion</span>
                        </div>
                    </div>

                    <div class="nova-header-actions">

                        <button
                            class="nova-new-chat"
                            id="nova-new-chat"
                            title="Start a new chat">
                            + New chat
                        </button>

                        <button
                            class="nova-icon-button"
                            id="nova-history"
                            title="Chat history">
                            <img src="assets/icons/history.svg" alt="History">
                        </button>

                        <button
                            class="nova-icon-button"
                            id="nova-menu"
                            title="More options"
                            aria-label="More options">
                            <img src="assets/icons/more.svg" alt="">
                        </button>

                    </div>

                </header>

                <div class="nova-menu-panel" id="nova-menu-panel" hidden>
                    <button id="nova-menu-rename">Rename conversation</button>
                    <button id="nova-menu-delete">Delete conversation</button>
                </div>

                <aside class="nova-history-panel" id="nova-history-panel" hidden>

                    <div class="nova-history-heading">
                        <div>
                            <span class="nova-history-eyebrow">YOUR SPACE</span>
                            <h3>Chat history</h3>
                        </div>

                        <button
                            id="nova-history-close"
                            class="nova-history-close"
                            aria-label="Close history">
                            ×
                        </button>
                    </div>

                    <div id="nova-history-list" class="nova-history-list">
                        <p class="nova-history-empty">Loading conversations...</p>
                    </div>

                </aside>

                <main class="nova-messages" id="ai-chat-messages">

                </main>

                <footer class="nova-composer-area">

                    <div class="nova-composer">

                        <textarea
                            id="ai-chat-input"
                            placeholder="Message PhileNova..."
                            rows="1"
                            maxlength="5000"
                        ></textarea>

                        <button
                            id="ai-chat-send"
                            title="Send message"
                            aria-label="Send message">

                            <img src="assets/icons/send.svg" alt="">

                        </button>

                    </div>

                    <p class="nova-disclaimer">
                        Philenova can make mistakes. Check important information.
                    </p>

                    <button class="ai-back-button" id="ai-back-home">
                        ← Back to AI Studio
                    </button>

                </footer>

            </div>
        `;

        const input = container.querySelector("#ai-chat-input");

        container.querySelector("#ai-back-home")
            .addEventListener("click", showHome);

        container.querySelector("#nova-new-chat")
            .addEventListener("click", startNewChat);

        container.querySelector("#nova-history")
            .addEventListener("click", toggleHistory);

        container.querySelector("#nova-history-close")
            .addEventListener("click", closeHistory);

        container.querySelector("#nova-menu")
            .addEventListener("click", toggleMenu);

        container.querySelector("#nova-menu-rename")
            .addEventListener("click", () => {
                closeMenu();
                renameActiveConversation();
            });

        container.querySelector("#nova-menu-delete")
            .addEventListener("click", () => {
                closeMenu();
                deleteActiveConversation();
            });

        container.querySelector("#ai-chat-send")
            .addEventListener("click", sendChatMessage);

        input.addEventListener("keydown", event => {
            if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.isComposing
            ) {
                event.preventDefault();
                sendChatMessage();
            }
        });

        input.addEventListener("input", () => {
            input.style.height = "auto";
            input.style.height = Math.min(input.scrollHeight, 150) + "px";
        });

        if (activeConversationId) {
            loadConversation(activeConversationId);
        } else {
            showChatWelcome();
        }

        return;
    }

    // OTHER AI TOOLS — ORIGINAL WORKSPACE
    container.classList.remove("nova-mode");

    container.innerHTML = `
        <div class="ai-studio-shell">

            <div class="ai-workspace-heading">
                <span class="ai-eyebrow">
                    AI STUDIO / ${activeTool.toUpperCase()}
                </span>

                <h1>${escapeHTML(config.title)}<span>.</span></h1>
                <p>${escapeHTML(config.subtitle)}</p>
            </div>

            
<div class="ai-workspace-card">
    <label for="ai-material-input">
        YOUR MATERIAL / QUESTION
    </label>

    <textarea
        id="ai-material-input"
        placeholder="${escapeHTML(config.placeholder)}"
        maxlength="5000"
    ></textarea>


<div class="ai-pdf-upload" id="ai-pdf-upload">

    <input
        type="file"
        id="ai-pdf-input"
        accept=".pdf,application/pdf"
        multiple
        hidden
    >

    <label class="ai-folder-picker" for="ai-pdf-input">

        <span class="ai-folder-stage" aria-hidden="true">

            
<svg class="ai-folder-back-art"
     viewBox="0 0 190 145"
     xmlns="http://www.w3.org/2000/svg"
     aria-hidden="true">

    <defs>
        <linearGradient id="folderBackGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFD966"/>
            <stop offset="50%" stop-color="#D99A19"/>
            <stop offset="100%" stop-color="#8F5D0D"/>
        </linearGradient>

        <linearGradient id="folderTabGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFE69A"/>
            <stop offset="100%" stop-color="#C78A17"/>
        </linearGradient>
    </defs>

    <!-- Folder tab -->
    <path d="M39 43 L39 27 Q39 17 49 17 H85 L98 29 H148 Q158 29 158 39 V119 H39 Z"
          fill="url(#folderTabGradient)"
          stroke="#F9D77D"
          stroke-opacity=".65"
          stroke-width="1.2"/>

    <!-- Folder rear body -->
    <path d="M20 65 Q20 54 32 54 H157 Q170 54 170 67 V121 Q170 133 158 133 H32 Q20 133 20 121 Z"
          fill="url(#folderBackGradient)"
          stroke="#FFE49B"
          stroke-opacity=".65"
          stroke-width="1.3"/>

</svg>


            <span
                class="ai-folder-papers"
                id="ai-folder-papers"
            ></span>

           
<svg class="ai-folder-front-art"
     viewBox="0 0 190 145"
     xmlns="http://www.w3.org/2000/svg"
     aria-hidden="true">

    <defs>
        <linearGradient id="folderGlassGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFF1C2" stop-opacity=".76"/>
            <stop offset="45%" stop-color="#E9B94C" stop-opacity=".43"/>
            <stop offset="100%" stop-color="#9A6413" stop-opacity=".62"/>
        </linearGradient>

        <linearGradient id="folderEdgeGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFF4CC" stop-opacity=".9"/>
            <stop offset="100%" stop-color="#D99D32" stop-opacity=".35"/>
        </linearGradient>

        <radialGradient id="bulbGlowGradient">
            <stop offset="0%" stop-color="#FFF9C4" stop-opacity=".9"/>
            <stop offset="100%" stop-color="#FFCC00" stop-opacity="0"/>
        </radialGradient>
    </defs>

    <!-- Glass folder front -->
    <path d="M20 76 Q20 64 33 64 H78 Q87 64 91 55 L99 43 Q103 37 112 37 H158 Q170 37 170 50 V119 Q170 133 157 133 H33 Q20 133 20 120 Z"
          fill="url(#folderGlassGradient)"
          stroke="url(#folderEdgeGradient)"
          stroke-width="1.6"/>

    <!-- Glass reflection -->
    <path d="M29 75 Q29 69 37 69 H77"
          fill="none"
          stroke="#FFF8DF"
          stroke-opacity=".65"
          stroke-width="2"
          stroke-linecap="round"/>

    <path d="M30 91 Q30 83 37 83"
          fill="none"
          stroke="#FFF8DF"
          stroke-opacity=".22"
          stroke-width="2"
          stroke-linecap="round"/>

    <!-- Lightbulb glow -->
    <circle cx="95" cy="87" r="30"
            fill="url(#bulbGlowGradient)"/>

    <!-- Light rays -->
    <g stroke="#FFF1A6"
       stroke-width="2"
       stroke-linecap="round"
       opacity=".9">
        <path d="M95 48 V42"/>
        <path d="M72 57 L68 53"/>
        <path d="M118 57 L122 53"/>
        <path d="M65 82 H59"/>
        <path d="M125 82 H131"/>
    </g>

    <!-- Bulb -->
    <path d="M95 62
             C82 62 74 71 74 83
             C74 92 80 98 85 104
             Q88 108 88 114
             H102
             Q102 108 105 104
             C110 98 116 92 116 83
             C116 71 108 62 95 62Z"
          fill="#FFF7D7"
          stroke="#FFE69A"
          stroke-width="1.5"/>

    <!-- Bulb base -->
    <path d="M87 114 H103 V119 Q103 123 99 123 H91 Q87 123 87 119 Z"
          fill="#E8B84D"/>

    <path d="M90 117 H100 M91 121 H99"
          stroke="#9A6A1B"
          stroke-width="1.4"
          stroke-linecap="round"/>

    <!-- Bulb bottom highlight -->
    <path d="M92 68 Q83 72 82 82"
          fill="none"
          stroke="#FFFFFF"
          stroke-opacity=".75"
          stroke-width="2.5"
          stroke-linecap="round"/>

</svg>


            <span class="ai-folder-shine"></span>

        </span>

        <span class="ai-folder-copy">
            <strong>Upload your study material</strong>
            <small>Click to browse or drop your PDFs here</small>
        </span>

    </label>

    <div id="ai-pdf-list"></div>

    <p id="ai-pdf-status">
        PDF files supported · Multiple files allowed
    </p>

</div>


                <div class="ai-input-footer">
                    <span id="ai-character-count">0 / 5000</span>

                    <button id="ai-generate-button">
                        ${escapeHTML(config.button)} →
                    </button>
                </div>

                <p class="ai-workspace-description">
                    ${escapeHTML(config.description)}
                </p>
            </div>

            <div id="ai-result-area" aria-live="polite"></div>

            <button class="ai-back-button" id="ai-back-home">
                ← Back to AI Studio
            </button>

        </div>
    `;

    container.querySelector("#ai-back-home")
        .addEventListener("click", showHome);

    const input = container.querySelector("#ai-material-input");
    const counter = container.querySelector("#ai-character-count");

    input.addEventListener("input", () => {
        counter.textContent = `${input.value.length} / 5000`;
    });



const pdfInput = container.querySelector("#ai-pdf-input");
const pdfList = container.querySelector("#ai-pdf-list");
const pdfStatus = container.querySelector("#ai-pdf-status");
const pdfUpload = container.querySelector("#ai-pdf-upload");
const folderPapers = container.querySelector("#ai-folder-papers");

function updatePdfSelection() {
    const files = Array.from(pdfInput.files || []);

    const totalSize = files.reduce(
        (total, file) => total + file.size,
        0
    );

    const invalid =
        files.length > 3 ||
        totalSize > 10 * 1024 * 1024 ||
        files.some(file =>
            !file.name.toLowerCase().endsWith(".pdf") ||
            file.size <= 0 ||
            file.size > 5 * 1024 * 1024
        );

    if (invalid) {
        pdfInput.value = "";
        pdfList.replaceChildren();
        folderPapers.replaceChildren();
        pdfUpload.classList.remove("has-files");

        pdfStatus.textContent =
            "Maximum 3 PDFs · 5 MB each · 10 MB combined.";

        return;
    }

    pdfList.replaceChildren();
    folderPapers.replaceChildren();

    files.slice(0, 3).forEach((file, index) => {
        const paper = document.createElement("span");
        paper.className = `ai-folder-paper paper-${index + 1}`;
        folderPapers.appendChild(paper);

        const item = document.createElement("div");
        item.className = "ai-pdf-file";

        const name = document.createElement("span");
        name.textContent = file.name;

        const size = document.createElement("span");
        size.textContent =
            `${(file.size / 1024 / 1024).toFixed(2)} MB`;

        item.append(name, size);
        pdfList.appendChild(item);
    });

    pdfUpload.classList.toggle("has-files", files.length > 0);

    pdfStatus.textContent = files.length
        ? `${files.length} PDF(s) selected · Ready to process`
        : "PDF files supported · Multiple files allowed";
}

pdfInput.addEventListener("change", updatePdfSelection);

// Actual drag-and-drop support.
pdfUpload.addEventListener("dragover", event => {
    event.preventDefault();
    pdfUpload.classList.add("is-dragging");
});

pdfUpload.addEventListener("dragleave", event => {
    if (!pdfUpload.contains(event.relatedTarget)) {
        pdfUpload.classList.remove("is-dragging");
    }
});

pdfUpload.addEventListener("drop", event => {
    event.preventDefault();
    pdfUpload.classList.remove("is-dragging");

    if (event.dataTransfer?.files) {
        pdfInput.files = event.dataTransfer.files;
        updatePdfSelection();
    }
});

    container.querySelector("#ai-generate-button")
        .addEventListener("click", generate);
}


// ==========================================
// PHILENOVA — CHAT DISPLAY
// ==========================================

function getChatMessages() {
    return root()?.querySelector("#ai-chat-messages");
}

function scrollChatToBottom(smooth = false) {
    const area = getChatMessages();

    if (!area) return;

    area.scrollTo({
        top: area.scrollHeight,
        behavior: smooth ? "smooth" : "auto"
    });
}


function showChatWelcome() {
    const area = getChatMessages();
    if (!area) return;

    area.innerHTML = `
        <section class="nova-welcome">

            <div class="nova-welcome-orbit" aria-hidden="true">
                <span class="nova-orbit-star">✦</span>
                <span class="nova-orbit-dot"></span>
                <span class="nova-orbit-spark">✧</span>
            </div>

            <span class="nova-welcome-label">
                YOUR SPACE TO THINK, LEARN & EXPLORE
            </span>

            <h1>
                A little clarity<br>
                can change everything<span>.</span>
            </h1>

            <p class="nova-welcome-description">
                Whatever you're figuring out, let's work through it
                together. Start with a question or choose a place to begin.
            </p>

            <div class="nova-suggestions-heading">
                <span>NOT SURE WHERE TO START?</span>
                <span class="nova-suggestions-line"></span>
            </div>

            <div class="nova-suggestions">

                <button class="nova-suggestion" data-nova-prompt="Explain a difficult concept to me in simple terms, step by step.">
                    <span class="nova-suggestion-icon">✧</span>
                    <span class="nova-suggestion-copy">
                        <strong>Explain something</strong>
                        <small>Make a difficult topic easier to understand.</small>
                    </span>
                    <span class="nova-suggestion-arrow">↗</span>
                </button>

                <button class="nova-suggestion" data-nova-prompt="Help me make a realistic study plan. Ask me what subjects and topics I need to cover.">
                    <span class="nova-suggestion-icon">◷</span>
                    <span class="nova-suggestion-copy">
                        <strong>Plan my studying</strong>
                        <small>Turn a pile of work into a clear plan.</small>
                    </span>
                    <span class="nova-suggestion-arrow">↗</span>
                </button>

                <button class="nova-suggestion" data-nova-prompt="Quiz me on a topic. First, ask me what subject and topic I want to practice.">
                    <span class="nova-suggestion-icon">⌘</span>
                    <span class="nova-suggestion-copy">
                        <strong>Test my knowledge</strong>
                        <small>Practice questions and check your understanding.</small>
                    </span>
                    <span class="nova-suggestion-arrow">↗</span>
                </button>

                <button class="nova-suggestion" data-nova-prompt="I have something on my mind and I'd like to think it through with you.">
                    <span class="nova-suggestion-icon">☼</span>
                    <span class="nova-suggestion-copy">
                        <strong>Think it through</strong>
                        <small>Explore an idea, ask questions, or get unstuck.</small>
                    </span>
                    <span class="nova-suggestion-arrow">↗</span>
                </button>

            </div>

            <div class="nova-welcome-footer">
                <span class="nova-footer-star">✦</span>
                No perfect prompt needed. Just start somewhere.
            </div>

        </section>
    `;

    area.querySelectorAll("[data-nova-prompt]").forEach(button => {
        button.addEventListener("click", () => {
            const input = root()?.querySelector("#ai-chat-input");

            if (!input || isChatSending) return;

            input.value = button.dataset.novaPrompt;
            input.style.height = "auto";
            input.style.height = Math.min(input.scrollHeight, 150) + "px";

            sendChatMessage();
        });
    });

    updateChatHeader();
}


function renderMarkdown(text) {
    // Normalize Markdown that the model may have escaped.
    let source = String(text ?? "")
        .replace(/\\([#*`_~])/g, "$1")
        .replace(/\r\n/g, "\n");

    // Escape HTML before creating any formatting tags.
    source = escapeHTML(source);

    // Extract fenced code blocks before processing other Markdown.
    const codeBlocks = [];

    source = source.replace(/```([\w+-]*)\n?([\s\S]*?)```/g, (_, language, code) => {
        const index = codeBlocks.length;

        codeBlocks.push(
            `<pre class="nova-code-block"><code>${code.trim()}</code></pre>`
        );

        return `%%CODEBLOCK${index}%%`;
    });

    // Inline code.
    source = source.replace(/`([^`\n]+)`/g, "<code>$1</code>");

    // Headings.
    source = source.replace(/^###\s+(.+)$/gm, "<h3>$1</h3>");
    source = source.replace(/^##\s+(.+)$/gm, "<h2>$1</h2>");
    source = source.replace(/^#\s+(.+)$/gm, "<h1>$1</h1>");

    // Bold and italic.
    source = source.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    source = source.replace(/__(.+?)__/g, "<strong>$1</strong>");
    source = source.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>");
    source = source.replace(/(?<!_)_([^_\n]+)_(?!_)/g, "<em>$1</em>");

    // Unordered and ordered lists.
    const lines = source.split("\n");
    const output = [];

    let listType = null;

    function closeList() {
        if (listType) {
            output.push(listType === "ul" ? "</ul>" : "</ol>");
            listType = null;
        }
    }

    for (const line of lines) {
        const unordered = line.match(/^\s*[-*]\s+(.+)$/);
        const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);

        if (unordered || ordered) {
            const nextType = unordered ? "ul" : "ol";

            if (listType !== nextType) {
                closeList();
                output.push(nextType === "ul" ? "<ul>" : "<ol>");
                listType = nextType;
            }

            output.push(`<li>${(unordered || ordered)[1]}</li>`);
            continue;
        }

        closeList();

        if (!line.trim()) {
            output.push("");
        } else if (/^<h[1-3]>/.test(line) || /^%%CODEBLOCK\d+%%$/.test(line)) {
            output.push(line);
        } else {
            output.push(`<p>${line}</p>`);
        }
    }

    closeList();

    let result = output.join("\n");

    // Restore code blocks.
    result = result.replace(/%%CODEBLOCK(\d+)%%/g, (_, index) => {
        return codeBlocks[Number(index)] || "";
    });

    return result;
}


function revealChatResponse(element, content) {
    const words = String(content ?? "").split(/(\s+)/);
    let index = 0;
    let displayed = "";

    function revealNext() {
        if (!element.isConnected) return;

        const batch = words.slice(index, index + 3);
        if (!batch.length) return;

        displayed += batch.join("");
        index += batch.length;

        element.innerHTML = renderMarkdown(displayed);

        scrollChatToBottom();

        if (index < words.length) {
            setTimeout(revealNext, 30);
        } else if (window.MathJax?.typesetPromise) {
            window.MathJax.typesetPromise([element]).catch(error => {
                console.warn("MathJax rendering failed:", error);
            });
        }
    }

    revealNext();
}

function appendChatMessage(role, content, extraClass = "", animate = false) {
    const area = getChatMessages();
    if (!area) return null;

    area.querySelector(".nova-welcome")?.remove();

    const message = document.createElement("div");
    message.className = `nova-message nova-message-${role} ${extraClass}`.trim();

    const bubble = document.createElement("div");
    bubble.className = "nova-message-bubble";

    const isLoading = extraClass.includes("nova-message-loading");
    const shouldAnimate = role === "assistant" && animate && !isLoading;

    if (isLoading) {
        const indicator = document.createElement("span");
        indicator.className = "nova-thinking";

        for (let i = 0; i < 3; i++) {
            indicator.appendChild(document.createElement("span"));
        }

        bubble.appendChild(indicator);
    } else if (role === "assistant" && !shouldAnimate) {
        bubble.innerHTML = renderMarkdown(content);
    } else if (role !== "assistant") {
        bubble.textContent = String(content ?? "");
    }

    message.appendChild(bubble);
    area.appendChild(message);

    scrollChatToBottom();

    if (shouldAnimate) {
        revealChatResponse(bubble, content);
    } else if (
        role === "assistant" &&
        !isLoading &&
        window.MathJax?.typesetPromise
    ) {
        window.MathJax.typesetPromise([bubble]).catch(error => {
            console.warn("MathJax rendering failed:", error);
        });
    }

    return message;
}

function renderSavedMessages(messages) {
    const area = getChatMessages();
    if (!area) return;

    area.innerHTML = "";

    if (!Array.isArray(messages) || messages.length === 0) {
        showChatWelcome();
        return;
    }

    messages.forEach(message => {
        if (
            !message ||
            !["user", "assistant"].includes(message.role)
        ) {
            return;
        }

        appendChatMessage(message.role, message.content);
    });

    scrollChatToBottom();
}


function updateChatHeader() {
    const title = root()?.querySelector("#nova-chat-title");

    if (title) {
        title.textContent = activeConversationId
            ? activeConversationTitle
            : "Your study companion";
    }
}



// ==========================================
// PHILENOVA — SEND MESSAGE
// ==========================================

async function sendChatMessage() {
    if (isChatSending) return;

    const input = root()?.querySelector("#ai-chat-input");
    const button = root()?.querySelector("#ai-chat-send");

    const prompt = input?.value.trim();

    if (!prompt) {
        input?.focus();
        return;
    }

    input.value = "";
input.style.height = "auto";

    if (
        !window.IllumAI ||
        typeof window.IllumAI.generate !== "function"
    ) {
        appendChatMessage(
            "assistant",
            "The AI system isn't available. Please refresh and try again."
        );
        return;
    }

    isChatSending = true;

    button.disabled = true;
    button.classList.add("is-loading");

    const userBubble = appendChatMessage("user", prompt);

    const loadingBubble = appendChatMessage(
    "assistant",
    "",
    "nova-message-loading"
);

    try {
        const response = await window.IllumAI.generate({
            feature: "assistant",
            prompt,
            conversationId: activeConversationId
        });

        if (!response?.conversationId) {
            throw new Error("The conversation could not be saved.");
        }

        activeConversationId = response.conversationId;

        if (response.title) {
            activeConversationTitle = response.title;
        }

        loadingBubble?.remove();

        appendChatMessage("assistant", response.content, "", true);

        updateChatHeader();

        if (historyOpen) {
            await loadConversationList();
        }

    } catch (error) {
        console.error("Philenova chat error:", error);

        loadingBubble?.remove();

        appendChatMessage(
            "assistant",
            error.message || "Something went wrong. Please try again.",
            "nova-message-error"
        );

    } finally {
        isChatSending = false;

        const currentButton =
            root()?.querySelector("#ai-chat-send");

        if (currentButton) {
            currentButton.disabled = false;
            currentButton.classList.remove("is-loading");
        }

        input?.focus();
    }
}


// ==========================================
// new chat for philenova
// ==========================================

function startNewChat() {
    if (isChatSending) return;

    activeConversationId = null;
    activeConversationTitle = "New conversation";

    historyOpen = false;
    menuOpen = false;

    const historyPanel =
        root()?.querySelector("#nova-history-panel");

    const menuPanel =
        root()?.querySelector("#nova-menu-panel");

    if (historyPanel) historyPanel.hidden = true;
    if (menuPanel) menuPanel.hidden = true;

    showChatWelcome();

    const input = root()?.querySelector("#ai-chat-input");
    input?.focus();
}


// ==========================================
// history of philenova
// ==========================================

async function toggleHistory() {
    if (historyOpen) {
        closeHistory();
        return;
    }

    const panel = root()?.querySelector("#nova-history-panel");
    if (!panel) return;

    closeMenu();

    panel.hidden = false;
    historyOpen = true;

    await loadConversationList();
}

function closeHistory() {
    const panel = root()?.querySelector("#nova-history-panel");

    if (panel) panel.hidden = true;

    historyOpen = false;
}

async function loadConversationList() {
    const list = root()?.querySelector("#nova-history-list");
    if (!list) return;

    list.textContent = "Loading conversations...";

    try {
        const response = await window.CloudflareAI.manage(
            "list_conversations"
        );

        conversations = response.conversations || [];

        renderConversationList();

    } catch (error) {
        console.error("Conversation list error:", error);

        list.textContent = "Unable to load your conversations.";
    }
}

function renderConversationList() {
    const list = root()?.querySelector("#nova-history-list");
    if (!list) return;

    list.innerHTML = "";

    if (!conversations.length) {
        const empty = document.createElement("p");
        empty.className = "nova-history-empty";
        empty.textContent = "No conversations yet. Start a new chat!";

        list.appendChild(empty);
        return;
    }

    conversations.forEach(conversation => {
        const item = document.createElement("div");
        item.className = "nova-history-item";

        if (conversation.id === activeConversationId) {
            item.classList.add("active");
        }

        const openButton = document.createElement("button");
        openButton.className = "nova-history-open";
        openButton.type = "button";

        const title = document.createElement("span");
        title.className = "nova-history-title";
        title.textContent = conversation.title || "New conversation";

        const date = document.createElement("span");
        date.className = "nova-history-date";

        const parsedDate = new Date(conversation.updated_at);

        date.textContent = Number.isNaN(parsedDate.getTime())
            ? ""
            : parsedDate.toLocaleDateString();

        openButton.append(title, date);

        openButton.addEventListener("click", () => {
            openConversation(conversation.id);
        });

        const actions = document.createElement("div");
        actions.className = "nova-history-actions";

        const renameButton = document.createElement("button");
        renameButton.type = "button";
        renameButton.textContent = "Rename";
        renameButton.title = "Rename conversation";

        renameButton.addEventListener("click", event => {
            event.stopPropagation();
            renameConversation(conversation);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.title = "Delete conversation";

        deleteButton.addEventListener("click", event => {
            event.stopPropagation();
            deleteConversation(conversation);
        });

        actions.append(renameButton, deleteButton);
        item.append(openButton, actions);
        list.appendChild(item);
    });
}


// ==========================================
// open another convo in philenova
// ==========================================

async function openConversation(conversationId) {
    if (isChatSending || isChatLoading) return;

    isChatLoading = true;

    const area = getChatMessages();

    if (area) {
        area.innerHTML = `
            <div class="nova-history-loading">
                Loading conversation...
            </div>
        `;
    }

    try {
        const response = await window.CloudflareAI.manage(
            "get_conversation",
            {
                conversation_id: conversationId
            }
        );

        activeConversationId = conversationId;

        const selected = conversations.find(
            item => item.id === conversationId
        );

        activeConversationTitle =
            selected?.title || "Conversation";

        updateChatHeader();

        renderSavedMessages(response.messages || []);

        closeHistory();
        closeMenu();

    } catch (error) {
        console.error("Conversation loading error:", error);

        if (area) {
            area.innerHTML = "";
            appendChatMessage(
                "assistant",
                error.message || "Unable to open this conversation.",
                "nova-message-error"
            );
        }

    } finally {
        isChatLoading = false;
    }
}


// ==========================================
// renaming convos in philenova
// ==========================================

async function renameConversation(conversation) {
    const newTitle = window.prompt(
        "Choose a name for this conversation:",
        conversation.title || ""
    );

    if (newTitle === null) return;

    const cleanTitle = newTitle.trim();

    if (!cleanTitle) {
        window.alert("The title cannot be empty.");
        return;
    }

    if (cleanTitle.length > 80) {
        window.alert("The title must be 80 characters or fewer.");
        return;
    }

    try {
        await window.CloudflareAI.manage(
            "rename_conversation",
            {
                conversation_id: conversation.id,
                title: cleanTitle
            }
        );

        if (conversation.id === activeConversationId) {
            activeConversationTitle = cleanTitle;
            updateChatHeader();
        }

        await loadConversationList();

    } catch (error) {
        console.error("Rename error:", error);
        window.alert(error.message || "Unable to rename this conversation.");
    }
}

function renameActiveConversation() {
    if (!activeConversationId) {
        window.alert("Start a conversation before renaming it.");
        return;
    }

    const conversation = conversations.find(
        item => item.id === activeConversationId
    ) || {
        id: activeConversationId,
        title: activeConversationTitle
    };

    renameConversation(conversation);
}


// ==========================================
// deleting convos in philenova
// ==========================================

async function deleteConversation(conversation) {
    const confirmed = window.confirm(
        `Delete "${conversation.title || "this conversation"}"? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
        await window.CloudflareAI.manage(
            "delete_conversation",
            {
                conversation_id: conversation.id
            }
        );

        if (conversation.id === activeConversationId) {
            activeConversationId = null;
            activeConversationTitle = "New conversation";
            showChatWelcome();
        }

        await loadConversationList();

    } catch (error) {
        console.error("Delete error:", error);
        window.alert(error.message || "Unable to delete this conversation.");
    }
}

function deleteActiveConversation() {
    if (!activeConversationId) {
        window.alert("There is no saved conversation to delete.");
        return;
    }

    const conversation = conversations.find(
        item => item.id === activeConversationId
    ) || {
        id: activeConversationId,
        title: activeConversationTitle
    };

    deleteConversation(conversation);
}


// ==========================================
// header menu
// ==========================================

function toggleMenu() {
    const panel = root()?.querySelector("#nova-menu-panel");
    if (!panel) return;

    closeHistory();

    menuOpen = !menuOpen;
    panel.hidden = !menuOpen;
}

function closeMenu() {
    const panel = root()?.querySelector("#nova-menu-panel");

    if (panel) panel.hidden = true;

    menuOpen = false;
}

function render() {
    if (activeTool) {
        renderWorkspace();
    } else {
        renderHome();
    }
}




async function generate() {
    if (isGenerating || !activeTool) return;

    const toolAtStart = activeTool;

    const input = root()?.querySelector("#ai-material-input");
    const button = root()?.querySelector("#ai-generate-button");
    const resultArea = root()?.querySelector("#ai-result-area");
    const pdfInput = root()?.querySelector("#ai-pdf-input");
    const pdfStatus = root()?.querySelector("#ai-pdf-status");

    const prompt = input?.value.trim() || "";
    const pdfFiles = Array.from(pdfInput?.files || []);

    if (!prompt && pdfFiles.length === 0) {
        input?.focus();
        showError("Please enter study material or upload a PDF.");
        return;
    }

    if (
        !window.IllumAI ||
        typeof window.IllumAI.generate !== "function"
    ) {
        showError("The AI system isn't available. Please refresh and try again.");
        return;
    }

    // PDF generation is currently supported for these tools only.
    if (
        pdfFiles.length > 0 &&
        !["flashcards", "notes", "quiz"].includes(toolAtStart)
    ) {
        showError("PDF uploads currently support Flashcards, Notes, and Quiz.");
        return;
    }

    if (
        pdfFiles.length > 0 &&
        (
            !window.IllumPDF ||
            typeof window.IllumPDF.extractFiles !== "function" ||
            typeof window.IllumAI.generateFromMaterial !== "function"
        )
    ) {
        showError("The PDF generation system isn't available. Please refresh and try again.");
        return;
    }

    isGenerating = true;

    if (button) {
        button.disabled = true;
        button.textContent = "Working...";
    }

    if (resultArea) {
        resultArea.innerHTML = `
            <div class="ai-loading">
                <span class="ai-loading-orbit"></span>
                <p>Preparing your study material...</p>
            </div>
        `;
    }

    try {
        let response;

        if (pdfFiles.length > 0) {
            // PATH 1: PDF UPLOAD

            if (pdfStatus) {
                pdfStatus.textContent = "Reading your PDF files...";
            }

            const extraction = await window.IllumPDF.extractFiles(pdfFiles);

            const extractedText = extraction.text;

            if (!extractedText || !extractedText.trim()) {
                throw new Error("No readable text was found in your PDFs.");
            }

            const material = [prompt, extractedText]
                .filter(Boolean)
                .join("\n\n");

            if (material.length > 3000) {
                throw new Error(
                    "Your combined material exceeds the 3,000-character limit. Please shorten it."
                );
            }

            if (pdfStatus) {
                pdfStatus.textContent =
                    `Extracted ${extraction.characters} characters from ` +
                    `${extraction.fileCount} PDF file(s).`;
            }

            const loadingText = resultArea?.querySelector(".ai-loading p");

            if (loadingText) {
                loadingText.textContent = "Generating your study material...";
            }

            response = await window.IllumAI.generateFromMaterial({
                feature: toolAtStart,
                material
            });

        } else {
            // PATH 2: NORMAL TYPED REQUEST

            response = await window.IllumAI.generate({
                feature: toolAtStart,
                prompt
            });
        }

        if (!response || response.content == null) {
            throw new Error("The AI returned an invalid response.");
        }

        lastResult = response.content;
        renderResult(response.content);

    } catch (error) {
        console.error("AI Studio error:", error);

        showError(
            error.message || "Something went wrong. Please try again."
        );

    } finally {
        isGenerating = false;

        const currentButton = root()?.querySelector("#ai-generate-button");

        if (currentButton) {
            currentButton.disabled = false;
            currentButton.textContent =
                `${tools[toolAtStart]?.button || "Generate"} →`;
        }
    }
}

    function showError(message) {
        const area = root()?.querySelector("#ai-result-area");
        if (!area) return;

        area.innerHTML = `
            <div class="ai-error">
                <strong>Something went wrong.</strong>
                <p>${escapeHTML(message)}</p>
        </div>`;
    }

    function renderResult(content) {
        const area = root()?.querySelector("#ai-result-area");
        if (!area) return;

        if (activeTool === "assistant") {
            area.innerHTML = `
                <div class="ai-result-card">
                    <span class="ai-eyebrow">YOUR EXPLANATION</span>
                    <div class="ai-answer-text">${escapeHTML(content)}</div>
                </div>
            `;
            return;
        }

        if (activeTool === "flashcards") {
            area.innerHTML = `
                <div class="ai-result-card">
                    <span class="ai-eyebrow">GENERATED FLASHCARDS</span>
                    <div class="ai-flashcard-list">
                        ${content.cards.map((card, index) => `
                            <button class="ai-flashcard" data-card="${index}">
                                <span class="ai-flashcard-number">
                                    CARD ${String(index + 1).padStart(2, "0")}
                                </span>
                                <strong>${escapeHTML(card.front)}</strong>
                                <span class="ai-flashcard-answer" hidden>
                                    ${escapeHTML(card.back)}
                                </span>
                                <span class="ai-flashcard-hint">Tap to reveal answer</span>
                            </button>
                        `).join("")}
                    </div>
                </div>
            `;

            area.querySelectorAll(".ai-flashcard").forEach(card => {
                card.addEventListener("click", () => {
                    const answer = card.querySelector(".ai-flashcard-answer");
                    answer.hidden = !answer.hidden;
                    card.classList.toggle("revealed", !answer.hidden);
                });
            });
            return;
        }

        if (activeTool === "notes") {
            area.innerHTML = `
                <div class="ai-result-card">
                    <span class="ai-eyebrow">YOUR STUDY NOTES</span>
                    <h2>${escapeHTML(content.title)}</h2>
                    <p>${escapeHTML(content.summary)}</p>

                    <h3>Key Points</h3>
                    <ul>
                        ${content.keyPoints.map(point => `<li>${escapeHTML(point)}</li>`).join("")}
                    </ul>

                    <h3>Important Terms</h3>
                    <div class="ai-terms-list">
                        ${content.terms.map(term => `
                            <div>
                                <strong>${escapeHTML(term.term)}</strong>
                                <p>${escapeHTML(term.definition)}</p>
                            </div>
                        `).join("")}
                    </div>

                    <h3>Review Questions</h3>
                    <ol>
                        ${content.reviewQuestions.map(question => `<li>${escapeHTML(question)}</li>`).join("")}
                    </ol>
                </div>
            `;
            return;
        }

        if (activeTool === "quiz") {
            renderQuiz(content);
        }
    }

    function renderQuiz(quiz) {
        const area = root()?.querySelector("#ai-result-area");
        if (!area) return;

        let currentQuestion = 0;
        let score = 0;
        const answers = {};

        function drawQuestion() {
            const question = quiz.questions[currentQuestion];

            if (!question) {
                area.innerHTML = `
                    <div class="ai-result-card ai-quiz-finished">
                        <span class="ai-eyebrow">QUIZ COMPLETE</span>
                        <h2>${score} / ${quiz.questions.length}</h2>
                        <p>You completed ${escapeHTML(quiz.title)}.</p>
                        <button id="ai-retry-quiz">Review Quiz</button>
                    </div>
                `;

                area.querySelector("#ai-retry-quiz").addEventListener("click", () => {
                    currentQuestion = 0;
                    score = 0;
                    Object.keys(answers).forEach(key => delete answers[key]);
                    drawQuestion();
                });
                return;
            }

            area.innerHTML = `
                <div class="ai-result-card">
                    <span class="ai-eyebrow">
                        QUESTION ${currentQuestion + 1} / ${quiz.questions.length}
                    </span>
                    <h2>${escapeHTML(quiz.title)}</h2>
                    <h3>${escapeHTML(question.question)}</h3>

                    <div class="ai-quiz-options">
                        ${question.options.map((option, index) => `
                            <button class="ai-quiz-option" data-option="${index}">
                                ${escapeHTML(option)}
                            </button>
                        `).join("")}
                    </div>

                    <div id="ai-quiz-feedback"></div>
                </div>
            `;

            area.querySelectorAll(".ai-quiz-option").forEach(button => {
                button.addEventListener("click", () => {
                    if (answers[currentQuestion] !== undefined) return;

                    const selected = question.options[Number(button.dataset.option)];
                    answers[currentQuestion] = selected;

                    const correct = selected === question.correctAnswer;
                    if (correct) score++;

                    area.querySelectorAll(".ai-quiz-option").forEach(optionButton => {
                        const option = question.options[Number(optionButton.dataset.option)];
                        optionButton.disabled = true;

                        if (option === question.correctAnswer) {
                            optionButton.classList.add("correct");
                        } else if (option === selected) {
                            optionButton.classList.add("incorrect");
                        }
                    });

                    const feedback = area.querySelector("#ai-quiz-feedback");
                    feedback.innerHTML = `
                        <div class="ai-quiz-explanation">
                            <strong>${correct ? "Correct!" : "Not quite."}</strong>
                            <p>${escapeHTML(question.explanation)}</p>
                            <button id="ai-next-question">
                                ${currentQuestion === quiz.questions.length - 1
                                    ? "See Results"
                                    : "Next Question →"}
                            </button>
                        </div>
                    `;

                    feedback.querySelector("button").addEventListener("click", () => {
                        currentQuestion++;
                        drawQuestion();
                    });
                });
            });
        }

        drawQuestion();
    }

    window.IllumAIStudio = {
        open: showHome,
        showHome,
        openTool
    };

    document.addEventListener("DOMContentLoaded", () => {
        const page = root();
        if (page) renderHome();
    });

})();
