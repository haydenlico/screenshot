const fs = require('fs').promises;
const path = require('path');

class PdfExporter {
    constructor() {
        this.puppeteer = null;
        this.htmlExporter = require('./HtmlExporter');
    }
    
    async export(sessionData, options = {}) {
        try {
            // Generate HTML first
            const htmlExporter = new this.htmlExporter();
            const htmlResult = await htmlExporter.export(sessionData, {
                ...options,
                template: 'report',
                embedImages: true
            });
            
            // Convert HTML to PDF
            const pdfBuffer = await this.htmlToPdf(htmlResult.data, options);
            
            return {
                data: pdfBuffer,
                filename: options.filename || `feedback-session-${Date.now()}.pdf`,
                mimeType: 'application/pdf',
                size: pdfBuffer.length
            };
        } catch (error) {
            console.error('PDF Export Error:', error);
            
            // Fallback: Generate a simple text-based PDF
            return this.generateFallbackPdf(sessionData, options);
        }
    }
    
    async htmlToPdf(html, options = {}) {
        // Try to use puppeteer if available
        try {
            if (!this.puppeteer) {
                this.puppeteer = require('puppeteer');
            }
            
            const browser = await this.puppeteer.launch({
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox']
            });
            
            const page = await browser.newPage();
            await page.setContent(html, { waitUntil: 'networkidle0' });
            
            const pdfOptions = {
                format: options.format || 'A4',
                margin: {
                    top: '20mm',
                    right: '20mm',
                    bottom: '20mm',
                    left: '20mm'
                },
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: `<div style="font-size: 10px; width: 100%; text-align: center;">
                    <span class="title"></span>
                </div>`,
                footerTemplate: `<div style="font-size: 10px; width: 100%; text-align: center;">
                    Page <span class="pageNumber"></span> of <span class="totalPages"></span>
                </div>`
            };
            
            const pdfBuffer = await page.pdf(pdfOptions);
            await browser.close();
            
            return pdfBuffer;
        } catch (error) {
            console.warn('Puppeteer not available, using fallback PDF generation');
            throw error;
        }
    }
    
    async generateFallbackPdf(sessionData, options) {
        // Simple text-based PDF generation without external dependencies
        const title = sessionData.title || `Feedback Session - ${new Date().toLocaleDateString()}`;
        const items = sessionData.items || [];
        
        // Generate basic PDF content as text
        let content = this.generatePdfText(sessionData);
        
        // Create a simple PDF structure
        const pdfContent = this.createSimplePdf(content, title);
        
        return {
            data: Buffer.from(pdfContent),
            filename: options.filename || `feedback-session-${Date.now()}.txt`,
            mimeType: 'text/plain',
            note: 'Generated as text file - install puppeteer for proper PDF export'
        };
    }
    
    generatePdfText(sessionData) {
        const title = sessionData.title || `Feedback Session - ${new Date().toLocaleDateString()}`;
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        
        let text = `${title}\n`;
        text += `${'='.repeat(title.length)}\n\n`;
        
        // Session metadata
        text += `Session Information:\n`;
        text += `- Date: ${new Date(sessionData.timestamp).toLocaleString()}\n`;
        text += `- Total Items: ${items.length}\n`;
        text += `- Duration: ${this.formatDuration(sessionData.metadata?.timeSpan)}\n`;
        text += `- Screenshots: ${items.filter(item => item.screenshot).length}\n`;
        text += `- Voice Notes: ${items.filter(item => item.voiceText).length}\n\n`;
        
        if (sessionData.description) {
            text += `Description:\n${sessionData.description}\n\n`;
        }
        
        // Executive Summary
        if (analytics.summary) {
            text += `Executive Summary:\n`;
            text += `${'-'.repeat(17)}\n`;
            text += `${analytics.summary}\n\n`;
        }
        
        // Key Insights
        if (analytics.insights && analytics.insights.length > 0) {
            text += `Key Insights:\n`;
            text += `${'-'.repeat(13)}\n`;
            analytics.insights.forEach((insight, index) => {
                text += `${index + 1}. ${insight.category}: ${insight.description}\n`;
            });
            text += `\n`;
        }
        
        // Feedback Items
        text += `Detailed Feedback:\n`;
        text += `${'-'.repeat(18)}\n\n`;
        
        items.forEach((item, index) => {
            text += `Item ${index + 1} - ${new Date(item.timestamp).toLocaleString()}\n`;
            text += `${'-'.repeat(50)}\n`;
            
            if (item.type) text += `Type: ${item.type}\n`;
            if (item.priority) text += `Priority: ${item.priority}\n`;
            if (item.category) text += `Category: ${item.category}\n`;
            if (item.tags && item.tags.length > 0) text += `Tags: ${item.tags.join(', ')}\n`;
            
            if (item.screenshot) {
                text += `Screenshot: ${item.screenshot}\n`;
            }
            
            if (item.voiceText) {
                text += `Voice Commentary:\n`;
                text += `"${item.voiceText}"\n`;
            }
            
            if (item.notes) {
                text += `Notes:\n`;
                text += `${item.notes}\n`;
            }
            
            text += `\n`;
        });
        
        // Recommendations
        if (analytics.recommendations && analytics.recommendations.length > 0) {
            text += `Recommended Actions:\n`;
            text += `${'-'.repeat(20)}\n`;
            analytics.recommendations.forEach((rec, index) => {
                text += `${index + 1}. [${rec.priority}] ${rec.action}\n`;
                if (rec.reasoning) {
                    text += `   Reasoning: ${rec.reasoning}\n`;
                }
            });
            text += `\n`;
        }
        
        // Analytics
        if (Object.keys(analytics).length > 0) {
            text += `Analytics:\n`;
            text += `${'-'.repeat(10)}\n`;
            
            if (analytics.wordCount) text += `- Word Count: ${analytics.wordCount}\n`;
            if (analytics.averageItemDuration) text += `- Average Item Duration: ${this.formatDuration(analytics.averageItemDuration)}\n`;
            if (analytics.sentimentScore !== undefined) text += `- Overall Sentiment: ${this.formatSentiment(analytics.sentimentScore)}\n`;
            if (analytics.topKeywords && analytics.topKeywords.length > 0) text += `- Top Keywords: ${analytics.topKeywords.join(', ')}\n`;
            
            text += `\n`;
        }
        
        text += `\n---\n`;
        text += `Report generated on ${new Date().toLocaleString()} by Feedback Recorder\n`;
        
        return text;
    }
    
    createSimplePdf(content, title) {
        // This is a placeholder for a simple PDF structure
        // In a real implementation, you'd use a PDF library like PDFKit
        return content;
    }
    
    async generateWithPuppeteer(sessionData, options) {
        const puppeteer = require('puppeteer');
        
        const browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        
        try {
            const page = await browser.newPage();
            
            // Generate optimized HTML for PDF
            const html = this.generatePdfHtml(sessionData, options);
            await page.setContent(html, { waitUntil: 'networkidle0' });
            
            // Configure PDF options
            const pdfOptions = {
                format: options.pageSize || 'A4',
                margin: {
                    top: options.marginTop || '20mm',
                    right: options.marginRight || '15mm',
                    bottom: options.marginBottom || '20mm',
                    left: options.marginLeft || '15mm'
                },
                printBackground: true,
                displayHeaderFooter: options.includeHeaderFooter !== false,
                headerTemplate: this.getHeaderTemplate(sessionData, options),
                footerTemplate: this.getFooterTemplate(sessionData, options),
                preferCSSPageSize: true
            };
            
            // Add custom CSS for PDF
            await page.addStyleTag({
                content: this.getPdfStyles()
            });
            
            const pdfBuffer = await page.pdf(pdfOptions);
            return pdfBuffer;
            
        } finally {
            await browser.close();
        }
    }
    
    generatePdfHtml(sessionData, options) {
        const title = sessionData.title || `Feedback Session - ${new Date().toLocaleDateString()}`;
        const items = sessionData.items || [];
        
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>${title}</title>
            <style>${this.getPdfStyles()}</style>
        </head>
        <body>
            <div class="pdf-container">
                <header class="pdf-header">
                    <h1>${title}</h1>
                    <div class="session-info">
                        <div>Date: ${new Date(sessionData.timestamp).toLocaleString()}</div>
                        <div>Items: ${items.length}</div>
                        <div>Duration: ${this.formatDuration(sessionData.metadata?.timeSpan)}</div>
                    </div>
                </header>
                
                ${sessionData.description ? `<section class="description">
                    <p>${sessionData.description}</p>
                </section>` : ''}
                
                ${this.generatePdfContent(sessionData, options)}
            </div>
        </body>
        </html>`;
    }
    
    generatePdfContent(sessionData, options) {
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        
        let content = '';
        
        // Executive Summary
        if (analytics.summary) {
            content += `
            <section class="executive-summary">
                <h2>Executive Summary</h2>
                <p>${analytics.summary}</p>
            </section>`;
        }
        
        // Key Insights
        if (analytics.insights && analytics.insights.length > 0) {
            content += `
            <section class="insights">
                <h2>Key Insights</h2>
                <ul>
                    ${analytics.insights.map(insight => 
                        `<li><strong>${insight.category}:</strong> ${insight.description}</li>`
                    ).join('')}
                </ul>
            </section>`;
        }
        
        // Feedback Items
        content += `<section class="feedback-items">
            <h2>Detailed Feedback</h2>`;
        
        items.forEach((item, index) => {
            content += `
            <div class="feedback-item ${index > 0 ? 'page-break-before' : ''}">
                <div class="item-header">
                    <h3>Feedback ${index + 1}</h3>
                    <span class="timestamp">${new Date(item.timestamp).toLocaleString()}</span>
                </div>
                
                ${item.priority ? `<div class="priority priority-${item.priority}">${item.priority}</div>` : ''}
                
                ${item.screenshot ? `
                <div class="screenshot-section">
                    <h4>Screenshot</h4>
                    <div class="screenshot-note">Screenshot: ${item.screenshot}</div>
                </div>` : ''}
                
                ${item.voiceText ? `
                <div class="voice-section">
                    <h4>Voice Commentary</h4>
                    <blockquote>"${item.voiceText}"</blockquote>
                </div>` : ''}
                
                ${item.notes ? `
                <div class="notes-section">
                    <h4>Notes</h4>
                    <p>${item.notes}</p>
                </div>` : ''}
                
                ${item.tags && item.tags.length > 0 ? `
                <div class="tags">
                    Tags: ${item.tags.map(tag => `<span class="tag">${tag}</span>`).join(', ')}
                </div>` : ''}
            </div>`;
        });
        
        content += '</section>';
        
        // Analytics
        if (Object.keys(analytics).length > 0) {
            content += `
            <section class="analytics page-break-before">
                <h2>Analytics Summary</h2>
                <div class="analytics-grid">
                    ${analytics.wordCount ? `<div class="metric"><strong>Word Count:</strong> ${analytics.wordCount}</div>` : ''}
                    ${analytics.averageItemDuration ? `<div class="metric"><strong>Avg Duration:</strong> ${this.formatDuration(analytics.averageItemDuration)}</div>` : ''}
                    ${analytics.sentimentScore !== undefined ? `<div class="metric"><strong>Sentiment:</strong> ${this.formatSentiment(analytics.sentimentScore)}</div>` : ''}
                </div>
            </section>`;
        }
        
        return content;
    }
    
    getPdfStyles() {
        return `
        @page {
            size: A4;
            margin: 20mm 15mm;
        }
        
        * {
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            font-size: 11pt;
        }
        
        .pdf-container {
            max-width: 100%;
        }
        
        .pdf-header {
            text-align: center;
            border-bottom: 2px solid #007bff;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        
        .pdf-header h1 {
            color: #007bff;
            font-size: 24pt;
            margin: 0 0 15px 0;
        }
        
        .session-info {
            display: flex;
            justify-content: space-around;
            font-size: 10pt;
            color: #666;
        }
        
        h2 {
            color: #007bff;
            font-size: 16pt;
            margin: 25px 0 15px 0;
            border-bottom: 1px solid #dee2e6;
            padding-bottom: 5px;
        }
        
        h3 {
            color: #495057;
            font-size: 14pt;
            margin: 20px 0 10px 0;
        }
        
        h4 {
            color: #6c757d;
            font-size: 12pt;
            margin: 15px 0 8px 0;
        }
        
        .feedback-item {
            background: #f8f9fa;
            border: 1px solid #dee2e6;
            border-radius: 8px;
            padding: 20px;
            margin: 15px 0;
            break-inside: avoid;
        }
        
        .item-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }
        
        .timestamp {
            font-size: 9pt;
            color: #6c757d;
        }
        
        .priority {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 15px;
            font-size: 9pt;
            font-weight: bold;
            text-transform: uppercase;
            margin-bottom: 10px;
        }
        
        .priority-high {
            background: #dc3545;
            color: white;
        }
        
        .priority-medium {
            background: #ffc107;
            color: #000;
        }
        
        .priority-low {
            background: #28a745;
            color: white;
        }
        
        .screenshot-section, .voice-section, .notes-section {
            margin: 15px 0;
        }
        
        .screenshot-note {
            background: #e9ecef;
            padding: 10px;
            border-radius: 4px;
            font-style: italic;
            color: #6c757d;
        }
        
        blockquote {
            background: #f8f9fa;
            border-left: 4px solid #007bff;
            margin: 10px 0;
            padding: 10px 15px;
            font-style: italic;
        }
        
        .tags {
            margin-top: 10px;
            font-size: 9pt;
        }
        
        .tag {
            background: #007bff;
            color: white;
            padding: 2px 8px;
            border-radius: 10px;
            font-size: 8pt;
        }
        
        .analytics-grid {
            display: flex;
            flex-wrap: wrap;
            gap: 20px;
            margin-top: 15px;
        }
        
        .metric {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            border: 1px solid #dee2e6;
            flex: 1;
            min-width: 150px;
        }
        
        .page-break-before {
            page-break-before: always;
        }
        
        .page-break-after {
            page-break-after: always;
        }
        
        .no-break {
            break-inside: avoid;
        }
        
        ul {
            margin: 10px 0;
            padding-left: 20px;
        }
        
        li {
            margin: 5px 0;
        }
        
        .description {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            border-left: 4px solid #007bff;
        }`;
    }
    
    getHeaderTemplate(sessionData, options) {
        if (options.includeHeaderFooter === false) return '';
        
        return `
        <div style="font-size: 10px; width: 100%; text-align: center; padding: 10px 0; border-bottom: 1px solid #ccc;">
            <span style="color: #666;">${sessionData.title || 'Feedback Session Report'}</span>
        </div>`;
    }
    
    getFooterTemplate(sessionData, options) {
        if (options.includeHeaderFooter === false) return '';
        
        return `
        <div style="font-size: 9px; width: 100%; text-align: center; padding: 10px 0; border-top: 1px solid #ccc; color: #666;">
            <span>Generated on ${new Date().toLocaleDateString()} | Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>`;
    }
    
    formatDuration(ms) {
        if (!ms) return 'Unknown';
        
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        
        if (hours > 0) {
            return `${hours}h ${minutes % 60}m`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
        } else {
            return `${seconds}s`;
        }
    }
    
    formatSentiment(score) {
        if (score > 0.1) return 'Positive';
        if (score < -0.1) return 'Negative';
        return 'Neutral';
    }
}

module.exports = PdfExporter;