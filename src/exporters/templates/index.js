class TemplateManager {
    constructor() {
        this.templates = {
            // General purpose templates
            'standard': {
                name: 'Standard Report',
                description: 'Balanced report with all feedback items and basic analytics',
                categories: ['markdown', 'html', 'pdf'],
                useCase: 'general'
            },
            'minimal': {
                name: 'Minimal Summary',
                description: 'Brief overview with key highlights only',
                categories: ['markdown', 'html', 'email'],
                useCase: 'quick-review'
            },
            'detailed': {
                name: 'Detailed Analysis',
                description: 'Comprehensive report with full analytics and recommendations',
                categories: ['markdown', 'html', 'pdf'],
                useCase: 'thorough-analysis'
            },
            
            // AI-optimized templates
            'ai-optimized': {
                name: 'AI Analysis Ready',
                description: 'Structured format optimized for AI analysis and processing',
                categories: ['markdown'],
                useCase: 'ai-consumption'
            },
            'perplexity': {
                name: 'Perplexity Optimized',
                description: 'Format optimized for Perplexity AI with embedded images and analysis prompts',
                categories: ['perplexity'],
                useCase: 'perplexity-analysis'
            },
            'claude': {
                name: 'Claude Optimized',
                description: 'Format optimized for Claude AI analysis with clear structure and context',
                categories: ['markdown'],
                useCase: 'claude-analysis'
            },
            
            // Business templates
            'executive': {
                name: 'Executive Summary',
                description: 'High-level overview for executives and stakeholders',
                categories: ['email', 'pdf', 'html'],
                useCase: 'executive-briefing'
            },
            'technical': {
                name: 'Technical Report',
                description: 'Detailed technical analysis for development teams',
                categories: ['email', 'markdown', 'html'],
                useCase: 'technical-review'
            },
            'presentation': {
                name: 'Presentation Mode',
                description: 'Slide-based format for presentations and meetings',
                categories: ['html'],
                useCase: 'presentation'
            },
            
            // Workflow-specific templates
            'bug-report': {
                name: 'Bug Report',
                description: 'Structured format for bug tracking and issue management',
                categories: ['markdown', 'json'],
                useCase: 'bug-tracking'
            },
            'user-research': {
                name: 'User Research',
                description: 'Format optimized for UX research and user feedback analysis',
                categories: ['html', 'pdf', 'markdown'],
                useCase: 'user-research'
            },
            'quality-assurance': {
                name: 'QA Testing',
                description: 'Format for quality assurance testing and validation',
                categories: ['html', 'markdown'],
                useCase: 'qa-testing'
            },
            
            // Sharing templates
            'team-share': {
                name: 'Team Sharing',
                description: 'Format optimized for team collaboration and sharing',
                categories: ['email', 'html'],
                useCase: 'team-collaboration'
            },
            'client-share': {
                name: 'Client Report',
                description: 'Professional format for sharing with clients and external stakeholders',
                categories: ['pdf', 'html', 'email'],
                useCase: 'client-communication'
            }
        };
    }
    
    getAvailableTemplates() {
        return Object.keys(this.templates);
    }
    
    getTemplate(templateName) {
        return this.templates[templateName] || null;
    }
    
    getTemplatesForCategory(category) {
        return Object.entries(this.templates)
            .filter(([name, template]) => template.categories.includes(category))
            .map(([name, template]) => ({ name, ...template }));
    }
    
    getTemplatesForUseCase(useCase) {
        return Object.entries(this.templates)
            .filter(([name, template]) => template.useCase === useCase)
            .map(([name, template]) => ({ name, ...template }));
    }
    
    getTemplateData(templateName, sessionData) {
        const template = this.templates[templateName];
        if (!template) return {};
        
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        
        switch (templateName) {
            case 'bug-report':
                return this.getBugReportData(sessionData);
                
            case 'user-research':
                return this.getUserResearchData(sessionData);
                
            case 'quality-assurance':
                return this.getQAData(sessionData);
                
            case 'executive':
                return this.getExecutiveData(sessionData);
                
            case 'technical':
                return this.getTechnicalData(sessionData);
                
            case 'ai-optimized':
            case 'perplexity':
            case 'claude':
                return this.getAIOptimizedData(sessionData);
                
            default:
                return this.getStandardData(sessionData);
        }
    }
    
    getBugReportData(sessionData) {
        const items = sessionData.items || [];
        
        const bugs = items.map((item, index) => ({
            id: `BUG-${Date.now()}-${index + 1}`,
            title: this.extractBugTitle(item),
            severity: this.mapPriorityToSeverity(item.priority),
            description: item.voiceText || item.notes || 'No description provided',
            steps: this.extractSteps(item),
            screenshot: item.screenshot,
            timestamp: item.timestamp,
            category: item.category || 'General',
            tags: item.tags || []
        }));
        
        return {
            bugs,
            summary: {
                totalBugs: bugs.length,
                critical: bugs.filter(b => b.severity === 'Critical').length,
                high: bugs.filter(b => b.severity === 'High').length,
                medium: bugs.filter(b => b.severity === 'Medium').length,
                low: bugs.filter(b => b.severity === 'Low').length
            },
            environment: {
                platform: 'Web Application',
                browser: 'Various',
                timestamp: new Date().toISOString()
            }
        };
    }
    
    getUserResearchData(sessionData) {
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        
        return {
            research: {
                methodology: 'User Feedback Session',
                participants: 1, // Assuming single user session
                duration: sessionData.metadata?.timeSpan || 0,
                taskCompletion: this.calculateTaskCompletion(items)
            },
            findings: {
                painPoints: this.extractPainPoints(items),
                positiveFeatures: this.extractPositiveFeatures(items),
                suggestions: this.extractSuggestions(items),
                usabilityIssues: this.extractUsabilityIssues(items)
            },
            insights: analytics.insights || [],
            recommendations: analytics.recommendations || []
        };
    }
    
    getQAData(sessionData) {
        const items = sessionData.items || [];
        
        const testCases = items.map((item, index) => ({
            id: `TC-${index + 1}`,
            feature: item.category || 'General Feature',
            status: this.determineTestStatus(item),
            priority: item.priority || 'Medium',
            description: item.voiceText || item.notes,
            screenshot: item.screenshot,
            timestamp: item.timestamp,
            notes: item.notes
        }));
        
        return {
            testCases,
            summary: {
                total: testCases.length,
                passed: testCases.filter(tc => tc.status === 'Pass').length,
                failed: testCases.filter(tc => tc.status === 'Fail').length,
                blocked: testCases.filter(tc => tc.status === 'Blocked').length
            },
            coverage: this.calculateTestCoverage(testCases)
        };
    }
    
    getExecutiveData(sessionData) {
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        
        return {
            kpis: {
                userSatisfaction: this.calculateSatisfactionScore(items),
                issueResolutionRate: this.calculateResolutionRate(items),
                criticalIssues: items.filter(item => item.priority === 'critical').length,
                businessImpact: this.assessBusinessImpact(sessionData)
            },
            highlights: this.extractExecutiveHighlights(items),
            risks: this.identifyRisks(items),
            opportunities: this.identifyOpportunities(items),
            nextSteps: analytics.recommendations?.slice(0, 3) || []
        };
    }
    
    getTechnicalData(sessionData) {
        const items = sessionData.items || [];
        
        return {
            technicalMetrics: {
                performanceIssues: this.countPerformanceIssues(items),
                uiIssues: this.countUIIssues(items),
                functionalIssues: this.countFunctionalIssues(items),
                compatibilityIssues: this.countCompatibilityIssues(items)
            },
            systemInfo: {
                platform: 'Desktop Application',
                version: '1.0.0',
                environment: 'Development'
            },
            codeAreas: this.identifyCodeAreas(items),
            reproductionSteps: this.generateReproductionSteps(items)
        };
    }
    
    getAIOptimizedData(sessionData) {
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        
        return {
            aiContext: {
                purpose: 'User feedback analysis for product improvement',
                analysisType: 'Qualitative user experience review',
                expectedOutput: 'Actionable insights and recommendations'
            },
            structuredData: {
                issues: this.structureForAI(items, 'issue'),
                feedback: this.structureForAI(items, 'feedback'),
                suggestions: this.structureForAI(items, 'suggestion')
            },
            analysisPrompts: [
                'Identify common user pain points and frustration patterns',
                'Assess severity and business impact of reported issues',
                'Generate prioritized recommendations for improvement',
                'Evaluate user satisfaction and experience quality'
            ],
            metadata: {
                confidenceLevel: this.calculateConfidenceLevel(items),
                dataQuality: this.assessDataQuality(items),
                completeness: this.calculateCompleteness(sessionData)
            }
        };
    }
    
    getStandardData(sessionData) {
        const items = sessionData.items || [];
        const analytics = sessionData.analytics || {};
        
        return {
            overview: {
                totalItems: items.length,
                timeSpan: sessionData.metadata?.timeSpan || 0,
                categories: this.getCategoryDistribution(items),
                priorities: this.getPriorityDistribution(items)
            },
            content: {
                screenshots: items.filter(item => item.screenshot).length,
                voiceNotes: items.filter(item => item.voiceText).length,
                writtenNotes: items.filter(item => item.notes).length
            },
            analysis: analytics
        };
    }
    
    // Helper methods
    extractBugTitle(item) {
        if (item.notes) {
            const firstLine = item.notes.split('\n')[0];
            return firstLine.length > 50 ? firstLine.substring(0, 47) + '...' : firstLine;
        }
        if (item.voiceText) {
            const firstSentence = item.voiceText.split('.')[0];
            return firstSentence.length > 50 ? firstSentence.substring(0, 47) + '...' : firstSentence;
        }
        return `Issue reported at ${new Date(item.timestamp).toLocaleTimeString()}`;
    }
    
    mapPriorityToSeverity(priority) {
        const mapping = {
            'critical': 'Critical',
            'high': 'High',
            'medium': 'Medium',
            'low': 'Low'
        };
        return mapping[priority] || 'Medium';
    }
    
    extractSteps(item) {
        const text = item.voiceText || item.notes || '';
        // Simple step extraction - look for numbered lists or step indicators
        const steps = text.split(/\d+\.|\n-|\nStep/).filter(step => step.trim().length > 0);
        return steps.length > 1 ? steps.map(s => s.trim()) : ['Reproduce the issue as shown in screenshot'];
    }
    
    calculateTaskCompletion(items) {
        const completedTasks = items.filter(item => 
            item.status === 'completed' || 
            (item.notes && item.notes.toLowerCase().includes('complete'))
        ).length;
        return items.length > 0 ? Math.round((completedTasks / items.length) * 100) : 0;
    }
    
    extractPainPoints(items) {
        return items
            .filter(item => item.priority === 'high' || item.priority === 'critical')
            .map(item => ({
                description: item.voiceText || item.notes || 'Unspecified issue',
                severity: item.priority,
                timestamp: item.timestamp
            }))
            .slice(0, 5);
    }
    
    extractPositiveFeatures(items) {
        return items
            .filter(item => this.isPositiveFeedback(item))
            .map(item => ({
                description: item.voiceText || item.notes,
                timestamp: item.timestamp
            }))
            .slice(0, 3);
    }
    
    extractSuggestions(items) {
        return items
            .filter(item => this.containsSuggestion(item))
            .map(item => ({
                suggestion: item.voiceText || item.notes,
                category: item.category || 'General',
                timestamp: item.timestamp
            }));
    }
    
    extractUsabilityIssues(items) {
        return items
            .filter(item => this.isUsabilityIssue(item))
            .map(item => ({
                issue: item.voiceText || item.notes,
                screenshot: item.screenshot,
                timestamp: item.timestamp
            }));
    }
    
    determineTestStatus(item) {
        if (item.priority === 'critical' || item.priority === 'high') return 'Fail';
        if (item.priority === 'low' && this.isPositiveFeedback(item)) return 'Pass';
        return 'Review';
    }
    
    calculateTestCoverage(testCases) {
        const categories = [...new Set(testCases.map(tc => tc.feature))];
        return {
            totalFeatures: categories.length,
            testedFeatures: categories.length, // All features in session were tested
            coveragePercentage: 100
        };
    }
    
    calculateSatisfactionScore(items) {
        let score = 75; // Base score
        const criticalIssues = items.filter(item => item.priority === 'critical').length;
        const positiveItems = items.filter(item => this.isPositiveFeedback(item)).length;
        
        score -= criticalIssues * 15;
        score -= items.filter(item => item.priority === 'high').length * 10;
        score += positiveItems * 5;
        
        return Math.max(0, Math.min(100, score));
    }
    
    calculateResolutionRate(items) {
        const resolvedItems = items.filter(item => 
            item.status === 'resolved' || 
            item.status === 'completed'
        ).length;
        return items.length > 0 ? Math.round((resolvedItems / items.length) * 100) : 0;
    }
    
    assessBusinessImpact(sessionData) {
        const items = sessionData.items || [];
        const criticalCount = items.filter(item => item.priority === 'critical').length;
        const highCount = items.filter(item => item.priority === 'high').length;
        
        if (criticalCount > 0) return 'High';
        if (highCount > items.length * 0.3) return 'Medium';
        return 'Low';
    }
    
    extractExecutiveHighlights(items) {
        return [
            ...this.extractPainPoints(items).slice(0, 2),
            ...this.extractPositiveFeatures(items).slice(0, 1)
        ];
    }
    
    identifyRisks(items) {
        return items
            .filter(item => item.priority === 'critical' || item.priority === 'high')
            .map(item => ({
                risk: item.voiceText || item.notes || 'Critical issue identified',
                impact: item.priority,
                likelihood: 'High'
            }))
            .slice(0, 3);
    }
    
    identifyOpportunities(items) {
        return items
            .filter(item => this.containsSuggestion(item) || this.isPositiveFeedback(item))
            .map(item => ({
                opportunity: item.voiceText || item.notes,
                category: item.category || 'General'
            }))
            .slice(0, 3);
    }
    
    countPerformanceIssues(items) {
        return items.filter(item => 
            this.containsKeywords(item, ['slow', 'lag', 'performance', 'delay', 'loading'])
        ).length;
    }
    
    countUIIssues(items) {
        return items.filter(item => 
            this.containsKeywords(item, ['button', 'layout', 'design', 'color', 'font', 'ui', 'interface'])
        ).length;
    }
    
    countFunctionalIssues(items) {
        return items.filter(item => 
            this.containsKeywords(item, ['error', 'bug', 'broken', 'not working', 'crash'])
        ).length;
    }
    
    countCompatibilityIssues(items) {
        return items.filter(item => 
            this.containsKeywords(item, ['browser', 'mobile', 'device', 'compatibility', 'support'])
        ).length;
    }
    
    identifyCodeAreas(items) {
        const areas = new Set();
        items.forEach(item => {
            if (item.category) areas.add(item.category);
            if (item.tags) item.tags.forEach(tag => areas.add(tag));
        });
        return Array.from(areas);
    }
    
    generateReproductionSteps(items) {
        return items
            .filter(item => item.screenshot)
            .map((item, index) => ({
                step: index + 1,
                action: `Review screenshot: ${item.screenshot}`,
                description: item.voiceText || item.notes || 'See visual feedback',
                screenshot: item.screenshot
            }));
    }
    
    structureForAI(items, type) {
        return items
            .filter(item => {
                switch (type) {
                    case 'issue':
                        return item.priority === 'high' || item.priority === 'critical';
                    case 'feedback':
                        return item.voiceText || item.notes;
                    case 'suggestion':
                        return this.containsSuggestion(item);
                    default:
                        return true;
                }
            })
            .map(item => ({
                content: item.voiceText || item.notes || '',
                priority: item.priority || 'medium',
                category: item.category || 'general',
                hasScreenshot: !!item.screenshot,
                timestamp: item.timestamp,
                tags: item.tags || []
            }));
    }
    
    calculateConfidenceLevel(items) {
        let confidence = 80; // Base confidence
        
        // More screenshots increase confidence
        const screenshotRatio = items.filter(item => item.screenshot).length / items.length;
        confidence += screenshotRatio * 10;
        
        // Voice notes increase confidence
        const voiceRatio = items.filter(item => item.voiceText).length / items.length;
        confidence += voiceRatio * 10;
        
        return Math.min(100, Math.round(confidence));
    }
    
    assessDataQuality(items) {
        const hasScreenshots = items.some(item => item.screenshot);
        const hasVoiceNotes = items.some(item => item.voiceText);
        const hasWrittenNotes = items.some(item => item.notes);
        
        if (hasScreenshots && hasVoiceNotes && hasWrittenNotes) return 'High';
        if ((hasScreenshots && hasVoiceNotes) || (hasScreenshots && hasWrittenNotes)) return 'Medium';
        return 'Basic';
    }
    
    calculateCompleteness(sessionData) {
        const items = sessionData.items || [];
        let completeness = 0;
        
        if (items.length > 0) completeness += 25;
        if (items.some(item => item.screenshot)) completeness += 25;
        if (items.some(item => item.voiceText)) completeness += 25;
        if (sessionData.analytics) completeness += 25;
        
        return completeness;
    }
    
    getCategoryDistribution(items) {
        const distribution = {};
        items.forEach(item => {
            const category = item.category || 'General';
            distribution[category] = (distribution[category] || 0) + 1;
        });
        return distribution;
    }
    
    getPriorityDistribution(items) {
        const distribution = {};
        items.forEach(item => {
            const priority = item.priority || 'medium';
            distribution[priority] = (distribution[priority] || 0) + 1;
        });
        return distribution;
    }
    
    // Helper methods for content analysis
    isPositiveFeedback(item) {
        const text = (item.voiceText || item.notes || '').toLowerCase();
        const positiveKeywords = ['good', 'great', 'excellent', 'love', 'like', 'perfect', 'amazing', 'awesome'];
        return positiveKeywords.some(keyword => text.includes(keyword));
    }
    
    containsSuggestion(item) {
        const text = (item.voiceText || item.notes || '').toLowerCase();
        const suggestionKeywords = ['suggest', 'recommend', 'should', 'could', 'would', 'maybe', 'perhaps'];
        return suggestionKeywords.some(keyword => text.includes(keyword));
    }
    
    isUsabilityIssue(item) {
        const text = (item.voiceText || item.notes || '').toLowerCase();
        const usabilityKeywords = ['confusing', 'unclear', 'hard to', 'difficult', 'can\'t find', 'not obvious'];
        return usabilityKeywords.some(keyword => text.includes(keyword));
    }
    
    containsKeywords(item, keywords) {
        const text = (item.voiceText || item.notes || '').toLowerCase();
        return keywords.some(keyword => text.includes(keyword.toLowerCase()));
    }
}

module.exports = new TemplateManager();