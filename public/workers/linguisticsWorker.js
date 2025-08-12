// Linguistics Worker: Handles rule-based text processing and response generation.

class LinguisticParser {
    constructor() {
        this.rules = [];
        this.lexicon = {};
        this.negationWords = new Set(['non', 'no', 'senza', 'mai', 'né']);
        this.ready = this.loadData(); // Asynchronously load data
    }

    async loadData() {
        try {
            const response = await fetch('../emotion-rules.json');
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();
            this.rules = data.rules || [];
            this.lexicon = data.lexicon || {};
            console.log('Linguistics Worker: Data loaded successfully.');
        } catch(e) {
            console.error('Linguistics Worker: Failed to load rules.', e);
            // Post an error back to the main thread via the orchestrator
            self.postMessage({ error: "Failed to load linguistic rules." });
        }
    }

    tokenize(text) {
        return text.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(token => token.length > 2);
    }

    matchRule(rule, tokens) {
        return rule.keywords.some(keyword => tokens.includes(keyword)) ||
               (rule.phrases && rule.phrases.some(phrase => tokens.join(' ').includes(phrase)));
    }

    process(text, mode) {
        const tokens = this.tokenize(text);

        for (const rule of this.rules) {
            if (rule.modes.includes(mode) && this.matchRule(rule, tokens)) {
                return {
                    response: rule.response,
                    confidence: rule.confidence || 0.8,
                    matchedRule: rule.llm_pattern || 'custom_rule'
                };
            }
        }

        // Default response if no rule matches
        const isQuestion = /^(come|perché|quando|dove|chi|cosa|quale|perchè)\s/i.test(text.toLowerCase());
        const defaultResponses = ["Interessante, potresti approfondire?", "Ho capito. C'è altro che vorresti discutere?"];

        return {
            response: isQuestion ? "È una domanda interessante, ci sto riflettendo." : defaultResponses[Math.floor(Math.random() * defaultResponses.length)],
            confidence: 0.5,
            matchedRule: 'default'
        };
    }
}

const parser = new LinguisticParser();

self.onmessage = async (e) => {
    const { taskId, type, payload } = e.data;
    if (type === 'parse_structure') {
        await parser.ready; // Ensure data is loaded before processing
        const result = parser.process(payload.text, payload.mode);
        self.postMessage({ taskId, type: 'linguistics_result', result });
    }
};
