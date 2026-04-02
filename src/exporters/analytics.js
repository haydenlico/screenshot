const fs = require('fs').promises;

class AnalyticsEngine {
    async analyze(sessionData) {
        const items = sessionData.items || [];
        
        if (items.length === 0) {
            return {
                summary: 'No feedback items to analyze.',
                insights: [],
                recommendations: [],
                metrics: {}
            };
        }
        
        const analytics = {
            summary: await this.generateSummary(sessionData),
            insights: await this.extractInsights(items),
            recommendations: await this.generateRecommendations(items),
            metrics: await this.calculateMetrics(sessionData),
            sentiment: await this.analyzeSentiment(items),
            patterns: await this.identifyPatterns(items),
            categories: this.categorizeItems(items),
            keywords: this.extractKeywords(items),
            timeline: this.analyzeTimeline(items)
        };
        
        return analytics;
    }
    
    async generateSummary(sessionData) {
        const items = sessionData.items || [];
        const totalItems = items.length;
        const criticalItems = items.filter(item => item.priority === 'critical').length;
        const highItems = items.filter(item => item.priority === 'high').length;
        const screenshotItems = items.filter(item => item.screenshot).length;
        const voiceItems = items.filter(item => item.voiceText).length;
        
        const duration = this.formatDuration(sessionData.metadata?.timeSpan);
        
        let summary = `Feedback session captured ${totalItems} items over ${duration}. `;
        
        if (criticalItems > 0) {
            summary += `Critical attention required for ${criticalItems} critical issues. `;
        }
        
        if (highItems > 0) {
            summary += `${highItems} high-priority items need immediate review. `;
        }
        
        if (screenshotItems > 0) {
            summary += `${screenshotItems} screenshots provide visual context. `;
        }
        
        if (voiceItems > 0) {
            summary += `${voiceItems} voice notes capture detailed user commentary. `;
        }
        
        // Add quality assessment
        const qualityScore = this.calculateQualityScore(items);
        if (qualityScore >= 80) {
            summary += 'Session quality is high with comprehensive feedback coverage.';
        } else if (qualityScore >= 60) {
            summary += 'Session quality is good with adequate detail for analysis.';
        } else {
            summary += 'Session quality is basic - consider gathering additional details.';
        }
        
        return summary;
    }
    
    async extractInsights(items) {
        const insights = [];
        
        // Priority distribution insight
        const priorityDistribution = this.getPriorityDistribution(items);
        if (priorityDistribution.critical > 0 || priorityDistribution.high > items.length * 0.3) {
            insights.push({
                category: 'Priority Analysis',
                description: `High concentration of critical/high priority issues (${priorityDistribution.critical + priorityDistribution.high}/${items.length}) indicates significant user experience problems`,
                severity: 'High',
                recommendation: 'Prioritize immediate resolution of critical issues'
            });
        }
        
        // Content type insight
        const screenshotRatio = items.filter(item => item.screenshot).length / items.length;
        const voiceRatio = items.filter(item => item.voiceText).length / items.length;
        
        if (screenshotRatio > 0.8) {
            insights.push({
                category: 'Feedback Quality',
                description: 'High screenshot coverage provides excellent visual context for issue resolution',
                severity: 'Low',
                recommendation: 'Continue capturing visual evidence for all feedback items'
            });
        }
        
        if (voiceRatio > 0.7) {
            insights.push({
                category: 'User Engagement',
                description: 'High voice commentary ratio indicates engaged user providing detailed feedback',
                severity: 'Low',
                recommendation: 'Leverage detailed voice insights for product improvements'
            });
        }
        
        // Temporal pattern insight
        const timeSpan = this.getTimeSpan(items);
        if (timeSpan < 5 * 60 * 1000) { // Less than 5 minutes
            insights.push({
                category: 'Session Pattern',
                description: 'Rapid feedback collection suggests focused testing or critical issue discovery',
                severity: 'Medium',
                recommendation: 'Follow up with extended testing session for comprehensive coverage'
            });
        }
        
        // Category clustering insight
        const categories = this.categorizeItems(items);
        const dominantCategory = Object.entries(categories)
            .sort(([,a], [,b]) => b - a)[0];
        
        if (dominantCategory && dominantCategory[1] > items.length * 0.6) {
            insights.push({
                category: 'Focus Area',
                description: `Majority of feedback (${dominantCategory[1]}/${items.length}) concentrated in ${dominantCategory[0]} category`,
                severity: 'Medium',
                recommendation: `Conduct dedicated review of ${dominantCategory[0]} functionality`
            });
        }
        
        // User experience patterns
        const uxInsights = this.analyzeUserExperience(items);
        insights.push(...uxInsights);
        
        return insights;
    }
    
    async generateRecommendations(items) {
        const recommendations = [];
        const priorityDistribution = this.getPriorityDistribution(items);
        
        // Critical issues recommendations
        if (priorityDistribution.critical > 0) {
            recommendations.push({
                priority: 'critical',
                action: `Address ${priorityDistribution.critical} critical issues immediately`,
                reasoning: 'Critical issues can severely impact user experience and business operations',
                timeframe: 'Within 24 hours',
                effort: 'High'
            });
        }
        
        // High priority recommendations
        if (priorityDistribution.high > 0) {
            recommendations.push({
                priority: 'high',
                action: `Resolve ${priorityDistribution.high} high-priority issues in next sprint`,
                reasoning: 'High priority issues significantly impact user satisfaction',
                timeframe: 'Within 1 week',
                effort: 'Medium'
            });
        }
        
        // Process improvements
        const screenshotRatio = items.filter(item => item.screenshot).length / items.length;
        if (screenshotRatio < 0.5) {
            recommendations.push({
                priority: 'medium',
                action: 'Improve feedback collection with more visual documentation',
                reasoning: 'Screenshots provide crucial context for issue resolution',
                timeframe: 'Next feedback session',
                effort: 'Low'
            });
        }
        
        // User experience improvements
        const uxRecommendations = this.generateUXRecommendations(items);
        recommendations.push(...uxRecommendations);
        
        // Follow-up recommendations
        if (items.length < 5) {
            recommendations.push({
                priority: 'low',
                action: 'Conduct extended feedback session for comprehensive coverage',
                reasoning: 'Limited feedback items may not represent full user experience',
                timeframe: 'Within 2 weeks',
                effort: 'Medium'
            });
        }
        
        return recommendations.slice(0, 8); // Limit to top 8 recommendations
    }
    
    async calculateMetrics(sessionData) {
        const items = sessionData.items || [];
        
        return {
            // Basic metrics
            totalItems: items.length,
            timeSpan: sessionData.metadata?.timeSpan || 0,
            avgItemDuration: this.calculateAverageItemDuration(sessionData),
            
            // Content metrics
            screenshotCount: items.filter(item => item.screenshot).length,
            voiceNoteCount: items.filter(item => item.voiceText).length,
            writtenNoteCount: items.filter(item => item.notes).length,
            
            // Quality metrics
            qualityScore: this.calculateQualityScore(items),
            completenessRatio: this.calculateCompletenessRatio(items),
            
            // Priority metrics
            ...this.getPriorityDistribution(items),
            
            // Text analysis metrics
            wordCount: this.calculateWordCount(items),
            averageWordCount: this.calculateAverageWordCount(items),
            
            // Engagement metrics
            userEngagementScore: this.calculateEngagementScore(items),
            
            // Technical metrics
            issueComplexity: this.assessIssueComplexity(items),
            reproductibilityScore: this.calculateReproductibility(items)
        };
    }
    
    async analyzeSentiment(items) {
        let totalSentiment = 0;
        let sentimentItems = 0;
        const itemSentiments = [];
        
        for (const item of items) {
            const text = item.voiceText || item.notes || '';
            if (text.length === 0) continue;
            
            const sentiment = this.calculateTextSentiment(text);
            totalSentiment += sentiment.score;
            sentimentItems++;
            
            itemSentiments.push({
                timestamp: item.timestamp,
                score: sentiment.score,
                label: sentiment.label,
                confidence: sentiment.confidence
            });
        }
        
        const averageSentiment = sentimentItems > 0 ? totalSentiment / sentimentItems : 0;
        
        return {
            overallScore: averageSentiment,
            overallLabel: this.getSentimentLabel(averageSentiment),
            distribution: this.getSentimentDistribution(itemSentiments),
            itemSentiments: itemSentiments,
            trend: this.analyzeSentimentTrend(itemSentiments)
        };
    }
    
    async identifyPatterns(items) {
        return {
            temporalPatterns: this.identifyTemporalPatterns(items),
            categoryPatterns: this.identifyCategoryPatterns(items),
            priorityPatterns: this.identifyPriorityPatterns(items),
            contentPatterns: this.identifyContentPatterns(items),
            userBehaviorPatterns: this.identifyUserBehaviorPatterns(items)
        };
    }
    
    // Analysis helper methods
    calculateQualityScore(items) {
        let score = 0;
        
        items.forEach(item => {
            let itemScore = 0;
            
            // Screenshot increases quality
            if (item.screenshot) itemScore += 30;
            
            // Voice note increases quality
            if (item.voiceText && item.voiceText.length > 10) itemScore += 40;
            
            // Written notes increase quality
            if (item.notes && item.notes.length > 10) itemScore += 20;
            
            // Priority assignment increases quality
            if (item.priority) itemScore += 10;
            
            score += Math.min(100, itemScore);
        });
        
        return items.length > 0 ? Math.round(score / items.length) : 0;
    }
    
    calculateCompletenessRatio(items) {
        if (items.length === 0) return 0;
        
        const completeItems = items.filter(item => 
            item.screenshot && (item.voiceText || item.notes)
        ).length;
        
        return completeItems / items.length;
    }
    
    getPriorityDistribution(items) {
        const distribution = {
            critical: 0,
            high: 0,
            medium: 0,
            low: 0,
            unspecified: 0
        };
        
        items.forEach(item => {
            const priority = item.priority || 'unspecified';
            if (distribution.hasOwnProperty(priority)) {
                distribution[priority]++;
            } else {
                distribution.unspecified++;
            }
        });
        
        return distribution;
    }
    
    calculateWordCount(items) {
        return items.reduce((total, item) => {
            const text = (item.voiceText || '') + ' ' + (item.notes || '');
            return total + text.split(/\s+/).filter(word => word.length > 0).length;
        }, 0);
    }
    
    calculateAverageWordCount(items) {
        const wordCount = this.calculateWordCount(items);
        return items.length > 0 ? Math.round(wordCount / items.length) : 0;
    }
    
    calculateEngagementScore(items) {
        if (items.length === 0) return 0;
        
        let engagementPoints = 0;
        const maxPointsPerItem = 100;
        
        items.forEach(item => {
            let itemPoints = 0;
            
            // Voice commentary shows high engagement
            if (item.voiceText) {
                itemPoints += 50;
                if (item.voiceText.length > 50) itemPoints += 20;
                if (item.voiceText.length > 150) itemPoints += 15;
            }
            
            // Written notes show engagement
            if (item.notes) {
                itemPoints += 30;
                if (item.notes.length > 30) itemPoints += 10;
            }
            
            // Screenshot capture shows engagement
            if (item.screenshot) itemPoints += 20;
            
            // Priority assessment shows thoughtful engagement
            if (item.priority && item.priority !== 'medium') itemPoints += 10;
            
            // Tags/categorization shows detailed engagement
            if (item.tags && item.tags.length > 0) itemPoints += 10;
            
            engagementPoints += Math.min(maxPointsPerItem, itemPoints);
        });
        
        return Math.round(engagementPoints / items.length);
    }
    
    assessIssueComplexity(items) {
        if (items.length === 0) return 'Unknown';
        
        let complexityScore = 0;
        
        items.forEach(item => {
            // Multiple evidence types suggest complex issues
            const evidenceTypes = [
                item.screenshot,
                item.voiceText,
                item.notes
            ].filter(Boolean).length;
            
            complexityScore += evidenceTypes * 10;
            
            // Length of description suggests complexity
            const textLength = (item.voiceText || '').length + (item.notes || '').length;
            if (textLength > 200) complexityScore += 20;
            if (textLength > 100) complexityScore += 10;
            
            // High priority often means complex issues
            if (item.priority === 'critical') complexityScore += 30;
            if (item.priority === 'high') complexityScore += 20;
        });
        
        const avgComplexity = complexityScore / items.length;
        
        if (avgComplexity >= 50) return 'High';
        if (avgComplexity >= 30) return 'Medium';
        return 'Low';
    }
    
    calculateReproductibility(items) {
        if (items.length === 0) return 0;
        
        let reproducibleItems = 0;
        
        items.forEach(item => {
            // Screenshots make issues more reproducible
            if (item.screenshot) reproducibleItems += 0.7;
            
            // Detailed descriptions help reproducibility
            const hasDetailedDescription = (item.voiceText || item.notes || '').length > 50;
            if (hasDetailedDescription) reproducibleItems += 0.3;
        });
        
        return Math.round((reproducibleItems / items.length) * 100);
    }
    
    calculateTextSentiment(text) {
        // Simple sentiment analysis based on keywords
        const positiveWords = ['good', 'great', 'excellent', 'perfect', 'love', 'like', 'amazing', 'awesome', 'fantastic', 'wonderful'];
        const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'horrible', 'worst', 'sucks', 'broken', 'useless', 'frustrating', 'annoying'];
        const neutralWords = ['okay', 'fine', 'average', 'normal', 'standard'];
        
        const words = text.toLowerCase().split(/\s+/);
        let score = 0;
        
        words.forEach(word => {
            if (positiveWords.includes(word)) score += 1;
            if (negativeWords.includes(word)) score -= 1;
        });
        
        // Normalize score to -1 to 1 range
        const normalizedScore = Math.max(-1, Math.min(1, score / Math.max(1, words.length / 10)));
        
        return {
            score: normalizedScore,
            label: this.getSentimentLabel(normalizedScore),
            confidence: Math.min(1, Math.abs(normalizedScore) + 0.1)
        };
    }
    
    getSentimentLabel(score) {
        if (score > 0.2) return 'Positive';
        if (score < -0.2) return 'Negative';
        return 'Neutral';
    }
    
    getSentimentDistribution(itemSentiments) {
        const distribution = { positive: 0, negative: 0, neutral: 0 };
        
        itemSentiments.forEach(item => {
            if (item.score > 0.2) distribution.positive++;
            else if (item.score < -0.2) distribution.negative++;
            else distribution.neutral++;
        });
        
        return distribution;
    }
    
    analyzeSentimentTrend(itemSentiments) {
        if (itemSentiments.length < 2) return 'Stable';
        
        const sortedItems = itemSentiments.sort((a, b) => a.timestamp - b.timestamp);
        const firstHalf = sortedItems.slice(0, Math.floor(sortedItems.length / 2));
        const secondHalf = sortedItems.slice(Math.floor(sortedItems.length / 2));
        
        const firstAvg = firstHalf.reduce((sum, item) => sum + item.score, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, item) => sum + item.score, 0) / secondHalf.length;
        
        const difference = secondAvg - firstAvg;
        
        if (difference > 0.3) return 'Improving';
        if (difference < -0.3) return 'Declining';
        return 'Stable';
    }
    
    categorizeItems(items) {
        const categories = {};
        
        items.forEach(item => {
            const category = item.category || this.inferCategory(item) || 'General';
            categories[category] = (categories[category] || 0) + 1;
        });
        
        return categories;
    }
    
    inferCategory(item) {
        const text = ((item.voiceText || '') + ' ' + (item.notes || '')).toLowerCase();
        
        const categoryKeywords = {
            'UI/UX': ['button', 'layout', 'design', 'interface', 'ui', 'ux', 'user experience'],
            'Performance': ['slow', 'fast', 'loading', 'speed', 'performance', 'lag', 'delay'],
            'Functionality': ['works', 'broken', 'function', 'feature', 'error', 'bug'],
            'Content': ['text', 'content', 'information', 'data', 'copy'],
            'Navigation': ['menu', 'navigation', 'nav', 'link', 'page', 'route'],
            'Mobile': ['mobile', 'phone', 'tablet', 'responsive', 'touch'],
            'Accessibility': ['accessibility', 'a11y', 'screen reader', 'keyboard', 'contrast']
        };
        
        for (const [category, keywords] of Object.entries(categoryKeywords)) {
            if (keywords.some(keyword => text.includes(keyword))) {
                return category;
            }
        }
        
        return null;
    }
    
    extractKeywords(items) {
        const allText = items
            .map(item => (item.voiceText || '') + ' ' + (item.notes || ''))
            .join(' ')
            .toLowerCase();
        
        // Simple keyword extraction
        const words = allText.split(/\s+/)
            .filter(word => word.length > 3)
            .filter(word => !/^\d+$/.test(word)); // Remove numbers
        
        const frequency = {};
        words.forEach(word => {
            frequency[word] = (frequency[word] || 0) + 1;
        });
        
        // Get top keywords
        const topKeywords = Object.entries(frequency)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 10)
            .map(([word, count]) => ({ word, count }));
        
        return topKeywords;
    }
    
    analyzeTimeline(items) {
        if (items.length === 0) return {};
        
        const sortedItems = items.sort((a, b) => a.timestamp - b.timestamp);
        const timeSpan = sortedItems[sortedItems.length - 1].timestamp - sortedItems[0].timestamp;
        
        return {
            startTime: sortedItems[0].timestamp,
            endTime: sortedItems[sortedItems.length - 1].timestamp,
            totalDuration: timeSpan,
            averageInterval: timeSpan / Math.max(1, items.length - 1),
            peakActivity: this.identifyPeakActivity(sortedItems)
        };
    }
    
    identifyPeakActivity(sortedItems) {
        if (sortedItems.length < 3) return null;
        
        // Find the shortest interval between consecutive items
        let minInterval = Infinity;
        let peakStart = null;
        
        for (let i = 1; i < sortedItems.length; i++) {
            const interval = sortedItems[i].timestamp - sortedItems[i - 1].timestamp;
            if (interval < minInterval) {
                minInterval = interval;
                peakStart = sortedItems[i - 1].timestamp;
            }
        }
        
        return {
            startTime: peakStart,
            interval: minInterval,
            description: `Peak activity period with ${this.formatDuration(minInterval)} between feedback items`
        };
    }
    
    // Additional pattern analysis methods
    analyzeUserExperience(items) {
        const insights = [];
        
        // Frustration indicators
        const frustrationKeywords = ['frustrating', 'annoying', 'confusing', 'difficult', 'hard', 'impossible'];
        const frustratingItems = items.filter(item => {
            const text = ((item.voiceText || '') + ' ' + (item.notes || '')).toLowerCase();
            return frustrationKeywords.some(keyword => text.includes(keyword));
        });
        
        if (frustratingItems.length > 0) {
            insights.push({
                category: 'User Frustration',
                description: `${frustratingItems.length} items indicate user frustration points`,
                severity: 'Medium',
                recommendation: 'Focus on improving user experience in identified areas'
            });
        }
        
        // Usability issues
        const usabilityKeywords = ['unclear', 'not obvious', 'can\'t find', 'where is', 'how do'];
        const usabilityItems = items.filter(item => {
            const text = ((item.voiceText || '') + ' ' + (item.notes || '')).toLowerCase();
            return usabilityKeywords.some(keyword => text.includes(keyword));
        });
        
        if (usabilityItems.length > 0) {
            insights.push({
                category: 'Usability',
                description: `${usabilityItems.length} items suggest usability challenges`,
                severity: 'Medium',
                recommendation: 'Conduct usability testing and improve information architecture'
            });
        }
        
        return insights;
    }
    
    generateUXRecommendations(items) {
        const recommendations = [];
        
        // Check for repeated issues
        const issueTypes = this.categorizeItems(items);
        const dominantIssue = Object.entries(issueTypes)
            .sort(([,a], [,b]) => b - a)[0];
        
        if (dominantIssue && dominantIssue[1] > 1) {
            recommendations.push({
                priority: 'medium',
                action: `Address recurring ${dominantIssue[0]} issues (${dominantIssue[1]} instances)`,
                reasoning: 'Multiple instances suggest systemic UX problems',
                timeframe: 'Next release cycle',
                effort: 'Medium'
            });
        }
        
        return recommendations;
    }
    
    // Pattern identification methods
    identifyTemporalPatterns(items) {
        const intervals = [];
        const sortedItems = items.sort((a, b) => a.timestamp - b.timestamp);
        
        for (let i = 1; i < sortedItems.length; i++) {
            intervals.push(sortedItems[i].timestamp - sortedItems[i - 1].timestamp);
        }
        
        if (intervals.length === 0) return { pattern: 'Single item' };
        
        const avgInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
        const consistentIntervals = intervals.filter(interval => 
            Math.abs(interval - avgInterval) < avgInterval * 0.5
        ).length;
        
        if (consistentIntervals / intervals.length > 0.7) {
            return {
                pattern: 'Consistent pace',
                avgInterval: avgInterval,
                description: `Items captured at consistent ${this.formatDuration(avgInterval)} intervals`
            };
        } else {
            return {
                pattern: 'Variable pace',
                avgInterval: avgInterval,
                description: 'Irregular timing suggests reactive feedback capture'
            };
        }
    }
    
    identifyCategoryPatterns(items) {
        const categories = this.categorizeItems(items);
        const totalItems = items.length;
        
        const patterns = Object.entries(categories).map(([category, count]) => ({
            category,
            count,
            percentage: Math.round((count / totalItems) * 100)
        })).sort((a, b) => b.count - a.count);
        
        return {
            dominant: patterns[0] || null,
            distribution: patterns,
            focus: patterns[0] && patterns[0].percentage > 50 ? 'Focused' : 'Diverse'
        };
    }
    
    identifyPriorityPatterns(items) {
        const priorities = this.getPriorityDistribution(items);
        const total = items.length;
        
        let pattern = 'Balanced';
        if (priorities.critical / total > 0.3) pattern = 'Crisis mode';
        else if (priorities.high / total > 0.5) pattern = 'High urgency';
        else if (priorities.low / total > 0.7) pattern = 'Maintenance mode';
        
        return {
            pattern,
            distribution: priorities,
            urgencyScore: (priorities.critical * 4 + priorities.high * 3 + priorities.medium * 2 + priorities.low * 1) / total
        };
    }
    
    identifyContentPatterns(items) {
        const screenshotRatio = items.filter(item => item.screenshot).length / items.length;
        const voiceRatio = items.filter(item => item.voiceText).length / items.length;
        const notesRatio = items.filter(item => item.notes).length / items.length;
        
        let pattern = 'Mixed content';
        if (screenshotRatio > 0.8) pattern = 'Visual-heavy';
        else if (voiceRatio > 0.8) pattern = 'Voice-heavy';
        else if (notesRatio > 0.8) pattern = 'Text-heavy';
        
        return {
            pattern,
            screenshotRatio,
            voiceRatio,
            notesRatio,
            richness: (screenshotRatio + voiceRatio + notesRatio) / 3
        };
    }
    
    identifyUserBehaviorPatterns(items) {
        const hasDetailedFeedback = items.filter(item => 
            (item.voiceText && item.voiceText.length > 100) ||
            (item.notes && item.notes.length > 100)
        ).length;
        
        const hasQuickCaptures = items.filter(item =>
            item.screenshot && 
            (!item.voiceText || item.voiceText.length < 20) &&
            (!item.notes || item.notes.length < 20)
        ).length;
        
        let behaviorPattern = 'Mixed approach';
        if (hasDetailedFeedback / items.length > 0.7) behaviorPattern = 'Detailed reporter';
        else if (hasQuickCaptures / items.length > 0.7) behaviorPattern = 'Quick capturer';
        
        return {
            pattern: behaviorPattern,
            detailedRatio: hasDetailedFeedback / items.length,
            quickCaptureRatio: hasQuickCaptures / items.length,
            engagementLevel: this.calculateEngagementScore(items)
        };
    }
    
    // Utility methods
    calculateAverageItemDuration(sessionData) {
        const items = sessionData.items || [];
        if (items.length < 2) return 0;
        
        const sortedItems = items.sort((a, b) => a.timestamp - b.timestamp);
        const totalDuration = sortedItems[sortedItems.length - 1].timestamp - sortedItems[0].timestamp;
        
        return Math.round(totalDuration / (items.length - 1));
    }
    
    getTimeSpan(items) {
        if (items.length < 2) return 0;
        
        const timestamps = items.map(item => item.timestamp).sort();
        return timestamps[timestamps.length - 1] - timestamps[0];
    }
    
    formatDuration(ms) {
        if (!ms || ms === 0) return '0s';
        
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

module.exports = new AnalyticsEngine();