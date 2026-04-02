const fs = require('fs').promises;
const path = require('path');

class MarkdownExporter {
    async export(sessionData, options = {}) {
        const template = options.template || 'standard';
        let markdown = '';
        
        switch (template) {
            case 'ai-optimized':
                markdown = await this.generateAIOptimized(sessionData, options);
                break;
            case 'minimal':
                markdown = await this.generateMinimal(sessionData, options);
                break;
            case 'detailed':
                markdown = await this.generateDetailed(sessionData, options);
                break;
            default:
                markdown = await this.generateStandard(sessionData, options);
        }
        
        return {
            data: markdown,
            filename: options.filename || `feedback-session-${Date.now()}.md`,
            mimeType: 'text/markdown'
        };
    }
    
    async generateAIOptimized(sessionData, options) {
        const title = sessionData.title || `Feedback Session - ${new Date().toLocaleDateString()}`;
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        
        let markdown = `# ${title}\n\n`;
        
        // Add structured metadata for AI consumption
        markdown += `## Session Metadata\n`;
        markdown += `- **Session ID**: ${sessionData.id || 'N/A'}\n`;
        markdown += `- **Timestamp**: ${new Date(sessionData.timestamp).toISOString()}\n`;
        markdown += `- **Total Items**: ${items.length}\n`;
        markdown += `- **Duration**: ${this.formatDuration(sessionData.metadata?.timeSpan)}\n`;
        markdown += `- **Has Screenshots**: ${sessionData.metadata?.hasScreenshots ? 'Yes' : 'No'}\n`;
        markdown += `- **Has Voice Notes**: ${sessionData.metadata?.hasVoiceNotes ? 'Yes' : 'No'}\n`;
        markdown += `- **Export Format**: AI-Optimized Markdown\n\n`;
        
        // Add analytics summary
        if (analytics.summary) {
            markdown += `## AI Analysis Summary\n`;
            markdown += `${analytics.summary}\n\n`;
        }
        
        // Add key insights for AI
        if (analytics.insights && analytics.insights.length > 0) {
            markdown += `## Key Insights\n`;
            analytics.insights.forEach((insight, index) => {
                markdown += `${index + 1}. **${insight.category}**: ${insight.description}\n`;
            });
            markdown += `\n`;
        }
        
        // Group items by category for better AI understanding
        const categorizedItems = this.categorizeItems(items);
        
        for (const [category, categoryItems] of Object.entries(categorizedItems)) {
            markdown += `## ${category} (${categoryItems.length} items)\n\n`;
            
            categoryItems.forEach((item, index) => {
                markdown += `### Item ${index + 1}\n`;
                markdown += `- **Timestamp**: ${new Date(item.timestamp).toISOString()}\n`;
                markdown += `- **Type**: ${item.type || 'feedback'}\n`;
                if (item.priority) markdown += `- **Priority**: ${item.priority}\n`;
                if (item.tags && item.tags.length > 0) {
                    markdown += `- **Tags**: ${item.tags.join(', ')}\n`;
                }
                markdown += `\n`;
                
                if (item.screenshot) {
                    markdown += `**Screenshot**: ${item.screenshot}\n`;
                    if (options.embedImages && item.screenshotPath) {
                        markdown += `![Screenshot](${item.screenshotPath})\n`;
                    }
                    markdown += `\n`;
                }
                
                if (item.voiceText) {
                    markdown += `**Voice Commentary**:\n`;
                    markdown += `> ${item.voiceText}\n\n`;
                }
                
                if (item.notes) {
                    markdown += `**Notes**:\n`;
                    markdown += `${item.notes}\n\n`;
                }
                
                markdown += `---\n\n`;
            });
        }
        
        // Add actionable recommendations
        if (analytics.recommendations && analytics.recommendations.length > 0) {
            markdown += `## Recommended Actions\n`;
            analytics.recommendations.forEach((rec, index) => {
                markdown += `${index + 1}. **${rec.priority}**: ${rec.action}\n`;
                if (rec.reasoning) {
                    markdown += `   - *Reasoning*: ${rec.reasoning}\n`;
                }
            });
        }
        
        return markdown;
    }
    
    async generateStandard(sessionData, options) {
        const title = sessionData.title || `Feedback Session - ${new Date().toLocaleDateString()}`;
        const items = sessionData.items || [];
        
        let markdown = `# ${title}\n\n`;
        
        if (sessionData.description) {
            markdown += `${sessionData.description}\n\n`;
        }
        
        markdown += `**Session Details:**\n`;
        markdown += `- Date: ${new Date(sessionData.timestamp).toLocaleString()}\n`;
        markdown += `- Items: ${items.length}\n`;
        markdown += `- Duration: ${this.formatDuration(sessionData.metadata?.timeSpan)}\n\n`;
        
        markdown += `## Feedback Items\n\n`;
        
        items.forEach((item, index) => {
            markdown += `### ${index + 1}. ${new Date(item.timestamp).toLocaleTimeString()}\n\n`;
            
            if (item.screenshot) {
                markdown += `**Screenshot:** ${item.screenshot}\n`;
                if (options.embedImages && item.screenshotPath) {
                    markdown += `![Screenshot](${item.screenshotPath})\n`;
                }
                markdown += `\n`;
            }
            
            if (item.voiceText) {
                markdown += `**Voice Note:**\n> ${item.voiceText}\n\n`;
            }
            
            if (item.notes) {
                markdown += `**Notes:**\n${item.notes}\n\n`;
            }
            
            markdown += `---\n\n`;
        });
        
        return markdown;
    }
    
    async generateMinimal(sessionData, options) {
        const items = sessionData.items || [];
        let markdown = `# Quick Feedback\n\n`;
        
        items.forEach((item, index) => {
            const time = new Date(item.timestamp).toLocaleTimeString();
            markdown += `**${time}**`;
            
            if (item.voiceText) {
                markdown += `: ${item.voiceText}`;
            }
            
            if (item.notes) {
                markdown += ` - ${item.notes}`;
            }
            
            if (item.screenshot) {
                markdown += ` 📷`;
            }
            
            markdown += `\n\n`;
        });
        
        return markdown;
    }
    
    async generateDetailed(sessionData, options) {
        const markdown = await this.generateStandard(sessionData, options);
        const analytics = sessionData.analytics || {};
        
        let detailedMarkdown = markdown;
        
        // Add analytics section
        if (Object.keys(analytics).length > 0) {
            detailedMarkdown += `## Analytics\n\n`;
            
            if (analytics.wordCount) {
                detailedMarkdown += `- **Total Words**: ${analytics.wordCount}\n`;
            }
            
            if (analytics.averageItemDuration) {
                detailedMarkdown += `- **Average Item Duration**: ${this.formatDuration(analytics.averageItemDuration)}\n`;
            }
            
            if (analytics.topKeywords && analytics.topKeywords.length > 0) {
                detailedMarkdown += `- **Top Keywords**: ${analytics.topKeywords.join(', ')}\n`;
            }
            
            if (analytics.sentimentScore !== undefined) {
                detailedMarkdown += `- **Overall Sentiment**: ${this.formatSentiment(analytics.sentimentScore)}\n`;
            }
            
            detailedMarkdown += `\n`;
        }
        
        return detailedMarkdown;
    }
    
    categorizeItems(items) {
        const categories = {};
        
        items.forEach(item => {
            const category = item.category || 'General';
            if (!categories[category]) {
                categories[category] = [];
            }
            categories[category].push(item);
        });
        
        return categories;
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

module.exports = MarkdownExporter;