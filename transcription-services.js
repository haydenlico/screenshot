/**
 * Transcription Service Implementations
 * Provides unified interface for different speech-to-text APIs
 */

class TranscriptionServices {
    constructor(config) {
        this.config = config;
    }
    
    async transcribe(audioData, service, options = {}) {
        const serviceConfig = this.config.getServiceCapabilities(service);
        if (!serviceConfig) {
            throw new Error(`Unknown transcription service: ${service}`);
        }
        
        switch (service) {
            case 'openai':
                return await this.transcribeWithOpenAI(audioData, options);
            case 'assemblyai':
                return await this.transcribeWithAssemblyAI(audioData, options);
            case 'deepgram':
                return await this.transcribeWithDeepgram(audioData, options);
            case 'browser':
                return await this.transcribeWithBrowser(audioData, options);
            default:
                throw new Error(`Unsupported transcription service: ${service}`);
        }
    }
    
    async transcribeWithOpenAI(audioData, options = {}) {
        const apiKey = this.config.get('openaiApiKey');
        if (!apiKey) {
            throw new Error('OpenAI API key not configured');
        }
        
        const formData = new FormData();
        formData.append('file', audioData, 'audio.wav');
        formData.append('model', 'whisper-1');
        
        if (options.language && options.language !== 'auto-detect') {
            formData.append('language', options.language);
        }
        
        if (options.prompt) {
            formData.append('prompt', options.prompt);
        }
        
        const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`
            },
            body: formData
        });
        
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`OpenAI API error (${response.status}): ${error}`);
        }
        
        const result = await response.json();
        
        return {
            text: result.text,
            confidence: 0.95, // OpenAI Whisper is generally very accurate
            service: 'openai',
            language: result.language || 'unknown',
            duration: options.duration || null,
            segments: result.segments || null
        };
    }
    
    async transcribeWithAssemblyAI(audioData, options = {}) {
        const apiKey = this.config.get('assemblyaiApiKey');
        if (!apiKey) {
            throw new Error('AssemblyAI API key not configured');
        }
        
        try {
            // First, upload the audio file
            const uploadResponse = await fetch('https://api.assemblyai.com/v2/upload', {
                method: 'POST',
                headers: {
                    'authorization': apiKey,
                    'content-type': 'application/octet-stream'
                },
                body: audioData
            });
            
            if (!uploadResponse.ok) {
                throw new Error(`Upload failed: ${uploadResponse.status}`);
            }
            
            const uploadData = await uploadResponse.json();
            const audioUrl = uploadData.upload_url;
            
            // Submit for transcription
            const transcriptionRequest = {
                audio_url: audioUrl,
                language_code: options.language || 'en'
            };
            
            const transcriptionResponse = await fetch('https://api.assemblyai.com/v2/transcript', {
                method: 'POST',
                headers: {
                    'authorization': apiKey,
                    'content-type': 'application/json'
                },
                body: JSON.stringify(transcriptionRequest)
            });
            
            if (!transcriptionResponse.ok) {
                throw new Error(`Transcription request failed: ${transcriptionResponse.status}`);
            }
            
            const transcriptionData = await transcriptionResponse.json();
            const transcriptId = transcriptionData.id;
            
            // Poll for completion
            let result = await this.pollAssemblyAIResult(transcriptId, apiKey);
            
            return {
                text: result.text,
                confidence: result.confidence || 0.8,
                service: 'assemblyai',
                language: result.language_code || 'unknown',
                duration: result.audio_duration * 1000, // Convert to ms
                words: result.words || null
            };
            
        } catch (error) {
            throw new Error(`AssemblyAI transcription failed: ${error.message}`);
        }
    }
    
    async pollAssemblyAIResult(transcriptId, apiKey, maxAttempts = 30) {
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const response = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
                method: 'GET',
                headers: {
                    'authorization': apiKey
                }
            });
            
            if (!response.ok) {
                throw new Error(`Polling failed: ${response.status}`);
            }
            
            const result = await response.json();
            
            if (result.status === 'completed') {
                return result;
            } else if (result.status === 'error') {
                throw new Error(`Transcription failed: ${result.error}`);
            }
            
            // Wait 2 seconds before next poll
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
        throw new Error('Transcription timeout - taking too long to complete');
    }
    
    async transcribeWithDeepgram(audioData, options = {}) {
        const apiKey = this.config.get('deepgramApiKey');
        if (!apiKey) {
            throw new Error('Deepgram API key not configured');
        }
        
        const params = new URLSearchParams({
            model: 'nova-2',
            language: options.language || 'en',
            smart_format: 'true',
            punctuate: 'true'
        });
        
        const response = await fetch(`https://api.deepgram.com/v1/listen?${params}`, {
            method: 'POST',
            headers: {
                'Authorization': `Token ${apiKey}`,
                'Content-Type': 'audio/wav'
            },
            body: audioData
        });
        
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Deepgram API error (${response.status}): ${error}`);
        }
        
        const result = await response.json();
        
        if (!result.results || !result.results.channels[0]) {
            throw new Error('No transcription results from Deepgram');
        }
        
        const channel = result.results.channels[0];
        const alternative = channel.alternatives[0];
        
        return {
            text: alternative.transcript,
            confidence: alternative.confidence || 0.8,
            service: 'deepgram',
            language: result.results.language || 'unknown',
            duration: result.metadata.duration * 1000, // Convert to ms
            words: alternative.words || null
        };
    }
    
    async transcribeWithBrowser(audioData, options = {}) {
        return new Promise((resolve, reject) => {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            
            if (!SpeechRecognition) {
                reject(new Error('Browser speech recognition not supported'));
                return;
            }
            
            const recognition = new SpeechRecognition();
            
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = options.language || 'en-US';
            recognition.maxAlternatives = 1;
            
            recognition.onstart = () => {
                console.log('Browser speech recognition started');
            };
            
            recognition.onresult = (event) => {
                const result = event.results[0];
                const alternative = result[0];
                
                resolve({
                    text: alternative.transcript,
                    confidence: alternative.confidence || 0.8,
                    service: 'browser',
                    language: recognition.lang,
                    duration: options.duration || null,
                    isFinal: result.isFinal
                });
            };
            
            recognition.onerror = (event) => {
                let errorMessage = 'Speech recognition failed';
                
                switch (event.error) {
                    case 'no-speech':
                        errorMessage = 'No speech detected';
                        break;
                    case 'audio-capture':
                        errorMessage = 'Audio capture failed';
                        break;
                    case 'not-allowed':
                        errorMessage = 'Speech recognition not allowed';
                        break;
                    case 'network':
                        errorMessage = 'Network error during recognition';
                        break;
                    case 'language-not-supported':
                        errorMessage = 'Language not supported';
                        break;
                    default:
                        errorMessage = `Speech recognition error: ${event.error}`;
                }
                
                reject(new Error(errorMessage));
            };
            
            recognition.onend = () => {
                console.log('Browser speech recognition ended');
            };
            
            // For browser recognition, we need to play the audio or use live stream
            // This is a simplified approach - in practice, you'd use the live microphone
            recognition.start();
            
            // Set a timeout in case recognition doesn't complete
            setTimeout(() => {
                recognition.stop();
                reject(new Error('Speech recognition timeout'));
            }, 30000);
        });
    }
    
    async transcribeWithFallback(audioData, options = {}) {
        const fallbackServices = this.config.get('fallbackServices') || ['browser', 'mock'];
        let lastError = null;
        
        for (const service of fallbackServices) {
            try {
                if (service === 'mock') {
                    return {
                        text: '[Audio recorded - transcription service unavailable]',
                        confidence: 0.1,
                        service: 'mock',
                        language: 'unknown',
                        duration: options.duration || null
                    };
                }
                
                console.log(`Trying fallback transcription with: ${service}`);
                const result = await this.transcribe(audioData, service, options);
                console.log(`Fallback transcription successful with: ${service}`);
                return result;
                
            } catch (error) {
                console.warn(`Fallback ${service} failed:`, error.message);
                lastError = error;
            }
        }
        
        throw lastError || new Error('All transcription services failed');
    }
    
    getServiceStatus(service) {
        const capabilities = this.config.getServiceCapabilities(service);
        const available = this.config.getAvailableServices().find(s => s.id === service);
        
        return {
            service,
            available: available?.available || false,
            requiresApiKey: available?.requiresApiKey || false,
            capabilities: capabilities,
            configured: this.isServiceConfigured(service)
        };
    }
    
    isServiceConfigured(service) {
        switch (service) {
            case 'openai':
                return !!this.config.get('openaiApiKey');
            case 'assemblyai':
                return !!this.config.get('assemblyaiApiKey');
            case 'deepgram':
                return !!this.config.get('deepgramApiKey');
            case 'browser':
                return this.config.isBrowserRecognitionAvailable();
            default:
                return false;
        }
    }
    
    async testService(service) {
        try {
            // Create a small test audio blob (silence)
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const buffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
            
            // Convert to WAV blob
            const wavBuffer = this.audioBufferToWav(buffer);
            const testAudio = new Blob([wavBuffer], { type: 'audio/wav' });
            
            const result = await this.transcribe(testAudio, service, { timeout: 10000 });
            
            return {
                success: true,
                service: result.service,
                message: 'Service test successful'
            };
            
        } catch (error) {
            return {
                success: false,
                service,
                error: error.message
            };
        }
    }
    
    audioBufferToWav(buffer) {
        const numChannels = buffer.numberOfChannels;
        const sampleRate = buffer.sampleRate;
        const format = 1; // PCM
        const bitDepth = 16;
        
        const bytesPerSample = bitDepth / 8;
        const blockAlign = numChannels * bytesPerSample;
        
        const samples = buffer.getChannelData(0);
        const dataLength = samples.length * bytesPerSample;
        
        const arrayBuffer = new ArrayBuffer(44 + dataLength);
        const view = new DataView(arrayBuffer);
        
        // WAV header (same as in voice-pipeline.js)
        const writeString = (offset, string) => {
            for (let i = 0; i < string.length; i++) {
                view.setUint8(offset + i, string.charCodeAt(i));
            }
        };
        
        writeString(0, 'RIFF');
        view.setUint32(4, 36 + dataLength, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, format, true);
        view.setUint16(22, numChannels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * blockAlign, true);
        view.setUint16(32, blockAlign, true);
        view.setUint16(34, bitDepth, true);
        writeString(36, 'data');
        view.setUint32(40, dataLength, true);
        
        // Convert samples to 16-bit PCM
        let offset = 44;
        for (let i = 0; i < samples.length; i++) {
            const sample = Math.max(-1, Math.min(1, samples[i]));
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
            offset += 2;
        }
        
        return arrayBuffer;
    }
}

// Export for different environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TranscriptionServices;
}

if (typeof window !== 'undefined') {
    window.TranscriptionServices = TranscriptionServices;
}