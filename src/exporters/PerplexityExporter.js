const fs = require('fs').promises;
const path = require('path');
const { optimizeImage } = require('../utils/imageOptimizer');

class PerplexityExporter {
    async export(sessionData, options = {}) {
        // Create Perplexity-optimized markdown with embedded images
        const optimizedData = await this.optimizeForPerplexity(sessionData, options);
        
        let markdown = this.generatePerplexityMarkdown(optimizedData, options);
        
        // Embed optimized images as base64 if requested
        if (options.embedImages) {
            markdown = await this.embedImages(markdown, optimizedData.items);
        }
        
        return {
            data: markdown,
            filename: options.filename || `perplexity-session-${Date.now()}.md`,
            mimeType: 'text/markdown',
            optimized: true,
            metadata: {
                format: 'perplexity-optimized',
                hasEmbeddedImages: options.embedImages,
                totalImages: optimizedData.items.filter(item => item.screenshot).length,
                optimizationLevel: options.optimizationLevel || 'standard'
            }
        };
    }
    
    async optimizeForPerplexity(sessionData, options) {
        const items = sessionData.items || [];
        const optimizationLevel = options.optimizationLevel || 'standard';
        
        // Optimize images for AI consumption
        const optimizedItems = await Promise.all(
            items.map(async (item) => {
                if (!item.screenshot || !item.screenshotPath) {
                    return item;
                }
                
                try {
                    const optimized = await optimizeImage(item.screenshotPath, {
                        maxWidth: this.getMaxWidth(optimizationLevel),
                        maxHeight: this.getMaxHeight(optimizationLevel),
                        quality: this.getQuality(optimizationLevel),
                        format: 'webp' // Better compression for AI
                    });
                    
                    return {
                        ...item,
                        optimizedScreenshot: optimized,
                        originalScreenshot: item.screenshot
                    };
                } catch (error) {
                    console.warn(`Failed to optimize image ${item.screenshot}:`, error);
                    return item;
                }
            })
        );
        
        return {
            ...sessionData,
            items: optimizedItems,
            optimization: {
                level: optimizationLevel,
                timestamp: new Date().toISOString(),
                totalImages: optimizedItems.filter(item => item.optimizedScreenshot).length
            }
        };
    }
    
    generatePerplexityMarkdown(sessionData, options) {
        const title = sessionData.title || `Feedback Analysis - ${new Date().toLocaleDateString()}`;
        let markdown = '';
        
        // Perplexity-optimized header with clear context
        markdown += `# ${title}\n\n`;
        markdown += `## Context for AI Analysis\n`;
        markdown += `This is a user feedback session containing screenshots and voice commentary. `;
        markdown += `Please analyze the visual elements, identify patterns, and provide actionable insights.\n\n`;
        
        // Executive Summary optimized for AI
        const analytics = sessionData.analytics || {};
        if (analytics.summary) {
            markdown += `## Executive Summary\n`;
            markdown += `${analytics.summary}\n\n`;
        }
        
        // Key Metrics for AI attention
        markdown += `## Session Metrics\n`;
        markdown += `- **Total Feedback Items**: ${sessionData.items?.length || 0}\n`;
        markdown += `- **Session Duration**: ${this.formatDuration(sessionData.metadata?.timeSpan)}\n`;
        markdown += `- **Screenshots**: ${sessionData.items?.filter(item => item.screenshot).length || 0}\n`;
        markdown += `- **Voice Comments**: ${sessionData.items?.filter(item => item.voiceText).length || 0}\n`;
        markdown += `- **Analysis Timestamp**: ${new Date().toISOString()}\n\n`;
        
        // Critical Issues (if any)
        const criticalItems = sessionData.items?.filter(item => item.priority === 'high' || item.priority === 'critical') || [];
        if (criticalItems.length > 0) {
            markdown += `## 🚨 Critical Issues Requiring Immediate Attention\n\n`;
            criticalItems.forEach((item, index) => {
                markdown += this.formatCriticalItem(item, index + 1);
            });
        }
        
        // Main Content - Optimized for visual analysis
        markdown += `## Detailed Feedback Analysis\n\n`;
        markdown += `*Instructions for AI: Please examine each screenshot carefully and correlate with voice/text feedback. `;
        markdown += `Look for UI/UX issues, user pain points, workflow problems, and improvement opportunities.*\n\n`;
        
        const items = sessionData.items || [];
        items.forEach((item, index) => {
            markdown += this.formatPerplexityItem(item, index + 1, options);
        });
        
        // AI-Specific Questions Section
        markdown += `## Questions for Analysis\n`;
        markdown += `Based on the feedback above, please consider:\n\n`;
        markdown += `1. **Visual Patterns**: What common UI/UX issues appear across screenshots?\n`;
        markdown += `2. **User Journey**: What does the feedback reveal about user workflows?\n`;
        markdown += `3. **Priority Issues**: Which problems should be addressed first?\n`;
        markdown += `4. **Improvement Opportunities**: What specific changes would resolve user concerns?\n`;
        markdown += `5. **User Sentiment**: What is the overall user satisfaction level?\n\n`;
        
        // Structured Data for AI Processing
        if (analytics.insights && analytics.insights.length > 0) {
            markdown += `## Preliminary Insights\n`;
            analytics.insights.forEach((insight, index) => {
                markdown += `### ${index + 1}. ${insight.category}\n`;
                markdown += `**Issue**: ${insight.description}\n`;
                if (insight.severity) markdown += `**Severity**: ${insight.severity}\n`;
                if (insight.recommendation) markdown += `**Recommendation**: ${insight.recommendation}\n`;
                markdown += `\n`;
            });
        }
        
        return markdown;
    }
    
    formatPerplexityItem(item, index, options) {
        let markdown = `### Item ${index}: ${new Date(item.timestamp).toLocaleString()}\n\n`;
        
        // Add metadata for AI context
        const metadata = [];
        if (item.type) metadata.push(`Type: ${item.type}`);
        if (item.priority) metadata.push(`Priority: ${item.priority}`);
        if (item.category) metadata.push(`Category: ${item.category}`);
        if (item.tags && item.tags.length > 0) metadata.push(`Tags: ${item.tags.join(', ')}`);
        
        if (metadata.length > 0) {
            markdown += `**Metadata**: ${metadata.join(' | ')}\n\n`;
        }
        
        // Screenshot with AI analysis prompt
        if (item.screenshot || item.optimizedScreenshot) {
            markdown += `#### 📸 Screenshot Analysis Required\n`;
            markdown += `**Filename**: ${item.originalScreenshot || item.screenshot}\n`;
            
            if (item.optimizedScreenshot) {
                markdown += `**Optimized**: ${item.optimizedScreenshot.filename} (${item.optimizedScreenshot.size})\n`;
            }
            
            markdown += `**AI Task**: Examine this screenshot for usability issues, visual problems, or user experience concerns.\n\n`;
            
            // Embed image reference
            const imagePath = item.optimizedScreenshot?.path || item.screenshotPath;
            if (imagePath && options.embedImages) {
                markdown += `![Feedback Screenshot](${imagePath})\n\n`;
            }
        }
        
        // Voice commentary with sentiment analysis request
        if (item.voiceText) {
            markdown += `#### 🎤 User Voice Commentary\n`;
            markdown += `> ${item.voiceText}\n\n`;
            markdown += `**AI Task**: Analyze sentiment, extract key issues, and identify actionable feedback.\n\n`;
        }
        
        // Written notes
        if (item.notes) {
            markdown += `#### 📝 Additional Notes\n`;
            markdown += `${item.notes}\n\n`;
        }
        
        // Analysis prompt for this specific item
        markdown += `#### 🤖 AI Analysis Prompt for Item ${index}\n`;
        markdown += `Please analyze this feedback item and provide:\n`;
        markdown += `- **Issue Description**: What problem is being reported?\n`;
        markdown += `- **Impact Assessment**: How severe is this issue?\n`;
        markdown += `- **Root Cause**: What might be causing this problem?\n`;
        markdown += `- **Recommended Solution**: How should this be addressed?\n\n`;
        
        markdown += `---\n\n`;
        
        return markdown;
    }
    
    formatCriticalItem(item, index) {
        let markdown = `### Critical Issue ${index}\n`;
        markdown += `**Timestamp**: ${new Date(item.timestamp).toLocaleString()}\n`;
        markdown += `**Priority**: ${item.priority}\n\n`;
        
        if (item.voiceText) {
            markdown += `**Issue Description**: ${item.voiceText}\n\n`;
        }
        
        if (item.screenshot) {
            markdown += `**Screenshot**: ${item.screenshot}\n`;
            if (item.screenshotPath) {
                markdown += `![Critical Issue](${item.screenshotPath})\n`;
            }
            markdown += `\n`;
        }
        
        return markdown;
    }
    
    async embedImages(markdown, items) {
        let processedMarkdown = markdown;
        
        for (const item of items) {
            if (item.optimizedScreenshot && item.optimizedScreenshot.path) {
                try {
                    const imageData = await fs.readFile(item.optimizedScreenshot.path);
                    const base64 = imageData.toString('base64');
                    const mimeType = this.getMimeType(item.optimizedScreenshot.path);
                    const dataUri = `data:${mimeType};base64,${base64}`;
                    
                    // Replace image references with embedded data
                    const imagePath = item.optimizedScreenshot.path;
                    processedMarkdown = processedMarkdown.replace(
                        new RegExp(`!\\[([^\\]]*)\\]\\(${imagePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)`, 'g'),
                        `![$1](${dataUri})`
                    );
                } catch (error) {
                    console.warn(`Failed to embed image ${item.optimizedScreenshot.path}:`, error);
                }
            }
        }
        
        return processedMarkdown;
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
        return mimeTypes[ext] || 'image/png';
    }
    
    getMaxWidth(optimizationLevel) {
        const levels = {
            'minimal': 800,
            'standard': 1200,
            'high': 1600,
            'maximum': 2400
        };
        return levels[optimizationLevel] || levels.standard;
    }
    
    getMaxHeight(optimizationLevel) {
        const levels = {
            'minimal': 600,
            'standard': 900,
            'high': 1200,
            'maximum': 1800
        };
        return levels[optimizationLevel] || levels.standard;
    }
    
    getQuality(optimizationLevel) {
        const levels = {
            'minimal': 60,
            'standard': 80,
            'high': 90,
            'maximum': 95
        };
        return levels[optimizationLevel] || levels.standard;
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
}

module.exports = PerplexityExporter;