// Memory Worker: Manages in-session conversation context.
// NOTE: This worker does NOT handle long-term persistence, which remains on the main thread.

class WorkerMemorySystem {
    constructor() {
        this.shortTerm = [];
        this.maxShortTerm = 10; // Keep the last 10 interactions
    }

    storeInteraction(interaction) {
        this.shortTerm.push({
            input: interaction.input,
            emotion: interaction.emotion,
            timestamp: Date.now()
        });
        // Prune old interactions if the buffer exceeds the max size
        if (this.shortTerm.length > this.maxShortTerm) {
            this.shortTerm.shift();
        }
    }

    getContext() {
        if (this.shortTerm.length === 0) {
            return { recentTopics: [], emotionalState: 'neutro', lastMessage: "" };
        }

        const recentMessages = this.shortTerm.slice(-3).map(m => m.input);
        const recentEmotions = this.shortTerm.slice(-3).map(m => m.emotion);

        return {
            recentTopics: this.findCommonWords(recentMessages),
            emotionalState: this.calculateEmotionalTrend(recentEmotions),
            lastMessage: this.shortTerm[this.shortTerm.length - 1].input.substring(0, 50)
        };
    }

    findCommonWords(messages) {
        const wordCounts = {};
        messages.forEach(message => {
            const tokens = (message || '').toLowerCase().split(/\s+/);
            tokens.forEach(token => {
                if (token.length > 3) { // Ignore short, common words
                    wordCounts[token] = (wordCounts[token] || 0) + 1;
                }
            });
        });

        // Return up to 3 most common words
        return Object.entries(wordCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(entry => entry[0]);
    }

    calculateEmotionalTrend(emotions) {
        if (emotions.some(e => e && (e.includes('tristezza') || e.includes('rabbia') || e.includes('paura')))) {
            return 'tendenza negativa';
        }
        if (emotions.some(e => e && e.includes('gioia'))) {
            return 'tendenza positiva';
        }
        return 'neutro';
    }
}

const memorySystem = new WorkerMemorySystem();

self.onmessage = async (e) => {
    const { taskId, type, payload } = e.data;

    if (type === 'get_context') {
        const result = memorySystem.getContext();
        self.postMessage({ taskId, type: 'context_result', result });
    } else if (type === 'store_interaction') {
        memorySystem.storeInteraction(payload);
        // No need to send a message back for this
    }
};
