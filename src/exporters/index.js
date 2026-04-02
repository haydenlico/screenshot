const JsonExporter = require('./JsonExporter');
const MarkdownExporter = require('./MarkdownExporter');
const HtmlExporter = require('./HtmlExporter');
const PdfExporter = require('./PdfExporter');
const PerplexityExporter = require('./PerplexityExporter');
const EmailExporter = require('./EmailExporter');

class ExportManager {
    constructor() {
        this.exporters = {
            json: new JsonExporter(),
            markdown: new MarkdownExporter(),
            html: new HtmlExporter(),
            pdf: new PdfExporter(),
            perplexity: new PerplexityExporter(),
            email: new EmailExporter()
        };
        
        this.templates = require('./templates');
        this.analytics = require('./analytics');
    }
    
    async export(sessionData, format, options = {}) {
        const exporter = this.exporters[format];
        if (!exporter) {
            throw new Error(`Unknown export format: ${format}`);
        }
        
        // Add analytics data
        const enrichedData = await this.enrichWithAnalytics(sessionData);
        
        // Apply template if specified
        if (options.template) {
            enrichedData.template = options.template;
            enrichedData.templateData = this.templates.getTemplateData(options.template, enrichedData);
        }
        
        return await exporter.export(enrichedData, options);
    }
    
    async exportMultiple(sessionData, formats, options = {}) {
        const results = {};
        
        for (const format of formats) {
            try {
                results[format] = await this.export(sessionData, format, {
                    ...options,
                    filename: options.filename ? `${options.filename}.${format}` : undefined
                });
            } catch (error) {
                results[format] = { error: error.message };
            }
        }
        
        return results;
    }
    
    async enrichWithAnalytics(sessionData) {
        const analytics = await this.analytics.analyze(sessionData);
        
        return {
            ...sessionData,
            analytics: analytics,
            metadata: {
                exportedAt: new Date().toISOString(),
                version: '1.0.0',
                totalItems: sessionData.items?.length || 0,
                timeSpan: this.calculateTimeSpan(sessionData.items),
                hasScreenshots: sessionData.items?.some(item => item.screenshot),
                hasVoiceNotes: sessionData.items?.some(item => item.voiceText),
                hasWrittenNotes: sessionData.items?.some(item => item.notes)
            }
        };
    }
    
    calculateTimeSpan(items) {
        if (!items || items.length === 0) return 0;
        
        const timestamps = items.map(item => item.timestamp).sort();
        return timestamps[timestamps.length - 1] - timestamps[0];
    }
    
    getAvailableFormats() {
        return Object.keys(this.exporters);
    }
    
    getAvailableTemplates() {
        return this.templates.getAvailableTemplates();
    }
}

module.exports = ExportManager;