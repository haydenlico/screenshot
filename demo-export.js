#!/usr/bin/env node

const ExportManager = require('./src/exporters');
const path = require('path');
const fs = require('fs').promises;

// Sample session data for testing
const sampleSessionData = {
    id: 'demo-session-2024',
    timestamp: Date.now(),
    title: 'Demo Feedback Session',
    description: 'A demonstration of the export system with sample feedback data',
    items: [
        {
            id: 'item-1',
            timestamp: Date.now() - 300000, // 5 minutes ago
            type: 'feedback',
            screenshot: 'demo-screenshot-1.png',
            screenshotPath: path.join(__dirname, 'screenshots', 'demo-screenshot-1.png'),
            voiceText: 'The login button appears to be broken. When I click it after filling out the form, nothing happens. This is very frustrating for users trying to access their accounts.',
            notes: 'High priority issue - affects user authentication flow',
            priority: 'high',
            category: 'Authentication',
            tags: ['ui', 'login', 'critical-path'],
            status: 'open'
        },
        {
            id: 'item-2', 
            timestamp: Date.now() - 240000, // 4 minutes ago
            type: 'feedback',
            screenshot: 'demo-screenshot-2.png',
            screenshotPath: path.join(__dirname, 'screenshots', 'demo-screenshot-2.png'),
            voiceText: 'The navigation menu is confusing. The items are not clearly organized and I had trouble finding the settings page.',
            notes: 'Consider reorganizing navigation hierarchy',
            priority: 'medium',
            category: 'Navigation',
            tags: ['ux', 'navigation', 'findability'],
            status: 'open'
        },
        {
            id: 'item-3',
            timestamp: Date.now() - 180000, // 3 minutes ago  
            type: 'feedback',
            screenshot: 'demo-screenshot-3.png',
            screenshotPath: path.join(__dirname, 'screenshots', 'demo-screenshot-3.png'),
            voiceText: 'I really like the new dashboard design. It\'s clean and easy to read. The data visualization is much improved from the previous version.',
            notes: 'Positive feedback on dashboard redesign',
            priority: 'low',
            category: 'Dashboard',
            tags: ['positive', 'design', 'data-viz'],
            status: 'closed'
        },
        {
            id: 'item-4',
            timestamp: Date.now() - 120000, // 2 minutes ago
            type: 'bug',
            screenshot: 'demo-screenshot-4.png',
            screenshotPath: path.join(__dirname, 'screenshots', 'demo-screenshot-4.png'),
            voiceText: 'There seems to be a performance issue when loading large datasets. The page becomes unresponsive for several seconds.',
            notes: 'Performance optimization needed for data-heavy views',
            priority: 'high',
            category: 'Performance',
            tags: ['performance', 'large-data', 'loading'],
            status: 'open'
        },
        {
            id: 'item-5',
            timestamp: Date.now() - 60000, // 1 minute ago
            type: 'suggestion',
            voiceText: 'It would be great to have keyboard shortcuts for common actions like save and search. This would speed up workflows for power users.',
            notes: 'Feature request for keyboard shortcuts',
            priority: 'medium', 
            category: 'Productivity',
            tags: ['enhancement', 'keyboard', 'productivity'],
            status: 'backlog'
        }
    ],
    metadata: {
        timeSpan: 240000, // 4 minutes total
        hasScreenshots: true,
        hasVoiceNotes: true,
        hasWrittenNotes: true
    }
};

async function demonstrateExportSystem() {
    console.log('🎯 Feedback Recorder - Export System Demo\n');
    
    try {
        const exportManager = new ExportManager();
        const outputDir = path.join(__dirname, 'demo-outputs');
        
        // Create output directory
        await fs.mkdir(outputDir, { recursive: true });
        
        console.log('📊 Sample Session Data:');
        console.log(`   • ${sampleSessionData.items.length} feedback items`);
        console.log(`   • ${sampleSessionData.items.filter(item => item.screenshot).length} screenshots`);
        console.log(`   • ${sampleSessionData.items.filter(item => item.voiceText).length} voice notes`);
        console.log(`   • ${sampleSessionData.items.filter(item => item.priority === 'high').length} high priority issues`);
        console.log(`   • Session duration: ${Math.round(sampleSessionData.metadata.timeSpan / 1000)}s\n`);
        
        // Demo 1: Standard Markdown Export
        console.log('📝 Exporting to Markdown (Standard)...');
        const markdownResult = await exportManager.export(sampleSessionData, 'markdown', {
            template: 'standard'
        });
        await saveResult(outputDir, 'demo-standard', markdownResult);
        
        // Demo 2: AI-Optimized Markdown
        console.log('🤖 Exporting AI-Optimized Markdown...');
        const aiResult = await exportManager.export(sampleSessionData, 'markdown', {
            template: 'ai-optimized'
        });
        await saveResult(outputDir, 'demo-ai-optimized', aiResult);
        
        // Demo 3: Perplexity Format
        console.log('🔍 Exporting Perplexity-Optimized Format...');
        const perplexityResult = await exportManager.export(sampleSessionData, 'perplexity', {
            optimizationLevel: 'high'
        });
        await saveResult(outputDir, 'demo-perplexity', perplexityResult);
        
        // Demo 4: HTML Report
        console.log('🌐 Exporting HTML Report...');
        const htmlResult = await exportManager.export(sampleSessionData, 'html', {
            template: 'report',
            theme: 'light'
        });
        await saveResult(outputDir, 'demo-report', htmlResult);
        
        // Demo 5: JSON Data
        console.log('📋 Exporting Raw JSON Data...');
        const jsonResult = await exportManager.export(sampleSessionData, 'json', {
            pretty: true
        });
        await saveResult(outputDir, 'demo-data', jsonResult);
        
        // Demo 6: Email Summary
        console.log('📧 Generating Email Summary...');
        const emailResult = await exportManager.export(sampleSessionData, 'email', {
            template: 'standard'
        });
        await saveResult(outputDir, 'demo-email', emailResult);
        
        // Demo 7: Multiple Format Export
        console.log('📦 Exporting Multiple Formats...');
        const multiResult = await exportManager.exportMultiple(sampleSessionData, 
            ['markdown', 'html', 'json'], 
            { template: 'detailed' }
        );
        
        for (const [format, result] of Object.entries(multiResult)) {
            if (result.success !== false) {
                await saveResult(outputDir, `demo-multi-${format}`, result);
            }
        }
        
        // Demo 8: Analytics Only
        console.log('📈 Generating Analytics Report...');
        const analytics = require('./src/exporters/analytics');
        const analyticsResult = await analytics.analyze(sampleSessionData);
        
        await fs.writeFile(
            path.join(outputDir, 'demo-analytics.json'),
            JSON.stringify(analyticsResult, null, 2)
        );
        
        console.log('\n✅ Export Demo Complete!');
        console.log(`📁 Output files saved to: ${outputDir}`);
        console.log('\n📋 Generated Files:');
        
        const files = await fs.readdir(outputDir);
        files.forEach(file => {
            console.log(`   • ${file}`);
        });
        
        console.log('\n🎉 Export system is working correctly!');
        console.log('\n💡 To use in your app:');
        console.log('   1. Capture feedback with screenshots + voice');
        console.log('   2. Click "Export Session" button in the UI');
        console.log('   3. Choose format or preset');
        console.log('   4. Export and share!\n');
        
        // Show sample analytics
        console.log('📊 Sample Analytics Insights:');
        if (analyticsResult.insights) {
            analyticsResult.insights.slice(0, 3).forEach((insight, i) => {
                console.log(`   ${i + 1}. ${insight.category}: ${insight.description}`);
            });
        }
        
        console.log('\n🚀 Ready for AI consumption with Perplexity, Claude, or GPT-4!');
        
    } catch (error) {
        console.error('\n❌ Demo failed:', error.message);
        console.error('\n🛠️  Make sure to install dependencies first:');
        console.error('   node install-export-deps.js\n');
        process.exit(1);
    }
}

async function saveResult(outputDir, name, result) {
    if (!result || !result.data) {
        console.log(`   ⚠️  No data for ${name}`);
        return;
    }
    
    const filename = result.filename || `${name}.${getExtensionFromMimeType(result.mimeType)}`;
    const filepath = path.join(outputDir, filename);
    
    if (Buffer.isBuffer(result.data)) {
        await fs.writeFile(filepath, result.data);
    } else {
        await fs.writeFile(filepath, result.data, 'utf8');
    }
    
    console.log(`   ✅ Saved: ${filename}`);
}

function getExtensionFromMimeType(mimeType) {
    const mimeMap = {
        'text/markdown': 'md',
        'text/html': 'html', 
        'application/json': 'json',
        'application/pdf': 'pdf',
        'text/plain': 'txt'
    };
    return mimeMap[mimeType] || 'txt';
}

// Run demo if called directly
if (require.main === module) {
    demonstrateExportSystem().catch(console.error);
}

module.exports = { demonstrateExportSystem, sampleSessionData };