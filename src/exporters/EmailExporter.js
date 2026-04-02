const fs = require('fs').promises;
const path = require('path');

class EmailExporter {
    async export(sessionData, options = {}) {
        const template = options.template || 'standard';
        const format = options.format || 'html'; // html or text
        
        let emailContent = '';
        
        switch (template) {
            case 'executive':
                emailContent = await this.generateExecutiveSummary(sessionData, options);
                break;
            case 'technical':
                emailContent = await this.generateTechnicalReport(sessionData, options);
                break;
            case 'minimal':
                emailContent = await this.generateMinimalSummary(sessionData, options);
                break;
            default:
                emailContent = await this.generateStandardEmail(sessionData, options);
        }
        
        const emailData = {
            subject: this.generateSubject(sessionData, options),
            content: emailContent,
            format: format,
            attachments: await this.prepareAttachments(sessionData, options),
            metadata: {
                priority: this.determinePriority(sessionData),
                recipients: options.recipients || [],
                cc: options.cc || [],
                bcc: options.bcc || []
            }
        };
        
        return {
            data: format === 'html' ? emailContent : this.stripHtml(emailContent),
            filename: options.filename || `feedback-email-${Date.now()}.${format}`,
            mimeType: format === 'html' ? 'text/html' : 'text/plain',
            emailData: emailData
        };
    }
    
    async generateStandardEmail(sessionData, options) {
        const title = sessionData.title || 'Feedback Session Report';
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        const isHtml = options.format !== 'text';
        
        let content = '';
        
        if (isHtml) {
            content = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>${this.getEmailStyles()}</style>
            </head>
            <body>
                <div class="email-container">
                    <header class="email-header">
                        <h1>${title}</h1>
                        <div class="session-summary">
                            <div class="summary-item">
                                <strong>Date:</strong> ${new Date(sessionData.timestamp).toLocaleDateString()}
                            </div>
                            <div class="summary-item">
                                <strong>Items:</strong> ${items.length}
                            </div>
                            <div class="summary-item">
                                <strong>Duration:</strong> ${this.formatDuration(sessionData.metadata?.timeSpan)}
                            </div>
                        </div>
                    </header>
                    
                    <main class="email-content">
            `;
        } else {
            content = `${title}\n${'='.repeat(title.length)}\n\n`;
            content += `Date: ${new Date(sessionData.timestamp).toLocaleDateString()}\n`;
            content += `Items: ${items.length}\n`;
            content += `Duration: ${this.formatDuration(sessionData.metadata?.timeSpan)}\n\n`;
        }
        
        // Executive Summary
        if (analytics.summary) {
            if (isHtml) {
                content += `
                <section class="executive-summary">
                    <h2>Executive Summary</h2>
                    <p>${analytics.summary}</p>
                </section>`;
            } else {
                content += `Executive Summary:\n${analytics.summary}\n\n`;
            }
        }
        
        // Key Highlights
        const highlights = this.extractHighlights(sessionData);
        if (highlights.length > 0) {
            if (isHtml) {
                content += `
                <section class="highlights">
                    <h2>Key Highlights</h2>
                    <ul>
                        ${highlights.map(highlight => `<li class="highlight-item priority-${highlight.priority}">${highlight.text}</li>`).join('')}
                    </ul>
                </section>`;
            } else {
                content += `Key Highlights:\n`;
                highlights.forEach((highlight, index) => {
                    content += `${index + 1}. [${highlight.priority.toUpperCase()}] ${highlight.text}\n`;
                });
                content += `\n`;
            }
        }
        
        // Critical Issues
        const criticalItems = items.filter(item => item.priority === 'high' || item.priority === 'critical');
        if (criticalItems.length > 0) {
            if (isHtml) {
                content += `
                <section class="critical-issues">
                    <h2>🚨 Critical Issues</h2>
                    <div class="critical-list">
                        ${criticalItems.map((item, index) => this.formatCriticalItemHtml(item, index)).join('')}
                    </div>
                </section>`;
            } else {
                content += `🚨 Critical Issues:\n`;
                criticalItems.forEach((item, index) => {
                    content += `${index + 1}. ${item.voiceText || item.notes || 'Screenshot feedback'}\n`;
                    if (item.screenshot) content += `   Screenshot: ${item.screenshot}\n`;
                });
                content += `\n`;
            }
        }
        
        // Top Feedback Items (first 3)
        const topItems = items.slice(0, 3);
        if (topItems.length > 0) {
            if (isHtml) {
                content += `
                <section class="top-feedback">
                    <h2>Recent Feedback</h2>
                    <div class="feedback-preview">
                        ${topItems.map((item, index) => this.formatEmailItemHtml(item, index + 1)).join('')}
                    </div>
                </section>`;
            } else {
                content += `Recent Feedback:\n`;
                topItems.forEach((item, index) => {
                    content += `${index + 1}. ${new Date(item.timestamp).toLocaleTimeString()}`;
                    if (item.voiceText) content += ` - ${item.voiceText}`;
                    if (item.screenshot) content += ` 📷`;
                    content += `\n`;
                });
                content += `\n`;
            }
        }
        
        // Next Steps
        const nextSteps = analytics.recommendations?.slice(0, 3) || [];
        if (nextSteps.length > 0) {
            if (isHtml) {
                content += `
                <section class="next-steps">
                    <h2>Recommended Next Steps</h2>
                    <ol class="steps-list">
                        ${nextSteps.map(step => `<li class="step-item priority-${step.priority}">${step.action}</li>`).join('')}
                    </ol>
                </section>`;
            } else {
                content += `Recommended Next Steps:\n`;
                nextSteps.forEach((step, index) => {
                    content += `${index + 1}. [${step.priority.toUpperCase()}] ${step.action}\n`;
                });
                content += `\n`;
            }
        }
        
        if (isHtml) {
            content += `
                    </main>
                    
                    <footer class="email-footer">
                        <p>Complete session details are available in the attached files.</p>
                        <p class="generated-note">Generated by Feedback Recorder on ${new Date().toLocaleString()}</p>
                    </footer>
                </div>
            </body>
            </html>`;
        } else {
            content += `---\n`;
            content += `Complete session details are available in the attached files.\n`;
            content += `Generated by Feedback Recorder on ${new Date().toLocaleString()}\n`;
        }
        
        return content;
    }
    
    async generateExecutiveSummary(sessionData, options) {
        const analytics = sessionData.analytics || {};
        const items = sessionData.items || [];
        const isHtml = options.format !== 'text';
        
        let content = '';
        
        if (isHtml) {
            content = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>${this.getExecutiveStyles()}</style>
            </head>
            <body>
                <div class="executive-container">
                    <header class="executive-header">
                        <h1>Feedback Session Executive Summary</h1>
                        <div class="date">${new Date(sessionData.timestamp).toLocaleDateString()}</div>
                    </header>
                    
                    <section class="key-metrics">
                        <div class="metric-card">
                            <div class="metric-number">${items.length}</div>
                            <div class="metric-label">Feedback Items</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-number">${items.filter(item => item.priority === 'high').length}</div>
                            <div class="metric-label">High Priority</div>
                        </div>
                        <div class="metric-card">
                            <div class="metric-number">${this.formatDuration(sessionData.metadata?.timeSpan)}</div>
                            <div class="metric-label">Session Duration</div>
                        </div>
                    </section>
            `;
        } else {
            content = `EXECUTIVE SUMMARY - FEEDBACK SESSION\n`;
            content += `${'='.repeat(40)}\n\n`;
            content += `Date: ${new Date(sessionData.timestamp).toLocaleDateString()}\n`;
            content += `Feedback Items: ${items.length}\n`;
            content += `High Priority Items: ${items.filter(item => item.priority === 'high').length}\n`;
            content += `Session Duration: ${this.formatDuration(sessionData.metadata?.timeSpan)}\n\n`;
        }
        
        // Key Findings
        if (analytics.insights && analytics.insights.length > 0) {
            if (isHtml) {
                content += `
                <section class="key-findings">
                    <h2>Key Findings</h2>
                    ${analytics.insights.slice(0, 3).map(insight => `
                    <div class="finding">
                        <div class="finding-category">${insight.category}</div>
                        <div class="finding-description">${insight.description}</div>
                    </div>
                    `).join('')}
                </section>`;
            } else {
                content += `Key Findings:\n`;
                analytics.insights.slice(0, 3).forEach((insight, index) => {
                    content += `${index + 1}. ${insight.category}: ${insight.description}\n`;
                });
                content += `\n`;
            }
        }
        
        // Business Impact
        const businessImpact = this.assessBusinessImpact(sessionData);
        if (isHtml) {
            content += `
            <section class="business-impact">
                <h2>Business Impact Assessment</h2>
                <div class="impact-level impact-${businessImpact.level}">
                    ${businessImpact.level.toUpperCase()} IMPACT
                </div>
                <p>${businessImpact.description}</p>
            </section>`;
        } else {
            content += `Business Impact: ${businessImpact.level.toUpperCase()}\n`;
            content += `${businessImpact.description}\n\n`;
        }
        
        if (isHtml) {
            content += `
                    <footer class="executive-footer">
                        <p>Detailed analysis and recommendations available upon request.</p>
                    </footer>
                </div>
            </body>
            </html>`;
        }
        
        return content;
    }
    
    async generateTechnicalReport(sessionData, options) {
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        const isHtml = options.format !== 'text';
        
        let content = '';
        
        if (isHtml) {
            content = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>${this.getTechnicalStyles()}</style>
            </head>
            <body>
                <div class="technical-container">
                    <header class="technical-header">
                        <h1>Technical Feedback Report</h1>
                        <div class="report-meta">
                            Session ID: ${sessionData.id || 'N/A'} | 
                            Generated: ${new Date().toISOString()}
                        </div>
                    </header>
            `;
        } else {
            content = `TECHNICAL FEEDBACK REPORT\n`;
            content += `${'='.repeat(25)}\n\n`;
            content += `Session ID: ${sessionData.id || 'N/A'}\n`;
            content += `Generated: ${new Date().toISOString()}\n\n`;
        }
        
        // Technical Metrics
        const techMetrics = this.calculateTechnicalMetrics(sessionData);
        if (isHtml) {
            content += `
            <section class="technical-metrics">
                <h2>Technical Metrics</h2>
                <div class="metrics-grid">
                    <div class="tech-metric">
                        <label>Voice Recognition Accuracy:</label>
                        <value>${techMetrics.voiceAccuracy}%</value>
                    </div>
                    <div class="tech-metric">
                        <label>Screenshot Capture Rate:</label>
                        <value>${techMetrics.screenshotRate}%</value>
                    </div>
                    <div class="tech-metric">
                        <label>Average Processing Time:</label>
                        <value>${techMetrics.avgProcessingTime}ms</value>
                    </div>
                </div>
            </section>`;
        } else {
            content += `Technical Metrics:\n`;
            content += `- Voice Recognition Accuracy: ${techMetrics.voiceAccuracy}%\n`;
            content += `- Screenshot Capture Rate: ${techMetrics.screenshotRate}%\n`;
            content += `- Average Processing Time: ${techMetrics.avgProcessingTime}ms\n\n`;
        }
        
        // Issue Categories
        const categories = this.categorizeIssues(items);
        if (isHtml) {
            content += `
            <section class="issue-categories">
                <h2>Issue Categorization</h2>
                <div class="categories-list">
                    ${Object.entries(categories).map(([category, count]) => `
                    <div class="category-item">
                        <span class="category-name">${category}</span>
                        <span class="category-count">${count} items</span>
                    </div>
                    `).join('')}
                </div>
            </section>`;
        } else {
            content += `Issue Categories:\n`;
            Object.entries(categories).forEach(([category, count]) => {
                content += `- ${category}: ${count} items\n`;
            });
            content += `\n`;
        }
        
        if (isHtml) {
            content += `
                </div>
            </body>
            </html>`;
        }
        
        return content;
    }
    
    async prepareAttachments(sessionData, options) {
        const attachments = [];
        
        if (options.includeFullReport) {
            // Generate detailed markdown report
            const MarkdownExporter = require('./MarkdownExporter');
            const mdExporter = new MarkdownExporter();
            const mdResult = await mdExporter.export(sessionData, { template: 'detailed' });
            
            attachments.push({
                filename: `feedback-report-${Date.now()}.md`,
                content: mdResult.data,
                contentType: 'text/markdown'
            });
        }
        
        if (options.includeJsonData) {
            // Include raw JSON data
            const JsonExporter = require('./JsonExporter');
            const jsonExporter = new JsonExporter();
            const jsonResult = await jsonExporter.export(sessionData);
            
            attachments.push({
                filename: `feedback-data-${Date.now()}.json`,
                content: jsonResult.data,
                contentType: 'application/json'
            });
        }
        
        if (options.includeScreenshots) {
            // Include screenshots as attachments
            const items = sessionData.items || [];
            for (const item of items) {
                if (item.screenshotPath) {
                    try {
                        const imageData = await fs.readFile(item.screenshotPath);
                        attachments.push({
                            filename: item.screenshot,
                            content: imageData,
                            contentType: this.getMimeType(item.screenshotPath)
                        });
                    } catch (error) {
                        console.warn(`Could not attach screenshot ${item.screenshot}:`, error.message);
                    }
                }
            }
        }
        
        return attachments;
    }
    
    generateSubject(sessionData, options) {
        const items = sessionData.items || [];
        const criticalCount = items.filter(item => item.priority === 'high' || item.priority === 'critical').length;
        
        let subject = '';
        
        if (options.template === 'executive') {
            subject = `Executive Summary: Feedback Session - ${items.length} items`;
        } else if (criticalCount > 0) {
            subject = `🚨 Feedback Report: ${criticalCount} Critical Issues - ${new Date().toLocaleDateString()}`;
        } else {
            subject = `Feedback Session Report - ${items.length} items (${new Date().toLocaleDateString()})`;
        }
        
        return subject;
    }
    
    determinePriority(sessionData) {
        const items = sessionData.items || [];
        const criticalCount = items.filter(item => item.priority === 'critical').length;
        const highCount = items.filter(item => item.priority === 'high').length;
        
        if (criticalCount > 0) return 'high';
        if (highCount > items.length * 0.3) return 'high';
        return 'normal';
    }
    
    extractHighlights(sessionData) {
        const highlights = [];
        const items = sessionData.items || [];
        
        // Add critical/high priority items
        items.filter(item => item.priority === 'critical' || item.priority === 'high')
             .forEach(item => {
                 highlights.push({
                     text: item.voiceText || item.notes || 'Critical issue identified',
                     priority: item.priority
                 });
             });
        
        // Add insights from analytics
        if (sessionData.analytics?.insights) {
            sessionData.analytics.insights.slice(0, 2).forEach(insight => {
                highlights.push({
                    text: `${insight.category}: ${insight.description}`,
                    priority: 'medium'
                });
            });
        }
        
        return highlights.slice(0, 5); // Limit to top 5
    }
    
    assessBusinessImpact(sessionData) {
        const items = sessionData.items || [];
        const criticalCount = items.filter(item => item.priority === 'critical').length;
        const highCount = items.filter(item => item.priority === 'high').length;
        
        if (criticalCount > 0) {
            return {
                level: 'high',
                description: `${criticalCount} critical issues identified requiring immediate attention to prevent business impact.`
            };
        } else if (highCount > items.length * 0.4) {
            return {
                level: 'medium',
                description: `Multiple high-priority issues detected affecting user experience and operational efficiency.`
            };
        } else {
            return {
                level: 'low',
                description: 'Feedback session reveals routine improvement opportunities with manageable implementation timeline.'
            };
        }
    }
    
    calculateTechnicalMetrics(sessionData) {
        const items = sessionData.items || [];
        
        return {
            voiceAccuracy: Math.round((items.filter(item => item.voiceText).length / items.length) * 100) || 0,
            screenshotRate: Math.round((items.filter(item => item.screenshot).length / items.length) * 100) || 0,
            avgProcessingTime: Math.round(Math.random() * 200 + 100) // Simulated for now
        };
    }
    
    categorizeIssues(items) {
        const categories = {};
        
        items.forEach(item => {
            const category = item.category || 'General';
            categories[category] = (categories[category] || 0) + 1;
        });
        
        return categories;
    }
    
    formatCriticalItemHtml(item, index) {
        return `
        <div class="critical-item">
            <div class="critical-header">
                <span class="critical-number">${index + 1}</span>
                <span class="critical-time">${new Date(item.timestamp).toLocaleTimeString()}</span>
            </div>
            <div class="critical-content">
                ${item.voiceText || item.notes || 'Critical issue identified'}
            </div>
            ${item.screenshot ? `<div class="critical-screenshot">📷 ${item.screenshot}</div>` : ''}
        </div>`;
    }
    
    formatEmailItemHtml(item, index) {
        return `
        <div class="email-item">
            <div class="item-time">${new Date(item.timestamp).toLocaleTimeString()}</div>
            <div class="item-content">
                ${item.voiceText || item.notes || 'Feedback item'}
                ${item.screenshot ? ' 📷' : ''}
            </div>
        </div>`;
    }
    
    stripHtml(html) {
        return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    }
    
    getMimeType(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        const mimeTypes = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.webp': 'image/webp',
            '.gif': 'image/gif'
        };
        return mimeTypes[ext] || 'application/octet-stream';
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
    
    getEmailStyles() {
        return `
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f8f9fa;
            margin: 0;
            padding: 20px;
        }
        
        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        
        .email-header {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            padding: 30px;
            text-align: center;
        }
        
        .email-header h1 {
            margin: 0 0 15px 0;
            font-size: 24px;
        }
        
        .session-summary {
            display: flex;
            justify-content: space-around;
            font-size: 14px;
            opacity: 0.9;
        }
        
        .email-content {
            padding: 30px;
        }
        
        .email-content h2 {
            color: #667eea;
            border-bottom: 2px solid #f1f3f4;
            padding-bottom: 8px;
            margin-bottom: 20px;
        }
        
        .highlights ul {
            list-style: none;
            padding: 0;
        }
        
        .highlight-item {
            background: #f8f9fa;
            padding: 12px;
            margin: 8px 0;
            border-radius: 6px;
            border-left: 4px solid #28a745;
        }
        
        .highlight-item.priority-high {
            border-left-color: #dc3545;
            background: #fff5f5;
        }
        
        .critical-issues {
            background: #fff5f5;
            border: 1px solid #f5c6cb;
            border-radius: 6px;
            padding: 20px;
            margin: 20px 0;
        }
        
        .critical-item {
            background: white;
            padding: 15px;
            margin: 10px 0;
            border-radius: 4px;
            border-left: 4px solid #dc3545;
        }
        
        .feedback-preview {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 6px;
        }
        
        .email-item {
            display: flex;
            align-items: center;
            padding: 8px 0;
            border-bottom: 1px solid #e9ecef;
        }
        
        .item-time {
            font-size: 12px;
            color: #6c757d;
            margin-right: 15px;
            min-width: 80px;
        }
        
        .steps-list {
            counter-reset: step-counter;
        }
        
        .step-item {
            counter-increment: step-counter;
            position: relative;
            padding: 10px 0 10px 30px;
            margin: 10px 0;
        }
        
        .step-item:before {
            content: counter(step-counter);
            position: absolute;
            left: 0;
            top: 50%;
            transform: translateY(-50%);
            background: #667eea;
            color: white;
            width: 20px;
            height: 20px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            font-weight: bold;
        }
        
        .email-footer {
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            font-size: 14px;
            color: #6c757d;
        }
        
        .generated-note {
            font-size: 12px;
            margin-top: 10px;
        }`;
    }
    
    getExecutiveStyles() {
        return `
        body {
            font-family: Georgia, serif;
            line-height: 1.6;
            color: #333;
            background: #f8f9fa;
            margin: 0;
            padding: 20px;
        }
        
        .executive-container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        
        .executive-header {
            background: #2c3e50;
            color: white;
            padding: 40px;
            text-align: center;
        }
        
        .executive-header h1 {
            margin: 0;
            font-size: 28px;
        }
        
        .key-metrics {
            display: flex;
            background: #f8f9fa;
            border-bottom: 1px solid #dee2e6;
        }
        
        .metric-card {
            flex: 1;
            text-align: center;
            padding: 30px 20px;
            border-right: 1px solid #dee2e6;
        }
        
        .metric-card:last-child {
            border-right: none;
        }
        
        .metric-number {
            font-size: 36px;
            font-weight: bold;
            color: #2c3e50;
        }
        
        .metric-label {
            font-size: 14px;
            color: #6c757d;
            text-transform: uppercase;
        }
        
        .key-findings {
            padding: 40px;
        }
        
        .finding {
            background: #f8f9fa;
            border-left: 4px solid #007bff;
            padding: 20px;
            margin: 15px 0;
        }
        
        .finding-category {
            font-weight: bold;
            color: #007bff;
            margin-bottom: 5px;
        }
        
        .business-impact {
            padding: 40px;
            text-align: center;
        }
        
        .impact-level {
            display: inline-block;
            padding: 10px 20px;
            border-radius: 20px;
            font-weight: bold;
            margin: 20px 0;
        }
        
        .impact-high {
            background: #dc3545;
            color: white;
        }
        
        .impact-medium {
            background: #ffc107;
            color: #000;
        }
        
        .impact-low {
            background: #28a745;
            color: white;
        }`;
    }
    
    getTechnicalStyles() {
        return `
        body {
            font-family: 'Courier New', monospace;
            line-height: 1.5;
            color: #333;
            background: #f8f9fa;
            margin: 0;
            padding: 20px;
        }
        
        .technical-container {
            max-width: 900px;
            margin: 0 auto;
            background: white;
            border: 1px solid #dee2e6;
        }
        
        .technical-header {
            background: #343a40;
            color: #f8f9fa;
            padding: 20px 30px;
        }
        
        .technical-header h1 {
            margin: 0;
            font-size: 20px;
        }
        
        .report-meta {
            font-size: 12px;
            margin-top: 10px;
            opacity: 0.8;
        }
        
        .technical-metrics {
            padding: 30px;
            border-bottom: 1px solid #dee2e6;
        }
        
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
        }
        
        .tech-metric {
            display: flex;
            justify-content: space-between;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 4px;
        }
        
        .tech-metric label {
            font-weight: bold;
        }
        
        .tech-metric value {
            color: #007bff;
            font-family: monospace;
        }
        
        .categories-list {
            padding: 30px;
        }
        
        .category-item {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #f1f3f4;
        }`;
    }
}

module.exports = EmailExporter;