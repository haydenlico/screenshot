# 🎤 Voice Recording & Transcription Pipeline

A comprehensive voice recording and speech-to-text system for the Feedback Recorder app, featuring multiple transcription services, voice activity detection, and robust error handling.

## Features

### 🎯 Core Features
- **Web Audio API Integration**: High-quality browser-based audio recording
- **Multiple Transcription Services**: OpenAI Whisper, Browser Speech Recognition, and more
- **Voice Activity Detection (VAD)**: Automatic start/stop based on speech detection
- **Real-time Audio Level Monitoring**: Visual feedback during recording
- **Fallback System**: Automatic service switching if primary service fails
- **Quality Indicators**: Confidence scoring and transcription quality assessment

### 🔧 Technical Features
- **Audio Processing**: Real-time audio analysis and cleanup
- **Format Conversion**: Automatic WAV conversion for API compatibility
- **Error Handling**: Comprehensive error recovery and user feedback
- **Configuration Management**: Persistent settings with localStorage
- **Security**: API keys never stored in localStorage
- **Performance**: Memory-efficient audio processing

## Architecture

### Core Components

1. **VoicePipeline** (`voice-pipeline.js`)
   - Main orchestrator for recording and transcription
   - Handles Web Audio API integration
   - Manages VAD and audio level monitoring

2. **TranscriptionServices** (`transcription-services.js`)
   - Unified interface for multiple transcription APIs
   - Service-specific implementations
   - Automatic fallback handling

3. **VoiceConfig** (`voice-config.js`)
   - Configuration management system
   - Service availability detection
   - Settings persistence

4. **Enhanced UI** (`recording.html`)
   - Interactive recording interface
   - Real-time feedback and controls
   - Quality indicators and error display

## Supported Services

### 🌐 Browser Speech Recognition
- **Availability**: Built into modern browsers
- **Requirements**: None (works offline)
- **Languages**: 25+ languages supported
- **Pros**: Free, fast, offline capability
- **Cons**: Limited accuracy, browser-dependent

### 🤖 OpenAI Whisper
- **Availability**: Requires API key
- **Requirements**: OpenAI API account
- **Languages**: 99+ languages (auto-detect)
- **Pros**: Excellent accuracy, multilingual
- **Cons**: Requires internet, API costs

### 🔄 Fallback Services
- **AssemblyAI**: Real-time transcription with high accuracy
- **Deepgram**: Fast streaming speech recognition
- **Mock Service**: Placeholder for when no services available

## Setup & Configuration

### 1. Basic Setup
```javascript
// Initialize the voice pipeline
const voicePipeline = new VoicePipeline({
    transcriptionService: 'browser',
    onStateChange: (state) => console.log('State:', state),
    onTranscription: (result) => console.log('Result:', result.text),
    onError: (message, error) => console.error(message, error),
    onAudioLevel: (level) => updateVolumeIndicator(level)
});

// Start recording
await voicePipeline.startRecording();
```

### 2. API Key Configuration
```javascript
// Set OpenAI API key
voiceConfig.set('openaiApiKey', 'sk-...');

// Configure preferred service
voiceConfig.set('primaryService', 'openai');
```

### 3. Audio Settings
```javascript
voiceConfig.update({
    vadSensitivity: 0.7,        // Voice detection threshold (0.1-1.0)
    minSilenceDuration: 1500,   // Auto-stop after silence (ms)
    maxRecordingDuration: 60000, // Maximum recording time (ms)
    sampleRate: 16000,          // Audio sample rate (Hz)
    audioBitsPerSecond: 128000  // Audio quality (bps)
});
```

## Usage Examples

### Basic Voice Recording
```html
<button id="recordBtn">🎤 Record</button>
<div id="transcription"></div>

<script>
let pipeline = null;

document.getElementById('recordBtn').addEventListener('click', async () => {
    if (!pipeline) {
        pipeline = new VoicePipeline({
            onTranscription: (result) => {
                document.getElementById('transcription').textContent = result.text;
            }
        });
    }
    
    if (pipeline.isRecording) {
        pipeline.stopRecording();
    } else {
        await pipeline.startRecording();
    }
});
</script>
```

### Advanced Configuration
```javascript
const pipeline = new VoicePipeline({
    transcriptionService: 'openai',
    apiKey: 'your-api-key',
    vadSensitivity: 0.8,
    minSilenceDuration: 2000,
    
    onStateChange: (state, data) => {
        switch (state) {
            case 'recording':
                updateUI('🎤 Recording...');
                break;
            case 'processing':
                updateUI('⚡ Transcribing...');
                break;
            case 'completed':
                updateUI('✅ Complete');
                break;
            case 'error':
                updateUI('❌ Error');
                break;
        }
    },
    
    onTranscription: (result) => {
        displayTranscription({
            text: result.text,
            confidence: result.confidence,
            service: result.service,
            quality: pipeline.getQualityIndicator(result.confidence, result.service)
        });
    },
    
    onError: (message, error) => {
        showErrorMessage(`${message}: ${error.message}`);
    },
    
    onAudioLevel: (level) => {
        updateVolumeBar(level);
    }
});
```

## API Reference

### VoicePipeline Class

#### Constructor Options
```javascript
new VoicePipeline({
    sampleRate: 16000,              // Audio sample rate in Hz
    channels: 1,                    // Number of audio channels
    vadSensitivity: 0.7,            // Voice activity threshold (0.1-1.0)
    minSilenceDuration: 1000,       // Auto-stop silence duration (ms)
    maxRecordingDuration: 60000,    // Maximum recording time (ms)
    transcriptionService: 'browser', // Primary transcription service
    apiKey: null,                   // API key for cloud services
    
    // Event callbacks
    onStateChange: (state, data) => {},      // Recording state changes
    onTranscription: (result) => {},         // Transcription complete
    onError: (message, error) => {},         // Error handling
    onAudioLevel: (level) => {}              // Real-time audio level
});
```

#### Methods
- `async startRecording()` - Start voice recording
- `stopRecording(reason)` - Stop recording with optional reason
- `cleanup()` - Clean up resources
- `getQualityIndicator(confidence, service)` - Get quality rating

#### Properties
- `isRecording` - Boolean indicating recording state
- `recordingStartTime` - Timestamp when recording started

### VoiceConfig Class

#### Methods
- `get(key)` - Get configuration value
- `set(key, value)` - Set configuration value
- `update(object)` - Update multiple values
- `getAvailableServices()` - List available transcription services
- `getBestAvailableService()` - Get optimal service for current setup
- `reset()` - Reset to default configuration

## Testing

### 1. Use Test Page
Open `test-voice-pipeline.html` in a browser to:
- Test microphone access
- Try different transcription services
- Configure API keys
- Monitor audio levels and quality metrics

### 2. Service Testing
```javascript
const transcriptionServices = new TranscriptionServices(voiceConfig);
const result = await transcriptionServices.testService('openai');
console.log('Test result:', result);
```

### 3. Browser Compatibility
```javascript
// Check if browser supports required APIs
const supported = {
    webAudio: !!(window.AudioContext || window.webkitAudioContext),
    mediaRecorder: !!window.MediaRecorder,
    speechRecognition: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
    getUserMedia: !!(navigator.mediaDevices?.getUserMedia)
};

console.log('Browser support:', supported);
```

## Error Handling

### Common Issues & Solutions

1. **Microphone Permission Denied**
   ```javascript
   // Handle permission errors gracefully
   onError: (message, error) => {
       if (error.includes('denied') || error.includes('permission')) {
           showPermissionHelp();
       }
   }
   ```

2. **API Key Issues**
   ```javascript
   // Validate API keys before use
   const validation = voiceConfig.validateApiKey('openai', apiKey);
   if (!validation.valid) {
       console.error('Invalid API key:', validation.message);
   }
   ```

3. **Service Failures**
   ```javascript
   // Automatic fallback is built-in
   transcriptionService: 'openai',
   fallbackServices: ['browser', 'mock']
   ```

## Performance Optimization

### Memory Management
- Audio buffers are cleaned up after processing
- Event listeners are properly removed
- Audio contexts are closed when done

### Network Efficiency
- Audio is compressed before API transmission
- Failed requests don't retry indefinitely
- Chunked processing for long recordings

### Battery Optimization
- Voice activity detection reduces processing when silent
- Auto-stop prevents indefinite recording
- Efficient audio analysis algorithms

## Security Considerations

1. **API Keys**: Never stored in localStorage or exposed client-side
2. **Audio Privacy**: Audio data is processed locally when possible
3. **Network Security**: HTTPS required for getUserMedia
4. **Data Retention**: Audio blobs are not persisted unless explicitly saved

## Browser Support

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Web Audio API | ✅ | ✅ | ✅ | ✅ |
| MediaRecorder | ✅ | ✅ | ✅ | ✅ |
| Speech Recognition | ✅ | ❌ | ✅ | ✅ |
| getUserMedia | ✅ | ✅ | ✅ | ✅ |

## Integration with Feedback Recorder

The voice pipeline is fully integrated into the main Feedback Recorder app:

1. **Screenshot + Voice**: Capture visual feedback with voice commentary
2. **Session Management**: Voice recordings are part of feedback sessions
3. **Export Options**: Transcriptions included in exported session data
4. **Settings Integration**: Voice settings accessible through main settings

## Future Enhancements

### Planned Features
- **Real-time Streaming**: Live transcription during recording
- **Speaker Identification**: Multi-speaker recognition
- **Noise Reduction**: Advanced audio filtering
- **Custom Vocabularies**: Domain-specific word recognition
- **Batch Processing**: Process multiple recordings simultaneously

### Experimental Features
- **Emotion Detection**: Analyze sentiment in voice recordings
- **Language Auto-detection**: Automatic language switching
- **Voice Commands**: Control app with voice commands
- **Offline Transcription**: Local speech recognition models

## Troubleshooting

### Common Problems

1. **No audio detected**
   - Check microphone permissions
   - Verify audio input device is working
   - Adjust VAD sensitivity

2. **Poor transcription quality**
   - Try different transcription service
   - Check API key configuration
   - Improve recording environment (reduce noise)

3. **Browser compatibility issues**
   - Use latest browser version
   - Enable necessary permissions
   - Check for browser-specific limitations

### Debug Mode
Enable detailed logging:
```javascript
const pipeline = new VoicePipeline({
    debug: true,  // Enable console logging
    // ... other options
});
```

## Contributing

The voice pipeline is modular and extensible:

1. **Adding New Services**: Implement in `transcription-services.js`
2. **UI Enhancements**: Modify `recording.html` and styles
3. **Audio Processing**: Extend `voice-pipeline.js`
4. **Configuration**: Add options to `voice-config.js`

## License

This voice pipeline is part of the Feedback Recorder project and follows the same license terms.