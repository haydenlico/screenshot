const { app, BrowserWindow, globalShortcut, ipcMain, screen, Menu, shell } = require('electron');
const screenshot = require('screenshot-desktop');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('./uuid-simple');

let floatingWindow;
let galleryWindow;
let commentWindow;
let screenshots = [];
let currentDoc = [];

// Ensure directories exist
function ensureDirectories() {
  const dirs = ['screenshots', 'sessions', 'thumbnails'];
  dirs.forEach(dir => {
    const dirPath = path.join(__dirname, dir);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  });
}

// Load existing data
function loadData() {
  try {
    const dataPath = path.join(__dirname, 'data.json');
    if (fs.existsSync(dataPath)) {
      const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      screenshots = data.screenshots || [];
      currentDoc = data.currentDoc || [];
    }
  } catch (error) {
    console.error('Failed to load data:', error);
    screenshots = [];
    currentDoc = [];
  }
}

// Save data
function saveData() {
  try {
    const dataPath = path.join(__dirname, 'data.json');
    const data = { screenshots, currentDoc };
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Failed to save data:', error);
  }
}

// Create floating button window
function createFloatingWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  
  floatingWindow = new BrowserWindow({
    width: 60,
    height: 60,
    x: width - 80,
    y: height - 80,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    transparent: true,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  floatingWindow.loadFile('floating-simple.html');
  floatingWindow.setAlwaysOnTop(true, 'screen-saver');
}

// Create gallery window
function createGalleryWindow() {
  if (galleryWindow) {
    galleryWindow.focus();
    return;
  }

  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  
  galleryWindow = new BrowserWindow({
    width: Math.min(1000, width - 100),
    height: Math.min(700, height - 100),
    center: true,
    frame: false,
    resizable: true,
    alwaysOnTop: true,
    transparent: true,
    skipTaskbar: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  galleryWindow.loadFile('gallery.html');
  galleryWindow.setAlwaysOnTop(true, 'modal-panel');
  
  galleryWindow.on('closed', () => {
    galleryWindow = null;
  });
}

// Create comment window
function createCommentWindow(screenshotId) {
  if (commentWindow) {
    commentWindow.close();
  }

  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  
  commentWindow = new BrowserWindow({
    width: Math.min(900, width - 100),
    height: Math.min(600, height - 100),
    center: true,
    frame: false,
    resizable: true,
    alwaysOnTop: true,
    transparent: true,
    skipTaskbar: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  commentWindow.loadFile(`comment.html?id=${screenshotId}`);
  commentWindow.setAlwaysOnTop(true, 'modal-panel');
  
  commentWindow.on('closed', () => {
    commentWindow = null;
    // Notify gallery window to refresh if open
    if (galleryWindow) {
      galleryWindow.webContents.send('screenshots-updated');
    }
  });
}

// Disable sandbox for Linux compatibility
app.commandLine.appendSwitch('--no-sandbox');

app.whenReady().then(() => {
  ensureDirectories();
  loadData();
  createFloatingWindow();
  
  // Hide menu bar on macOS
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(null);
  }

  // Global shortcut for quick capture
  globalShortcut.register('CommandOrControl+Shift+F', () => {
    takeScreenshot();
  });

  // Global shortcut to open gallery
  globalShortcut.register('CommandOrControl+Shift+G', () => {
    createGalleryWindow();
  });
});

// Handle screenshot capture
ipcMain.handle('take-screenshot', async () => {
  return takeScreenshot();
});

// Show gallery window
ipcMain.handle('show-gallery', async () => {
  createGalleryWindow();
  return { success: true };
});

// Get screenshots for gallery
ipcMain.handle('get-screenshots', async () => {
  return { success: true, screenshots, currentDoc };
});

// Get single screenshot
ipcMain.handle('get-screenshot', async (event, id) => {
  const screenshot = screenshots.find(s => s.id === id);
  return screenshot ? { success: true, screenshot } : { success: false };
});

// Open screenshot comment window
ipcMain.handle('open-screenshot-comment', async (event, id) => {
  createCommentWindow(id);
  return { success: true };
});

// Save screenshot comment
ipcMain.handle('save-screenshot-comment', async (event, data) => {
  const screenshot = screenshots.find(s => s.id === data.id);
  if (screenshot) {
    screenshot.comment = data.comment;
    screenshot.tags = data.tags;
    screenshot.priority = data.priority;
    screenshot.lastModified = data.lastModified;
    saveData();
    
    // Notify gallery window
    if (galleryWindow) {
      galleryWindow.webContents.send('screenshots-updated');
    }
    
    return { success: true };
  }
  return { success: false };
});

// Add screenshot to document
ipcMain.handle('add-screenshot-to-doc', async (event, id) => {
  if (!currentDoc.includes(id)) {
    currentDoc.push(id);
    saveData();
    
    // Notify gallery window
    if (galleryWindow) {
      galleryWindow.webContents.send('screenshots-updated');
    }
  }
  return { success: true };
});

// Delete screenshot
ipcMain.handle('delete-screenshot', async (event, id) => {
  const index = screenshots.findIndex(s => s.id === id);
  if (index !== -1) {
    const screenshot = screenshots[index];
    
    // Delete file
    try {
      if (fs.existsSync(screenshot.path)) {
        fs.unlinkSync(screenshot.path);
      }
      if (screenshot.thumbnail && fs.existsSync(screenshot.thumbnail)) {
        fs.unlinkSync(screenshot.thumbnail);
      }
    } catch (error) {
      console.error('Failed to delete files:', error);
    }
    
    // Remove from arrays
    screenshots.splice(index, 1);
    const docIndex = currentDoc.indexOf(id);
    if (docIndex !== -1) {
      currentDoc.splice(docIndex, 1);
    }
    
    saveData();
    
    // Notify gallery window
    if (galleryWindow) {
      galleryWindow.webContents.send('screenshots-updated');
    }
    
    return { success: true };
  }
  return { success: false };
});

// Clear all screenshots
ipcMain.handle('clear-all-screenshots', async () => {
  // Delete all files
  screenshots.forEach(screenshot => {
    try {
      if (fs.existsSync(screenshot.path)) {
        fs.unlinkSync(screenshot.path);
      }
      if (screenshot.thumbnail && fs.existsSync(screenshot.thumbnail)) {
        fs.unlinkSync(screenshot.thumbnail);
      }
    } catch (error) {
      console.error('Failed to delete file:', error);
    }
  });
  
  screenshots = [];
  currentDoc = [];
  saveData();
  
  return { success: true };
});

// Finish document (export)
ipcMain.handle('finish-document', async () => {
  if (currentDoc.length === 0) {
    return { success: false, error: 'No screenshots in document' };
  }
  
  // Create export data
  const docScreenshots = currentDoc.map(id => screenshots.find(s => s.id === id)).filter(Boolean);
  const exportData = {
    timestamp: Date.now(),
    screenshots: docScreenshots,
    totalItems: docScreenshots.length,
    exportedAt: new Date().toISOString()
  };
  
  // Save export
  const exportPath = path.join(__dirname, 'sessions', `export_${Date.now()}.json`);
  try {
    fs.writeFileSync(exportPath, JSON.stringify(exportData, null, 2));
    
    // Clear current document
    currentDoc = [];
    saveData();
    
    // Open export file
    shell.showItemInFolder(exportPath);
    
    return { success: true, path: exportPath };
  } catch (error) {
    console.error('Export failed:', error);
    return { success: false, error: error.message };
  }
});

// Take screenshot function
async function takeScreenshot() {
  try {
    const img = await screenshot();
    const id = uuidv4();
    const timestamp = Date.now();
    const filename = `screenshot_${timestamp}.png`;
    const filepath = path.join(__dirname, 'screenshots', filename);
    
    fs.writeFileSync(filepath, img);
    
    // Create screenshot object
    const screenshotObj = {
      id,
      timestamp,
      filename,
      path: filepath,
      comment: '',
      tags: [],
      priority: 'medium',
      thumbnail: null
    };
    
    screenshots.push(screenshotObj);
    saveData();
    
    // Show brief notification on floating button
    if (floatingWindow) {
      floatingWindow.webContents.send('screenshot-taken', { filename });
    }
    
    // Update gallery if open
    if (galleryWindow) {
      galleryWindow.webContents.send('screenshots-updated');
    }
    
    return { success: true, id, filename };
  } catch (error) {
    console.error('Screenshot failed:', error);
    return { success: false, error: error.message };
  }
}

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createFloatingWindow();
  }
});

// Handle app quit
app.on('before-quit', () => {
  saveData();
});