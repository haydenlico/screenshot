#!/bin/bash

echo "🚀 Feedback Recorder Installer"
echo "================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required but not installed."
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js found: $(node --version)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ Dependencies installed successfully"
else
    echo "❌ Failed to install dependencies"
    exit 1
fi

# Create directories
echo "📁 Creating directories..."
mkdir -p screenshots sessions thumbnails

echo "🎉 Installation complete!"
echo ""
echo "To run the app:"
echo "  npm start"
echo ""
echo "or"
echo "  electron main-simple.js"
echo ""
echo "The floating button will appear in the bottom-right corner."
echo "Click to screenshot, double-click to open gallery!"
echo ""
echo "Perfect for your Netflix workflow! 🎬"