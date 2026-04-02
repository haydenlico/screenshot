const { ipcMain } = require('electron');
const ExportManager = require('./index');

class ExportInterface {
    constructor() {
        this.exportManager = new ExportManager();
        this.setupIPC();
    }
    
    setupIPC() {
        // Export single format
        ipcMain.handle('export-session', async (event, sessionData, format, options = {}) => {
            try {
                const result = await this.exportManager.export(sessionData, format, options);
                return { success: true, result };
            } catch (error) {
                return { success: false, error: error.message };
            }
        });
        
        // Export multiple formats
        ipcMain.handle('export-session-multiple', async (event, sessionData, formats, options = {}) => {
            try {
                const results = await this.exportManager.exportMultiple(sessionData, formats, options);
                return { success: true, results };
            } catch (error) {
                return { success: false, error: error.message };
            }
        });
        
        // Get available formats
        ipcMain.handle('get-export-formats', async () => {
            return this.exportManager.getAvailableFormats();
        });
        
        // Get available templates
        ipcMain.handle('get-export-templates', async () => {
            return this.exportManager.getAvailableTemplates();
        });
        
        // Export with AI optimization
        ipcMain.handle('export-for-ai', async (event, sessionData, aiType = 'perplexity', options = {}) => {
            try {
                let result;
                
                switch (aiType) {
                    case 'perplexity':
                        result = await this.exportManager.export(sessionData, 'perplexity', {
                            ...options,
                            embedImages: true,
                            optimizationLevel: 'high'
                        });
                        break;
                        
                    case 'claude':
                        result = await this.exportManager.export(sessionData, 'markdown', {
                            ...options,
                            template: 'claude',
                            embedImages: true
                        });
                        break;
                        
                    default:
                        result = await this.exportManager.export(sessionData, 'markdown', {
                            ...options,
                            template: 'ai-optimized',
                            embedImages: true
                        });
                }
                
                return { success: true, result };
            } catch (error) {
                return { success: false, error: error.message };
            }
        });
        
        // Email export
        ipcMain.handle('export-for-email', async (event, sessionData, emailOptions = {}) => {
            try {
                const result = await this.exportManager.export(sessionData, 'email', {
                    ...emailOptions,
                    includeFullReport: true,
                    includeScreenshots: false // Attachments instead
                });
                
                return { success: true, result };
            } catch (error) {
                return { success: false, error: error.message };
            }
        });
        
        // Quick export presets
        ipcMain.handle('export-quick', async (event, sessionData, preset) => {
            try {
                const presets = {
                    'share-team': {
                        formats: ['html', 'markdown'],
                        options: { template: 'team-share' }
                    },
                    'share-client': {
                        formats: ['pdf', 'html'],
                        options: { template: 'client-share' }
                    },
                    'bug-report': {
                        formats: ['markdown', 'json'],
                        options: { template: 'bug-report' }
                    },
                    'executive-summary': {
                        formats: ['email', 'pdf'],
                        options: { template: 'executive' }
                    },
                    'ai-analysis': {
                        formats: ['perplexity', 'markdown'],
                        options: { template: 'ai-optimized', embedImages: true }
                    }
                };
                
                const config = presets[preset];
                if (!config) {
                    throw new Error(`Unknown preset: ${preset}`);
                }
                
                const results = await this.exportManager.exportMultiple(
                    sessionData, 
                    config.formats, 
                    config.options
                );
                
                return { success: true, results };
            } catch (error) {
                return { success: false, error: error.message };
            }
        });
        
        // Get export preview
        ipcMain.handle('get-export-preview', async (event, sessionData, format, options = {}) => {
            try {
                // Generate preview with limited content
                const previewOptions = {
                    ...options,
                    preview: true,
                    maxItems: 3
                };
                
                const result = await this.exportManager.export(sessionData, format, previewOptions);
                
                // Truncate content for preview
                let previewContent = result.data;
                if (typeof previewContent === 'string' && previewContent.length > 2000) {
                    previewContent = previewContent.substring(0, 2000) + '...\n\n[Preview truncated - full export will contain all content]';
                }
                
                return { 
                    success: true, 
                    preview: {
                        ...result,
                        data: previewContent,
                        isPreview: true
                    }
                };
            } catch (error) {
                return { success: false, error: error.message };
            }
        });
        
        // Analytics-only export
        ipcMain.handle('export-analytics', async (event, sessionData) => {
            try {
                const analytics = require('./analytics');
                const analysisResult = await analytics.analyze(sessionData);
                
                return { success: true, analytics: analysisResult };
            } catch (error) {
                return { success: false, error: error.message };
            }
        });
    }
    
    // Helper method for renderer process
    getExportHelpers() {
        return {
            formats: this.exportManager.getAvailableFormats(),
            templates: this.exportManager.getAvailableTemplates(),
            presets: [
                { id: 'share-team', name: 'Share with Team', description: 'HTML + Markdown for team collaboration' },
                { id: 'share-client', name: 'Share with Client', description: 'Professional PDF + HTML report' },
                { id: 'bug-report', name: 'Bug Report', description: 'Structured Markdown + JSON for development' },
                { id: 'executive-summary', name: 'Executive Summary', description: 'High-level PDF + Email summary' },
                { id: 'ai-analysis', name: 'AI Analysis', description: 'Perplexity + Markdown optimized for AI' }
            ],
            aiTypes: ['perplexity', 'claude', 'gpt4', 'general']
        };
    }
}

module.exports = ExportInterface;