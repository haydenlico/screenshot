#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Installing export system dependencies...\n');

const dependencies = [
    'puppeteer@21.0.0',
    'sharp@0.33.0', 
    'jimp@0.22.0',
    'nodemailer@6.9.0'
];

const optionalDependencies = [
    'sharp@0.33.0' // For image optimization
];

function installDependencies() {
    try {
        console.log('📦 Installing required dependencies...');
        
        // Install main dependencies
        for (const dep of dependencies) {
            try {
                console.log(`   Installing ${dep}...`);
                execSync(`npm install ${dep}`, { stdio: 'inherit' });
                console.log(`   ✅ ${dep} installed`);
            } catch (error) {
                console.error(`   ❌ Failed to install ${dep}:`, error.message);
                
                // For optional dependencies, warn but continue
                if (optionalDependencies.some(opt => dep.includes(opt.split('@')[0]))) {
                    console.warn(`   ⚠️  ${dep} is optional - continuing without it`);
                } else {
                    throw error;
                }
            }
        }
        
        console.log('\n✅ Export system dependencies installed successfully!\n');
        
        // Check installation
        console.log('🔍 Verifying installations...');
        verifyInstallations();
        
        console.log('\n🎉 Export system is ready!');
        console.log('\nAvailable export formats:');
        console.log('  • JSON - Raw session data');
        console.log('  • Markdown - Human & AI readable');
        console.log('  • HTML - Web format with styling');
        console.log('  • PDF - Print-ready reports');
        console.log('  • Email - Shareable summaries');
        console.log('  • Perplexity - AI-optimized with images\n');
        
        console.log('🤖 AI optimization support:');
        console.log('  • Perplexity - Research & analysis');
        console.log('  • Claude - Reasoning & insights'); 
        console.log('  • GPT-4 - General purpose');
        console.log('  • Image optimization with Sharp/Jimp\n');
        
        console.log('🔧 To use:');
        console.log('  1. Capture feedback with screenshots + voice');
        console.log('  2. Click "Export Session" button');
        console.log('  3. Choose format or AI optimization');
        console.log('  4. Export and share!\n');
        
    } catch (error) {
        console.error('\n❌ Installation failed:', error.message);
        console.log('\n🛠️  Manual installation:');
        console.log('npm install puppeteer sharp jimp nodemailer');
        process.exit(1);
    }
}

function verifyInstallations() {
    const checks = [
        { name: 'puppeteer', required: true },
        { name: 'sharp', required: false },
        { name: 'jimp', required: false },
        { name: 'nodemailer', required: true }
    ];
    
    for (const check of checks) {
        try {
            require(check.name);
            console.log(`   ✅ ${check.name} - OK`);
        } catch (error) {
            if (check.required) {
                console.log(`   ❌ ${check.name} - MISSING (required)`);
                throw new Error(`Required dependency ${check.name} not found`);
            } else {
                console.log(`   ⚠️  ${check.name} - Missing (optional)`);
            }
        }
    }
}

function checkExistingInstallation() {
    const packageJsonPath = path.join(__dirname, 'package.json');
    
    if (!fs.existsSync(packageJsonPath)) {
        console.error('❌ package.json not found. Please run this from the project root.');
        process.exit(1);
    }
    
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    
    // Check if already installed
    const installed = dependencies.every(dep => {
        const [name] = dep.split('@');
        return packageJson.dependencies?.[name] || packageJson.optionalDependencies?.[name];
    });
    
    if (installed) {
        console.log('✅ Export dependencies already appear to be installed.');
        console.log('🔍 Verifying...');
        try {
            verifyInstallations();
            console.log('✅ All dependencies verified!');
            return true;
        } catch (error) {
            console.log('⚠️  Verification failed, reinstalling...');
            return false;
        }
    }
    
    return false;
}

// Main execution
if (require.main === module) {
    console.log('🎯 Feedback Recorder - Export System Setup\n');
    
    if (!checkExistingInstallation()) {
        installDependencies();
    }
}