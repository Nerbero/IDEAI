// ====================== CORE AI ENGINE ======================

class WorkerOrchestrator {
    constructor(workers) {
        this.workers = workers;
        this.tasks = new Map();

        Object.entries(this.workers).forEach(([name, worker]) => {
            worker.onmessage = (e) => this.handleWorkerMessage(name, e.data);
            worker.onerror = (e) => this.handleWorkerError(name, e);
        });
    }

    handleWorkerMessage(workerName, data) {
        const { taskId, type, result, error } = data;
        if (!this.tasks.has(taskId)) return;
        const task = this.tasks.get(taskId);
        if (error) {
            task.reject(new Error(`Error from ${workerName}: ${error}`));
            this.tasks.delete(taskId);
            return;
        }
        task.results[type] = result;
        task.completed.add(type);
        if (task.completed.size === task.expected.size) {
            task.resolve(task.results);
            this.tasks.delete(taskId);
        }
    }

    handleWorkerError(workerName, error) {
        console.error(`Unhandled error in ${workerName}:`, error.message);
    }

    createTask(expectedResults) {
        const taskId = crypto.randomUUID();
        const task = {
            results: {},
            completed: new Set(),
            expected: new Set(expectedResults),
            promise: null,
            resolve: null,
            reject: null,
        };
        task.promise = new Promise((resolve, reject) => {
            task.resolve = resolve;
            task.reject = reject;
        });
        this.tasks.set(taskId, task);
        return { taskId, promise: task.promise };
    }
}

class HybridModel {
    constructor(config) {
        this.modelLoader = config.modelLoader;
        this.deviceProfile = config.deviceProfile;
        this.orchestrator = new WorkerOrchestrator(this.initWorkers());
        this.emotionalMemory = new HierarchicalMemorySystem();
        this.variabilityEngine = new ContextualVariabilityEngine();
        this.security = new SecuritySystem();
        this.status = 'initializing';
        this.initModel();
    }

    async initModel() {
        await this.emotionalMemory.load();
        this.status = 'ready';
        updateSystemStatus('Sistema pronto | Memoria: ' + this.emotionalMemory.size + 'KB');
    }

    initWorkers() {
        return {
            analysis: new Worker('workers/analysisWorker.js'),
            linguistics: new Worker('workers/linguisticsWorker.js'),
            memory: new Worker('workers/memoryWorker.js'),
            emotion: new Worker('workers/emotionWorker.js')
        };
    }

    async analyze(text, mode) {
        if (this.security.isMalicious(text)) {
            return { text: "Richiesta non valida.", confidence: 0, emotion: 'error' };
        }

        try {
            const { taskId, promise } = this.orchestrator.createTask(['linguistics_result', 'emotion_result', 'context_result']);
            const sanitizedText = this.security.sanitizeInput(text);
            this.orchestrator.workers.linguistics.postMessage({ taskId, type: 'parse_structure', payload: { text: sanitizedText, mode } });
            this.orchestrator.workers.emotion.postMessage({ taskId, type: 'detect_emotion', payload: { text: sanitizedText } });
            this.orchestrator.workers.memory.postMessage({ taskId, type: 'get_context' });
            const results = await promise;
            const { linguistics_result, emotion_result, context_result } = results;
            const finalResponse = {
                text: linguistics_result.response,
                emotion: emotion_result.emotion,
                confidence: Math.max(emotion_result.confidence || 0, linguistics_result.confidence || 0)
            };
            const variedResponse = this.variabilityEngine.variate(finalResponse, context_result);
            await this.emotionalMemory.storeInteraction({ input: sanitizedText, response: variedResponse.text, emotion: variedResponse.emotion, mode });
            this.orchestrator.workers.memory.postMessage({ type: 'store_interaction', payload: { input: sanitizedText, emotion: variedResponse.emotion } });
            return variedResponse;
        } catch (error) {
            console.error('Analysis pipeline error:', error);
            return { text: "Errore complesso nell'elaborazione.", confidence: 0, emotion: 'error' };
        }
    }
}

class ContextualVariabilityEngine {
    variate(response, context) {
        const variationFactor = this.calculateVariation(response.confidence, context);
        if (variationFactor > 0.7) {
            return { ...response, text: this.applyCreativeVariation(response.text, context) };
        }
        return response;
    }
    calculateVariation(confidence, context) {
        let contextFactor = 0.2;
        if (context && context.emotionalState && (context.emotionalState === 'tendenza negativa' || context.emotionalState === 'tendenza positiva')) {
            contextFactor = 0.8;
        }
        return (confidence * 0.6) + (contextFactor * 0.4);
    }
    applyCreativeVariation(text, context) {
        const variations = ["Considerando il contesto, ", "Dato quanto abbiamo discusso, ", "Approfondendo ulteriormente, ", "Da una prospettiva alternativa, "];
        if (context && context.recentTopics && context.recentTopics.length > 0) {
            return `Parlando di "${context.recentTopics[0]}", ` + text;
        }
        return variations[Math.floor(Math.random() * variations.length)] + text;
    }
}

class HierarchicalMemorySystem {
    constructor() { this.shortTerm = []; this.longTerm = []; this.size = 0; }
    async storeInteraction(interaction) {
        this.shortTerm.push({ ...interaction, timestamp: Date.now(), id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5) });
        if (this.shortTerm.length > 10) { this.longTerm.push(...this.shortTerm.splice(0, 5)); }
        await this.saveToStorage();
    }
    async saveToStorage() {
        try {
            const compressed = LZString.compressToUTF16(JSON.stringify({ shortTerm: this.shortTerm, longTerm: this.longTerm }));
            localStorage.setItem('psycheMemory', compressed);
            this.updateSize();
        } catch (e) { console.error('Failed to save memory:', e); }
    }
    async load() {
        try {
            const compressed = localStorage.getItem('psycheMemory');
            if (!compressed) return;
            const data = JSON.parse(LZString.decompressFromUTF16(compressed));
            this.shortTerm = data.shortTerm || []; this.longTerm = data.longTerm || [];
            this.updateSize();
        } catch (e) { console.error('Failed to load memory:', e); }
    }
    updateSize() { this.size = Math.round(JSON.stringify([...this.shortTerm, ...this.longTerm]).length / 1024); }
}

class SecuritySystem {
    constructor() { this.maliciousPatterns = [/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, /on\w+\s*=\s*["'][^"']*["']/gi, /javascript\s*:/gi, /eval\s*\(/gi, /document\.cookie/gi]; }
    sanitizeInput(input) { return input.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
    isMalicious(input) { return this.maliciousPatterns.some(pattern => pattern.test(input)); }
}

// ====================== UI & CHAT MANAGEMENT (Global Functions) ======================
function addMessage(role, text) {
    const chat = document.getElementById('chat');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    messageDiv.innerHTML = `<div class="message-header">${role === 'user' ? 'Tu' : 'Psyche'} <span class="timestamp">${timestamp}</span></div><div class="message-content">${text}</div>`;
    chat.appendChild(messageDiv);
    chat.scrollTop = chat.scrollHeight;
}
function updateSystemStatus(message) { document.getElementById('system-monitor').innerHTML = `<p>${message}</p>`; }
function showAdminPanel() { document.getElementById('admin-panel').style.display = 'block'; }
async function loginAdmin() {
    const username = document.getElementById('admin-username').value;
    const password = document.getElementById('admin-password').value;

    // NOTE: This is a client-side simulation of a login.
    // In a real application, this validation must happen on a secure backend.
    const securitySystem = new SecuritySystem();
    try {
        const hashedPassword = await securitySystem.hashPassword(password);
        // This is still insecure as the password is hardcoded, but it restores the original logic.
        if (username === 'admin' && hashedPassword === 'b9f51b75a962e734045f3d539534d0b1d3945436329c5957811d73e0455a4087') { // "securePassword123"
            document.getElementById('admin-login').style.display = 'none';
            document.getElementById('admin-settings').style.display = 'block';
        } else {
            alert('Credenziali errate!');
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('Errore durante il login');
    }
}
function logoutAdmin() {
    document.getElementById('admin-settings').style.display = 'none';
    document.getElementById('admin-login').style.display = 'block';
    document.getElementById('admin-password').value = '';
}
async function exportConversations(psycheModel) {
    const conversations = [...psycheModel.emotionalMemory.shortTerm, ...psycheModel.emotionalMemory.longTerm];
    const dataStr = JSON.stringify(conversations, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const link = document.createElement('a');
    link.href = dataUri;
    link.download = 'psyche_conversations.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
function clearMemory(psycheModel) {
    if (confirm('Sicuro di voler resettare tutta la memoria?')) {
        localStorage.removeItem('psycheMemory');
        psycheModel.emotionalMemory = new HierarchicalMemorySystem();
        document.getElementById('chat').innerHTML = '';
        updateSystemStatus('Memoria resettata. Sistema pronto. | Memoria: 0KB');
        addMessage('ai', 'La memoria è stata resettata. Come posso aiutarti?');
    }
}
async function sendMessage(psycheModel, currentMode) {
    const inputElement = document.getElementById('input');
    const text = inputElement.value.trim();
    if (!text) return;
    inputElement.value = '';
    addMessage('user', text);
    const typingIndicator = document.createElement('div');
    typingIndicator.className = 'message ai';
    typingIndicator.id = 'typing-indicator';
    typingIndicator.innerHTML = `<div class="message-header">Psyche <span class="timestamp">${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span></div><div class="message-content typing-indicator"><div class="typing-dot"></div><div class.typing-dot"></div><div class="typing-dot"></div></div>`;
    document.getElementById('chat').appendChild(typingIndicator);
    document.getElementById('chat').scrollTop = document.getElementById('chat').scrollHeight;
    try {
        const response = await psycheModel.analyze(text, currentMode);
        document.getElementById('typing-indicator').remove();
        addMessage('ai', response.text);
    } catch (error) {
        if(document.getElementById('typing-indicator')) document.getElementById('typing-indicator').remove();
        console.error('Send message error:', error);
        addMessage('error', "Errore nell'elaborazione della richiesta");
    }
}

// ====================== APP INITIALIZATION ======================
function initializeApp() {
    console.log("PsycheSwarm 5.0 Initializing...");
    const adaptiveLoader = new AdaptiveLoader();
    const modelLoader = new ModelLoader();
    const deviceProfile = adaptiveLoader.getProfile();
    console.log("Device Profile:", deviceProfile);

    const psycheModel = new HybridModel({ modelLoader, deviceProfile });
    let currentMode = 'ibrida';

    // Setup UI Event Listeners
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentMode = btn.dataset.mode;
            addMessage('ai', `Modalità attivata: ${btn.querySelector('h3').textContent}`);
        });
    });

    document.getElementById('send-btn').addEventListener('click', () => sendMessage(psycheModel, currentMode));
    document.getElementById('input').addEventListener('keypress', e => { if (e.key === 'Enter') sendMessage(psycheModel, currentMode); });

    // Admin Panel Listeners
    document.getElementById('admin-btn').addEventListener('click', showAdminPanel);
    document.getElementById('login-btn').addEventListener('click', loginAdmin);
    document.getElementById('logout-btn').addEventListener('click', logoutAdmin);
    document.getElementById('export-btn').addEventListener('click', () => exportConversations(psycheModel));
    document.getElementById('clear-memory-btn').addEventListener('click', () => clearMemory(psycheModel));
    document.getElementById('import-btn').addEventListener('click', () => alert('Import not implemented in this version.'));
    document.getElementById('optimize-model-btn').addEventListener('click', () => alert('Optimization not implemented in this version.'));
    document.getElementById('run-diagnostics-btn').addEventListener('click', () => alert('Diagnostics not implemented in this version.'));

    // Initial message
    setTimeout(() => {
        if (psycheModel.status === 'ready') {
            addMessage('ai', "Architettura PsycheSwarm 5.0 inizializzata. Moduli pronti.");
        }
    }, 500);
}

window.addEventListener('load', initializeApp);
