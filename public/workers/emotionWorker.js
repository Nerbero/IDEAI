// Emotion Worker: Handles emotion detection using a neural network.

try {
    // Import the TensorFlow.js library from the CDN.
    importScripts('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@3.18.0/dist/tf.min.js');
} catch (e) {
    console.error("Emotion Worker: Failed to load TensorFlow.js from CDN.", e);
    // If the import fails, post an error message back to the main thread.
    // The orchestrator will catch this.
    self.postMessage({ error: "Failed to load TensorFlow.js" });
}

class NeuralEmotionDetector {
    constructor() {
        this.model = null;
        this.ready = false;
        this.loadModel();
    }

    async loadModel() {
        try {
            // In a real application, a pre-trained model would be loaded from /models/
            // For now, we create a dummy model to ensure the pipeline works.
            this.model = tf.sequential({
                layers: [
                    tf.layers.dense({ units: 32, inputShape: [50], activation: 'relu' }),
                    tf.layers.dense({ units: 16, activation: 'relu' }),
                    tf.layers.dense({ units: 7, activation: 'softmax' }) // 7 emotion classes
                ]
            });
            this.model.compile({ optimizer: 'adam', loss: 'categoricalCrossentropy' });
            this.ready = true;
            console.log('Emotion Worker: Dummy model created and ready.');
        } catch (error) {
            console.error('Emotion Worker: Model creation failed:', error);
            this.ready = false;
        }
    }

    preprocessText(text) {
        const sequence = new Array(50).fill(0);
        for (let i = 0; i < text.length && i < 50; i++) {
            sequence[i] = text.charCodeAt(i) % 100; // Simple hashing
        }
        return sequence;
    }

    interpretPrediction(prediction) {
        const emotions = ['gioia', 'tristezza', 'rabbia', 'paura', 'sorpresa', 'disgusto', 'neutro'];
        let maxIndex = 0;
        for (let i = 1; i < prediction.length; i++) {
            if (prediction[i] > prediction[maxIndex]) {
                maxIndex = i;
            }
        }
        return {
            emotion: emotions[maxIndex],
            confidence: prediction[maxIndex]
        };
    }

    async predict(text) {
        if (!this.ready || !tf) {
            return { emotion: 'neutro', confidence: 0.1, error: "Model not ready" };
        }
        let tensor, prediction, result;
        try {
            const sequence = this.preprocessText(text);
            tensor = tf.tensor2d([sequence]);
            prediction = this.model.predict(tensor);
            const data = await prediction.data();
            result = this.interpretPrediction(data);
        } catch (error) {
            console.error('Emotion prediction error:', error);
            result = { emotion: 'neutro', confidence: 0.1, error: error.message };
        } finally {
            if(tensor) tensor.dispose();
            if(prediction) prediction.dispose();
        }
        return result;
    }
}

const detector = new NeuralEmotionDetector();

self.onmessage = async (e) => {
    const { taskId, type, payload } = e.data;
    if (type === 'detect_emotion') {
        await detector.ready; // Wait for model to be ready
        const result = await detector.predict(payload.text);
        self.postMessage({ taskId, type: 'emotion_result', result });
    }
};
