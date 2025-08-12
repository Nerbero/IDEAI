class ModelLoader {
    constructor() {
        this.cache = new Map();
        this.loadingQueue = [];
        this.maxParallelLoads = 2;
        this.currentLoads = 0;
    }

    async load(assetPath, priority = 'normal') {
        if (this.cache.has(assetPath)) {
            return this.cache.get(assetPath);
        }

        const loadPromise = new Promise((resolve, reject) => {
            this.loadingQueue.push({ assetPath, resolve, reject, priority });
            this.loadingQueue.sort((a, b) => (a.priority === 'high' ? -1 : 1) - (b.priority === 'high' ? -1 : 1));
            this.processQueue();
        });

        this.cache.set(assetPath, loadPromise);
        return loadPromise;
    }

    async processQueue() {
        if (this.currentLoads >= this.maxParallelLoads || this.loadingQueue.length === 0) {
            return;
        }

        this.currentLoads++;
        const nextTask = this.loadingQueue.shift();

        try {
            const resource = await this.fetchResource(nextTask.assetPath);
            nextTask.resolve(resource);
        } catch (error) {
            console.error(`Failed to load asset: ${nextTask.assetPath}`, error);
            this.cache.delete(nextTask.assetPath);
            nextTask.reject(error);
        } finally {
            this.currentLoads--;
            this.processQueue();
        }
    }

    async fetchResource(path) {
        const response = await fetch(path);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const extension = path.split('.').pop();
        if (extension === 'json') {
            return response.json();
        }
        if (extension === 'bin' || path.endsWith('.lz')) {
            return response.arrayBuffer();
        }
        return response.text();
    }
}
