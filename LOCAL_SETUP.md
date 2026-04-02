# Local Setup Instructions

## Download and Run Locally

Since this is a desktop app, you need to run it on your local machine with a display (not on the headless server).

### 1. Download Files
Copy these files to your local machine:
- `main-simple.js`
- `floating-simple.html`  
- `gallery.html`
- `comment.html`
- `package-simple.json`
- `uuid-simple.js`

### 2. Local Setup
```bash
# Create directory
mkdir feedback-recorder
cd feedback-recorder

# Copy files (however you prefer - USB, git, download, etc.)

# Rename package file
mv package-simple.json package.json

# Install dependencies
npm install

# Run the app
npm start
```

### 3. Alternative: Use Existing Electron Installation
If you already have Electron installed globally:
```bash
electron main-simple.js
```

### 4. If You Get Permission Errors (Linux/WSL)
Add this flag:
```bash
electron main-simple.js --no-sandbox
```

## The App Will:
1. **Show floating button** in bottom-right corner
2. **Click to screenshot** - takes screenshot silently
3. **Double-click floating button** - opens gallery
4. **Click any screenshot** - opens comment window
5. **Use Function key + Wispr Flow** in the text area
6. **Build and export** feedback sessions

## Perfect for Your Netflix Workflow!
- Capture screenshots while watching without interruption
- Comment later using your existing Wispr Flow setup  
- Export ready for Perplexity analysis

The workflow we designed solves your exact screenshot feedback loop problem!