const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Screenshot and recording functions
  startFeedback: () => ipcRenderer.invoke('start-feedback'),
  stopRecording: (data) => ipcRenderer.invoke('stop-recording', data),
  exportSession: () => ipcRenderer.invoke('export-session'),
  
  // Configuration management
  getConfig: () => ipcRenderer.invoke('get-config'),
  updateConfig: (config) => ipcRenderer.invoke('update-config', config),
  
  // Performance monitoring
  getPerformanceMetrics: () => ipcRenderer.invoke('get-performance-metrics'),
  
  // App control
  restartApp: () => ipcRenderer.invoke('restart-app'),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  
  // Event listeners
  onScreenshotTaken: (callback) => ipcRenderer.on('screenshot-taken', callback),
  onUpdateDownloaded: (callback) => ipcRenderer.on('update-downloaded', callback),
  onThemeChanged: (callback) => ipcRenderer.on('theme-changed', callback),
  onForceStopRecording: (callback) => ipcRenderer.on('force-stop-recording', callback),
  
  // Remove listeners
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),
  
  // System information
  platform: process.platform,
  versions: process.versions
});

// Security: Remove dangerous globals
delete window.require;
delete window.exports;
delete window.module;