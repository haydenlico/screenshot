const fs = require('fs').promises;
const path = require('path');

class JsonExporter {
    async export(sessionData, options = {}) {
        const output = {
            format: 'json',
            version: '1.0.0',
            exportedAt: new Date().toISOString(),
            session: {
                id: sessionData.id || this.generateSessionId(),
                timestamp: sessionData.timestamp,
                title: sessionData.title || `Feedback Session ${new Date().toLocaleDateString()}`,
                description: sessionData.description || '',
                items: await this.processItems(sessionData.items || []),
                analytics: sessionData.analytics || {},
                metadata: sessionData.metadata || {}
            },
            exportOptions: options
        };
        
        // Add template data if specified
        if (sessionData.template) {
            output.template = {
                name: sessionData.template,
                data: sessionData.templateData
            };
        }
        
        if (options.pretty !== false) {
            return {
                data: JSON.stringify(output, null, 2),
                filename: options.filename || `feedback-session-${Date.now()}.json`,
                mimeType: 'application/json'
            };
        }
        
        return {
            data: JSON.stringify(output),
            filename: options.filename || `feedback-session-${Date.now()}.json`,
            mimeType: 'application/json'
        };
    }
    
    async processItems(items) {
        return Promise.all(items.map(async (item) => {
            const processedItem = {
                id: item.id || this.generateItemId(),
                timestamp: item.timestamp,
                type: item.type || 'feedback',
                screenshot: item.screenshot ? {
                    filename: item.screenshot,
                    path: item.screenshotPath || null,
                    size: await this.getImageSize(item.screenshotPath),
                    optimized: item.optimizedScreenshot || null
                } : null,
                voice: item.voiceText ? {
                    text: item.voiceText,
                    duration: item.voiceDuration || null,
                    confidence: item.voiceConfidence || null,
                    language: item.voiceLanguage || 'en'
                } : null,
                notes: item.notes || '',
                tags: item.tags || [],
                priority: item.priority || 'medium',
                category: item.category || 'general',
                status: item.status || 'open'
            };
            
            return processedItem;
        }));
    }
    
    async getImageSize(imagePath) {
        if (!imagePath) return null;
        
        try {
            const stats = await fs.stat(imagePath);
            return {
                bytes: stats.size,
                readable: this.formatFileSize(stats.size)
            };
        } catch (error) {
            return null;
        }
    }
    
    formatFileSize(bytes) {
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        if (bytes === 0) return '0 Bytes';
        
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    }
    
    generateSessionId() {
        return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    
    generateItemId() {
        return `item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
}

module.exports = JsonExporter;