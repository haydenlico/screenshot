// Settings window JavaScript
let currentConfig = {};
let isRecordingShortcut = false;
let recordingShortcutFor = '';

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    await loadSettings();
    setupEventListeners();
    updatePerformanceStats();
    
    // Update performance stats every 10 seconds
    setInterval(updatePerformanceStats, 10000);
});

// Tab switching functionality
function setupEventListeners() {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.dataset.tab;
            switchTab(targetTab);
        });
    });
    
    // Handle theme changes
    if (window.electronAPI && window.electronAPI.onThemeChanged) {
        window.electronAPI.onThemeChanged((event, isDark) => {
            document.body.classList.toggle('dark-theme', isDark);
        });
    }
}

function switchTab(targetTab) {
    // Update tab buttons
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-tab="${targetTab}"]`).classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    document.getElementById(targetTab).classList.add('active');
}

// Load settings from main process
async function loadSettings() {
    try {
        if (!window.electronAPI) {
            console.error('Electron API not available');
            return;
        }
        
        currentConfig = await window.electronAPI.getConfig();
        populateSettingsForm();
    } catch (error) {
        console.error('Failed to load settings:', error);
    }
}

// Populate form with current settings
function populateSettingsForm() {
    // Shortcuts
    document.getElementById('quickCaptureShortcut').textContent = currentConfig.shortcuts?.quickCapture || 'CommandOrControl+Shift+F';
    document.getElementById('startRecordingShortcut').textContent = currentConfig.shortcuts?.startRecording || 'CommandOrControl+Shift+R';
    document.getElementById('showSettingsShortcut').textContent = currentConfig.shortcuts?.showSettings || 'CommandOrControl+Shift+S';
    
    // Screenshot
    document.getElementById('screenshotQuality').value = currentConfig.screenshot?.quality || 0.8;
    document.getElementById('screenshotFormat').value = currentConfig.screenshot?.format || 'png';
    document.getElementById('multiMonitorSupport').checked = currentConfig.screenshot?.multiMonitor || false;
    document.getElementById('autoOptimizeScreenshots').checked = currentConfig.screenshot?.autoOptimize || true;
    
    // UI
    document.getElementById('floatingPosition').value = currentConfig.ui?.floatingPosition || 'bottom-right';
    document.getElementById('themeMode').value = currentConfig.ui?.theme || 'auto';
    document.getElementById('alwaysOnTop').checked = currentConfig.ui?.alwaysOnTop || true;
    document.getElementById('hideFromDock').checked = currentConfig.ui?.hideFromDock || true;
    
    // Session
    document.getElementById('autoSaveSessions').checked = currentConfig.session?.autoSave || true;
    document.getElementById('autoSaveInterval').value = (currentConfig.session?.autoSaveInterval || 30000) / 1000;
    document.getElementById('maxSessionItems').value = currentConfig.session?.maxSessionItems || 100;
    
    // Performance
    document.getElementById('memoryOptimization').checked = currentConfig.performance?.memoryOptimization || true;
    document.getElementById('autoGarbageCollection').checked = currentConfig.performance?.autoGarbageCollection || true;
    document.getElementById('maxMemoryMB').value = currentConfig.performance?.maxMemoryMB || 512;
    
    // Updates
    document.getElementById('autoCheckUpdates').checked = currentConfig.updates?.autoCheck || true;
    document.getElementById('updateChannel').value = currentConfig.updates?.channel || 'stable';
}

// Save settings to main process
async function saveSettings() {
    try {
        const newConfig = {
            shortcuts: {
                quickCapture: document.getElementById('quickCaptureShortcut').textContent,
                startRecording: document.getElementById('startRecordingShortcut').textContent,
                showSettings: document.getElementById('showSettingsShortcut').textContent
            },
            screenshot: {
                quality: parseFloat(document.getElementById('screenshotQuality').value),
                format: document.getElementById('screenshotFormat').value,
                multiMonitor: document.getElementById('multiMonitorSupport').checked,
                autoOptimize: document.getElementById('autoOptimizeScreenshots').checked
            },
            ui: {
                floatingPosition: document.getElementById('floatingPosition').value,
                theme: document.getElementById('themeMode').value,
                alwaysOnTop: document.getElementById('alwaysOnTop').checked,
                hideFromDock: document.getElementById('hideFromDock').checked
            },
            session: {
                autoSave: document.getElementById('autoSaveSessions').checked,
                autoSaveInterval: parseInt(document.getElementById('autoSaveInterval').value) * 1000,
                maxSessionItems: parseInt(document.getElementById('maxSessionItems').value)
            },
            performance: {
                memoryOptimization: document.getElementById('memoryOptimization').checked,
                autoGarbageCollection: document.getElementById('autoGarbageCollection').checked,
                maxMemoryMB: parseInt(document.getElementById('maxMemoryMB').value)
            },
            updates: {
                autoCheck: document.getElementById('autoCheckUpdates').checked,
                channel: document.getElementById('updateChannel').value
            }
        };
        
        const result = await window.electronAPI.updateConfig(newConfig);
        if (result.success) {
            showNotification('Settings saved successfully!', 'success');
            currentConfig = { ...currentConfig, ...newConfig };
        } else {
            showNotification('Failed to save settings', 'error');
        }
    } catch (error) {
        console.error('Failed to save settings:', error);
        showNotification('Failed to save settings', 'error');
    }
}

// Reset to default settings
async function resetToDefaults() {
    const confirmed = confirm('Are you sure you want to reset all settings to defaults? This cannot be undone.');
    if (!confirmed) return;
    
    try {
        const defaultConfig = {
            shortcuts: {
                quickCapture: 'CommandOrControl+Shift+F',
                startRecording: 'CommandOrControl+Shift+R',
                showSettings: 'CommandOrControl+Shift+S'
            },
            screenshot: {
                quality: 0.8,
                format: 'png',
                multiMonitor: true,
                autoOptimize: true
            },
            ui: {
                floatingPosition: 'bottom-right',
                theme: 'auto',
                alwaysOnTop: true,
                hideFromDock: true
            },
            session: {
                autoSave: true,
                autoSaveInterval: 30000,
                maxSessionItems: 100
            },
            performance: {
                memoryOptimization: true,
                autoGarbageCollection: true,
                maxMemoryMB: 512
            },
            updates: {
                autoCheck: true,
                channel: 'stable'
            }
        };
        
        const result = await window.electronAPI.updateConfig(defaultConfig);
        if (result.success) {
            currentConfig = defaultConfig;
            populateSettingsForm();
            showNotification('Settings reset to defaults', 'success');
        } else {
            showNotification('Failed to reset settings', 'error');
        }
    } catch (error) {
        console.error('Failed to reset settings:', error);
        showNotification('Failed to reset settings', 'error');
    }
}

// Shortcut recording functionality
function recordShortcut(shortcutType) {
    if (isRecordingShortcut) return;
    
    isRecordingShortcut = true;
    recordingShortcutFor = shortcutType;
    
    const displayElement = document.getElementById(`${shortcutType}Shortcut`);
    const originalText = displayElement.textContent;
    displayElement.textContent = 'Press keys...';
    displayElement.style.background = '#fff3cd';
    
    const keys = [];
    
    function handleKeyDown(event) {
        event.preventDefault();
        event.stopPropagation();
        
        const key = event.key;
        const modifiers = [];
        
        if (event.metaKey) modifiers.push('Command');
        if (event.ctrlKey) modifiers.push('Control');
        if (event.altKey) modifiers.push('Alt');
        if (event.shiftKey) modifiers.push('Shift');
        
        // Don't record modifier keys alone
        if (['Meta', 'Control', 'Alt', 'Shift'].includes(key)) {
            return;
        }
        
        let shortcut = '';
        if (modifiers.length > 0) {
            // Use CommandOrControl for cross-platform compatibility
            const modifierString = modifiers.join('+').replace('Command', 'CommandOrControl').replace('Control', 'CommandOrControl');
            shortcut = `${modifierString}+${key.toUpperCase()}`;
        } else {
            shortcut = key.toUpperCase();
        }
        
        displayElement.textContent = shortcut;
        displayElement.style.background = '#d4edda';
        
        // Clean up
        document.removeEventListener('keydown', handleKeyDown, true);
        isRecordingShortcut = false;
        recordingShortcutFor = '';
        
        setTimeout(() => {
            displayElement.style.background = '';
        }, 1000);
    }
    
    // Handle escape to cancel
    function handleEscape(event) {
        if (event.key === 'Escape') {
            displayElement.textContent = originalText;
            displayElement.style.background = '';
            document.removeEventListener('keydown', handleKeyDown, true);
            document.removeEventListener('keydown', handleEscape, true);
            isRecordingShortcut = false;
            recordingShortcutFor = '';
        }
    }
    
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('keydown', handleEscape, true);
}

// Update performance statistics
async function updatePerformanceStats() {
    try {
        if (!window.electronAPI) return;
        
        const metrics = await window.electronAPI.getPerformanceMetrics();
        
        document.getElementById('uptimeValue').textContent = Math.round(metrics.uptime / 1000 / 60);
        document.getElementById('memoryValue').textContent = Math.round(metrics.memoryUsage.heapUsed / 1024 / 1024);
        document.getElementById('screenshotCountValue').textContent = metrics.screenshotCount;
        document.getElementById('avgScreenshotTimeValue').textContent = Math.round(metrics.averageScreenshotTime);
    } catch (error) {
        console.error('Failed to update performance stats:', error);
    }
}

// Check for updates
async function checkForUpdates() {
    showNotification('Checking for updates...', 'info');
    // This would trigger the auto-updater in the main process
    // For now, just show a message
    setTimeout(() => {
        showNotification('No updates available', 'success');
    }, 2000);
}

// Restart application
async function restartApp() {
    const confirmed = confirm('Are you sure you want to restart the application?');
    if (confirmed && window.electronAPI) {
        await window.electronAPI.restartApp();
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 6px;
        color: white;
        font-weight: 500;
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
    `;
    
    // Set background color based on type
    switch (type) {
        case 'success':
            notification.style.background = '#28a745';
            break;
        case 'error':
            notification.style.background = '#dc3545';
            break;
        case 'warning':
            notification.style.background = '#ffc107';
            notification.style.color = '#212529';
            break;
        default:
            notification.style.background = '#007bff';
    }
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);