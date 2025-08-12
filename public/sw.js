const CACHE_NAME = 'psycheswarm-v1';
// This list will grow as we add more assets and models.
const ASSETS_TO_CACHE = [
    '/',
    'index.html',
    'main.js',
    'emotion-rules.json',
    'lib/adaptiveLoader.js',
    'lib/modelLoader.js',
    'workers/analysisWorker.js',
    'workers/emotionWorker.js',
    'workers/linguisticsWorker.js',
    'workers/memoryWorker.js'
];

// Install event: opens a cache and adds our assets to it.
self.addEventListener('install', (event) => {
    // We use relative paths, so we need to know the base URL.
    // The scope gives us the base URL.
    const baseUrl = new URL(self.registration.scope).pathname;
    const assetsWithBase = ASSETS_TO_CACHE.map(asset => baseUrl + asset.replace(/^\//, ''));

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('Service Worker: Caching app shell');
                return cache.addAll(assetsWithBase);
            })
            .catch(error => {
                console.error('Service Worker: Failed to cache assets during install:', error);
            })
    );
});

// Activate event: cleans up old caches.
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Service Worker: Clearing old cache', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    return self.clients.claim();
});

// Fetch event: serves assets from cache first.
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') {
        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then((response) => {
                // If the response is in the cache, return it.
                if (response) {
                    return response;
                }

                // If it's not in the cache, fetch it from the network.
                return fetch(event.request).catch(error => {
                    console.error('Service Worker: Fetch failed:', error);
                });
            })
    );
});
