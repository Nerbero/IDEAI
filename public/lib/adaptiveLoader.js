class AdaptiveLoader {
    constructor() {
        this.profile = this.detectDevice();
        console.log('Device Profile:', this.profile);
    }

    detectDevice() {
        // navigator.deviceMemory is a non-standard but useful hint.
        const memory = navigator.deviceMemory || 4; // Default to 4GB if not available

        // navigator.hardwareConcurrency is widely supported.
        const cores = navigator.hardwareConcurrency || 4; // Default to 4 cores

        return {
            memory,
            cores,
            gpu: this.detectGPU(),
            connection: this.detectConnection()
        };
    }

    detectGPU() {
        // This is a best-effort detection.
        try {
            const canvas = document.createElement('canvas');
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            if (!gl) {
                return 'unknown';
            }
            const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
            if (debugInfo) {
                const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
                return renderer.toLowerCase();
            }
        } catch (e) {
            return 'unknown';
        }
        return 'unknown';
    }

    detectConnection() {
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (!connection) {
            return 'unknown';
        }
        return {
            effectiveType: connection.effectiveType, // 'slow-2g', '2g', '3g', or '4g'
            downlink: connection.downlink, // Megabits per second
            rtt: connection.rtt, // Milliseconds
            saveData: connection.saveData
        };
    }

    getProfile() {
        return this.profile;
    }
}
