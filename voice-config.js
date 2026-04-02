/**
 * Voice Recording Configuration
 * Manages API keys and transcription service settings
 */

class VoiceConfig {
    constructor() {
        this.config = this.loadConfig();
    }
    
    loadConfig() {
        // Try to load from localStorage first
        if (typeof window !== 'undefined' && window.localStorage) {
            const stored = localStorage.getItem('voice-recorder-config');
            if (stored) {
                try {
                    return { ...this.getDefaults(), ...JSON.parse(stored) };
                } catch (error) {
                    console.warn('Failed to parse stored config:', error);
                }
            }
        }
        
        // Load from environment variables (Node.js)
        if (typeof process !== 'undefined' && process.env) {
            return {
                ...this.getDefaults(),
                openaiApiKey: process.env.OPENAI_API_KEY,
                assemblyaiApiKey: process.env.ASSEMBLYAI_API_KEY,
                deepgramApiKey: process.env.DEEPGRAM_API_KEY
            };
        }
        
        return this.getDefaults();
    }
    
    getDefaults() {
        return {
            // Preferred transcription service
            primaryService: 'browser',
            
            // Fallback chain
            fallbackServices: ['browser', 'mock'],
            
            // API Keys (set via settings or environment)
            openaiApiKey: null,
            assemblyaiApiKey: null,
            deepgramApiKey: null,
            
            // Audio settings
            sampleRate: 16000,
            channels: 1,
            
            // Voice Activity Detection
            vadSensitivity: 0.7,
            minSilenceDuration: 1500, // ms
            maxRecordingDuration: 60000, // ms
            
            // Quality settings
            audioBitsPerSecond: 128000,
            
            // UI settings
            showPermissionPrompt: true,
            showQualityIndicator: true,
            showDuration: true
        };
    }
    
    get(key) {
        return this.config[key];
    }
    
    set(key, value) {
        this.config[key] = value;
        this.saveConfig();
    }
    
    update(updates) {
        Object.assign(this.config, updates);
        this.saveConfig();
    }
    
    saveConfig() {
        if (typeof window !== 'undefined' && window.localStorage) {
            try {
                // Don't save API keys to localStorage for security
                const configToSave = { ...this.config };
                delete configToSave.openaiApiKey;
                delete configToSave.assemblyaiApiKey;
                delete configToSave.deepgramApiKey;
                
                localStorage.setItem('voice-recorder-config', JSON.stringify(configToSave));
            } catch (error) {
                console.warn('Failed to save config:', error);
            }
        }
    }
    
    getAvailableServices() {
        const services = [
            {
                id: 'browser',
                name: 'Browser Speech Recognition',
                available: this.isBrowserRecognitionAvailable(),
                requiresApiKey: false,
                description: 'Built-in browser speech recognition (works offline)'
            },
            {
                id: 'openai',
                name: 'OpenAI Whisper',
                available: !!this.config.openaiApiKey,
                requiresApiKey: true,
                description: 'High-quality transcription via OpenAI API'
            },
            {
                id: 'assemblyai',
                name: 'AssemblyAI',
                available: !!this.config.assemblyaiApiKey,
                requiresApiKey: true,
                description: 'Fast and accurate speech-to-text API'
            },
            {
                id: 'deepgram',
                name: 'Deepgram',
                available: !!this.config.deepgramApiKey,
                requiresApiKey: true,
                description: 'Real-time speech recognition API'
            }
        ];
        
        return services;
    }
    
    isBrowserRecognitionAvailable() {
        return typeof window !== 'undefined' && 
               (window.SpeechRecognition || window.webkitSpeechRecognition);
    }
    
    getBestAvailableService() {
        const services = this.getAvailableServices();
        const primary = services.find(s => s.id === this.config.primaryService && s.available);
        if (primary) return primary.id;
        
        // Find first available service
        const available = services.find(s => s.available);
        return available ? available.id : 'mock';
    }
    
    getServiceCapabilities(serviceId) {
        const capabilities = {
            browser: {
                languages: ['en-US', 'en-GB', 'es-ES', 'fr-FR', 'de-DE'],
                maxDuration: 60000, // 1 minute typical limit
                realtime: true,
                confidence: true,
                offline: true
            },
            openai: {
                languages: ['auto-detect'], // Supports 99+ languages
                maxDuration: 25 * 60 * 1000, // 25 minutes
                realtime: false,
                confidence: false,
                offline: false
            },
            assemblyai: {
                languages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'nl'],
                maxDuration: 4 * 60 * 60 * 1000, // 4 hours
                realtime: true,
                confidence: true,
                offline: false
            },
            deepgram: {
                languages: ['en', 'es', 'fr', 'de', 'hi', 'ja', 'ko', 'zh'],
                maxDuration: Infinity,
                realtime: true,
                confidence: true,
                offline: false
            }
        };
        
        return capabilities[serviceId] || null;
    }
    
    validateApiKey(service, apiKey) {
        if (!apiKey) return { valid: false, message: 'API key is required' };
        
        const patterns = {
            openai: /^sk-[A-Za-z0-9]{48}$/,
            assemblyai: /^[A-Za-z0-9]{32}$/,
            deepgram: /^[A-Za-z0-9]{40}$/
        };
        
        const pattern = patterns[service];
        if (pattern && !pattern.test(apiKey)) {
            return { valid: false, message: `Invalid ${service} API key format` };
        }
        
        return { valid: true };
    }
    
    reset() {
        this.config = this.getDefaults();
        if (typeof window !== 'undefined' && window.localStorage) {
            localStorage.removeItem('voice-recorder-config');
        }
    }
    
    exportConfig() {
        return { ...this.config };
    }
    
    importConfig(config) {
        this.config = { ...this.getDefaults(), ...config };
        this.saveConfig();
    }
}

// Create global instance
const voiceConfig = new VoiceConfig();

// Export for different environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { VoiceConfig, voiceConfig };
}

if (typeof window !== 'undefined') {
    window.VoiceConfig = VoiceConfig;
    window.voiceConfig = voiceConfig;
}