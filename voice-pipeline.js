/**
 * Voice Recording and Transcription Pipeline
 * Supports multiple transcription services with fallbacks
 */

class VoicePipeline {
    constructor(options = {}) {
        this.options = {
            sampleRate: 16000,
            channels: 1,
            vadSensitivity: 0.7,
            minSilenceDuration: 1000, // ms
            maxRecordingDuration: 60000, // ms
            transcriptionService: 'openai', // 'openai', 'browser', 'assemblyai'
            apiKey: options.apiKey,
            ...options
        };
        
        this.mediaRecorder = null;
        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
        this.audioChunks = [];
        this.isRecording = false;
        this.vadProcessor = null;
        this.silenceStart = null;
        this.recordingStartTime = null;
        
        this.onStateChange = options.onStateChange || (() => {});
        this.onTranscription = options.onTranscription || (() => {});
        this.onError = options.onError || (() => {});
        this.onAudioLevel = options.onAudioLevel || (() => {});
        
        this.init();
    }
    
    async init() {
        try {
            // Check for required APIs
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('Web Audio API not supported');
            }
            
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
                sampleRate: this.options.sampleRate
            });
            
            console.log('Voice pipeline initialized');
        } catch (error) {
            this.onError('Initialization failed', error);
        }
    }
    
    async requestMicrophonePermission() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    sampleRate: this.options.sampleRate,
                    channelCount: this.options.channels,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });
            
            return { success: true, stream };
        } catch (error) {
            const errorMsg = this.getMicrophoneErrorMessage(error);
            this.onError('Microphone permission failed', errorMsg);
            return { success: false, error: errorMsg };
        }
    }
    
    getMicrophoneErrorMessage(error) {
        switch (error.name) {
            case 'NotAllowedError':
                return 'Microphone access denied. Please allow microphone access and try again.';
            case 'NotFoundError':
                return 'No microphone found. Please check your audio devices.';
            case 'NotSupportedError':
                return 'Microphone not supported by your browser.';
            case 'NotReadableError':
                return 'Microphone is being used by another application.';
            default:
                return `Microphone error: ${error.message}`;
        }
    }
    
    async startRecording() {
        if (this.isRecording) {
            console.warn('Already recording');
            return { success: false, error: 'Already recording' };
        }
        
        try {
            const permissionResult = await this.requestMicrophonePermission();
            if (!permissionResult.success) {
                return permissionResult;
            }
            
            const stream = permissionResult.stream;
            
            // Set up MediaRecorder for audio capture
            const mimeType = this.getSupportedMimeType();
            this.mediaRecorder = new MediaRecorder(stream, {
                mimeType: mimeType,
                audioBitsPerSecond: 128000
            });
            
            this.audioChunks = [];
            this.isRecording = true;
            this.recordingStartTime = Date.now();
            
            // Set up audio analysis for VAD and level monitoring
            await this.setupAudioAnalysis(stream);
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };
            
            this.mediaRecorder.onstop = () => {
                this.processRecording();
            };
            
            this.mediaRecorder.onerror = (event) => {
                this.onError('Recording failed', event.error);
                this.stopRecording();
            };
            
            // Start recording
            this.mediaRecorder.start(100); // Collect data every 100ms
            
            this.onStateChange('recording');
            
            // Auto-stop after max duration
            setTimeout(() => {
                if (this.isRecording) {
                    this.stopRecording('max_duration_reached');
                }
            }, this.options.maxRecordingDuration);
            
            return { success: true };
            
        } catch (error) {
            this.onError('Failed to start recording', error);
            return { success: false, error: error.message };
        }
    }
    
    getSupportedMimeType() {
        const mimeTypes = [
            'audio/webm;codecs=opus',
            'audio/webm',
            'audio/mp4',
            'audio/ogg;codecs=opus',
            'audio/wav'
        ];
        
        for (const mimeType of mimeTypes) {
            if (MediaRecorder.isTypeSupported(mimeType)) {
                return mimeType;
            }
        }
        
        return ''; // Browser will use default
    }
    
    async setupAudioAnalysis(stream) {
        try {
            this.microphone = this.audioContext.createMediaStreamSource(stream);
            this.analyser = this.audioContext.createAnalyser();
            
            this.analyser.fftSize = 256;
            this.analyser.smoothingTimeConstant = 0.8;
            
            this.microphone.connect(this.analyser);
            
            // Start audio level monitoring
            this.startAudioLevelMonitoring();
            
            // Start voice activity detection
            this.startVoiceActivityDetection();
            
        } catch (error) {
            console.warn('Audio analysis setup failed:', error);
        }
    }
    
    startAudioLevelMonitoring() {
        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        const updateLevel = () => {
            if (!this.isRecording) return;
            
            this.analyser.getByteFrequencyData(dataArray);
            
            let sum = 0;
            for (let i = 0; i < bufferLength; i++) {
                sum += dataArray[i];
            }
            
            const average = sum / bufferLength;
            const level = average / 255; // Normalize to 0-1
            
            this.onAudioLevel(level);
            
            requestAnimationFrame(updateLevel);
        };
        
        updateLevel();
    }
    
    startVoiceActivityDetection() {
        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        const checkVoiceActivity = () => {
            if (!this.isRecording) return;
            
            this.analyser.getByteFrequencyData(dataArray);
            
            // Calculate energy in voice frequency range (300-3400 Hz)
            const voiceStart = Math.floor(300 * bufferLength / (this.audioContext.sampleRate / 2));
            const voiceEnd = Math.floor(3400 * bufferLength / (this.audioContext.sampleRate / 2));
            
            let voiceEnergy = 0;
            for (let i = voiceStart; i < voiceEnd; i++) {
                voiceEnergy += dataArray[i];
            }
            
            const normalizedEnergy = voiceEnergy / ((voiceEnd - voiceStart) * 255);
            const isSpeaking = normalizedEnergy > this.options.vadSensitivity;
            
            if (isSpeaking) {
                this.silenceStart = null;
            } else if (this.silenceStart === null) {
                this.silenceStart = Date.now();
            }
            
            // Auto-stop on prolonged silence
            if (this.silenceStart && 
                Date.now() - this.silenceStart > this.options.minSilenceDuration) {
                this.stopRecording('silence_detected');
                return;
            }
            
            setTimeout(checkVoiceActivity, 100);
        };
        
        checkVoiceActivity();
    }
    
    stopRecording(reason = 'manual') {
        if (!this.isRecording) {
            return { success: false, error: 'Not currently recording' };
        }
        
        this.isRecording = false;
        
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            this.mediaRecorder.stop();
        }
        
        // Stop microphone stream
        if (this.microphone && this.microphone.mediaStream) {
            this.microphone.mediaStream.getTracks().forEach(track => track.stop());
        }
        
        this.onStateChange('processing', { reason });
        
        return { success: true, reason };
    }
    
    async processRecording() {
        try {
            if (this.audioChunks.length === 0) {
                this.onError('No audio data recorded');
                return;
            }
            
            const audioBlob = new Blob(this.audioChunks, { 
                type: this.mediaRecorder.mimeType || 'audio/wav' 
            });
            
            const duration = Date.now() - this.recordingStartTime;
            
            // Convert to appropriate format for transcription
            const audioData = await this.prepareAudioForTranscription(audioBlob);
            
            // Transcribe the audio
            const transcriptionResult = await this.transcribeAudio(audioData);
            
            this.onTranscription({
                text: transcriptionResult.text,
                confidence: transcriptionResult.confidence,
                duration: duration,
                service: transcriptionResult.service,
                audioBlob: audioBlob
            });
            
            this.onStateChange('completed');
            
        } catch (error) {
            this.onError('Processing failed', error);
            this.onStateChange('error');
        }
    }
    
    async prepareAudioForTranscription(audioBlob) {
        try {
            // For browser-based transcription, return as is
            if (this.options.transcriptionService === 'browser') {
                return audioBlob;
            }
            
            // For API services, convert to WAV if needed
            const arrayBuffer = await audioBlob.arrayBuffer();
            const audioData = await this.audioContext.decodeAudioData(arrayBuffer);
            
            // Convert to WAV format
            const wavBuffer = this.audioBufferToWav(audioData);
            return new Blob([wavBuffer], { type: 'audio/wav' });
            
        } catch (error) {
            console.warn('Audio preparation failed, using original:', error);
            return audioBlob;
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
        
        // WAV header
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
    
    async transcribeAudio(audioData) {
        const service = this.options.transcriptionService;
        
        try {
            switch (service) {
                case 'openai':
                    return await this.transcribeWithOpenAI(audioData);
                case 'browser':
                    return await this.transcribeWithBrowser(audioData);
                default:
                    // Fallback chain
                    return await this.transcribeWithFallback(audioData);
            }
        } catch (error) {
            console.warn(`Transcription with ${service} failed:`, error);
            return await this.transcribeWithFallback(audioData);
        }
    }
    
    async transcribeWithOpenAI(audioData) {
        if (!this.options.apiKey) {
            throw new Error('OpenAI API key required');
        }
        
        const formData = new FormData();
        formData.append('file', audioData, 'audio.wav');
        formData.append('model', 'whisper-1');
        formData.append('language', 'en');
        
        const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.options.apiKey}`
            },
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`OpenAI API error: ${response.status}`);
        }
        
        const result = await response.json();
        return {
            text: result.text,
            confidence: 0.9, // OpenAI doesn't provide confidence scores
            service: 'openai'
        };
    }
    
    async transcribeWithBrowser(audioData) {
        return new Promise((resolve, reject) => {
            const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
            
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';
            
            recognition.onresult = (event) => {
                const result = event.results[0];
                resolve({
                    text: result[0].transcript,
                    confidence: result[0].confidence || 0.8,
                    service: 'browser'
                });
            };
            
            recognition.onerror = (event) => {
                reject(new Error(`Speech recognition error: ${event.error}`));
            };
            
            recognition.onend = () => {
                // If no results, reject
                setTimeout(() => reject(new Error('No speech detected')), 100);
            };
            
            recognition.start();
        });
    }
    
    async transcribeWithFallback(audioData) {
        const fallbackServices = ['browser', 'mock'];
        
        for (const service of fallbackServices) {
            try {
                if (service === 'browser' && (window.SpeechRecognition || window.webkitSpeechRecognition)) {
                    return await this.transcribeWithBrowser(audioData);
                } else if (service === 'mock') {
                    return {
                        text: '[Audio recorded - transcription service unavailable]',
                        confidence: 0.1,
                        service: 'mock'
                    };
                }
            } catch (error) {
                console.warn(`Fallback ${service} failed:`, error);
            }
        }
        
        throw new Error('All transcription services failed');
    }
    
    getQualityIndicator(confidence, service) {
        if (service === 'mock') return 'unavailable';
        if (confidence >= 0.9) return 'excellent';
        if (confidence >= 0.7) return 'good';
        if (confidence >= 0.5) return 'fair';
        return 'poor';
    }
    
    cleanup() {
        this.isRecording = false;
        
        if (this.mediaRecorder) {
            this.mediaRecorder.stop();
        }
        
        if (this.microphone) {
            this.microphone.disconnect();
        }
        
        if (this.analyser) {
            this.analyser.disconnect();
        }
        
        if (this.audioContext) {
            this.audioContext.close();
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = VoicePipeline;
}