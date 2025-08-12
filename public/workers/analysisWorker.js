// Analysis Worker: Responsible for deeper analysis like keyword extraction and intent detection.
// This is a placeholder for future, more advanced NLP tasks.

function extractKeywords(text) {
    // A more sophisticated implementation would use NLP techniques like TF-IDF or RAKE.
    // This is a simple placeholder that extracts up to 5 words longer than 4 characters.
    const words = text.toLowerCase().match(/\b(\w{5,})\b/g) || [];
    const wordFrequencies = words.reduce((map, word) => {
        map[word] = (map[word] || 0) + 1;
        return map;
    }, {});

    return Object.keys(wordFrequencies)
        .sort((a, b) => wordFrequencies[b] - wordFrequencies[a])
        .slice(0, 5);
}

function detectIntent(text) {
    // A real implementation would use a classification model.
    const lowerText = text.toLowerCase();
    if (lowerText.startsWith('come') || lowerText.startsWith('perché') || lowerText.startsWith('quando') || lowerText.includes('?')) {
        return 'question';
    }
    if (lowerText.startsWith('spiega') || lowerText.startsWith('dimmi') || lowerText.startsWith('crea')) {
        return 'command';
    }
    return 'statement';
}


self.onmessage = async (e) => {
    const { taskId, type, payload } = e.data;

    // This worker isn't currently used in the main pipeline, but is ready for future use.
    // A task type like 'full_analysis' could be added.
    if (type === 'analyze_text') {
        const keywords = extractKeywords(payload.text);
        const intent = detectIntent(payload.text);

        self.postMessage({
            taskId,
            type: 'analysis_result',
            result: { keywords, intent }
        });
    }
};
