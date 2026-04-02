const fs = require('fs').promises;
const path = require('path');

class ImageOptimizer {
    constructor() {
        this.sharp = null;
        this.jimp = null;
        this.initialized = false;
    }
    
    async initialize() {
        if (this.initialized) return;
        
        try {
            // Try to load Sharp (preferred for performance)
            this.sharp = require('sharp');
            console.log('Sharp loaded for image optimization');
        } catch (error) {
            try {
                // Fallback to Jimp (pure JavaScript)
                this.jimp = require('jimp');
                console.log('Jimp loaded for image optimization');
            } catch (jimpError) {
                console.warn('No image optimization library available. Install sharp or jimp for better performance.');
            }
        }
        
        this.initialized = true;
    }
    
    async optimizeImage(inputPath, options = {}) {
        await this.initialize();
        
        const defaultOptions = {
            maxWidth: 1200,
            maxHeight: 900,
            quality: 80,
            format: 'webp',
            progressive: true,
            stripMetadata: true
        };
        
        const config = { ...defaultOptions, ...options };
        
        try {
            if (this.sharp) {
                return await this.optimizeWithSharp(inputPath, config);
            } else if (this.jimp) {
                return await this.optimizeWithJimp(inputPath, config);
            } else {
                // Fallback: just copy the file
                return await this.fallbackOptimization(inputPath, config);
            }
        } catch (error) {
            console.error('Image optimization failed:', error);
            return await this.fallbackOptimization(inputPath, config);
        }
    }
    
    async optimizeWithSharp(inputPath, config) {
        const inputBuffer = await fs.readFile(inputPath);
        const outputDir = path.join(path.dirname(inputPath), 'optimized');
        await this.ensureDirectory(outputDir);
        
        const ext = config.format === 'original' ? path.extname(inputPath) : `.${config.format}`;
        const outputPath = path.join(outputDir, `${path.basename(inputPath, path.extname(inputPath))}_optimized${ext}`);
        
        let pipeline = this.sharp(inputBuffer);
        
        // Resize if needed
        if (config.maxWidth || config.maxHeight) {
            pipeline = pipeline.resize(config.maxWidth, config.maxHeight, {
                fit: 'inside',
                withoutEnlargement: true
            });
        }
        
        // Apply format-specific optimizations
        switch (config.format) {
            case 'webp':
                pipeline = pipeline.webp({ 
                    quality: config.quality,
                    progressive: config.progressive 
                });
                break;
            case 'jpeg':
            case 'jpg':
                pipeline = pipeline.jpeg({ 
                    quality: config.quality,
                    progressive: config.progressive 
                });
                break;
            case 'png':
                pipeline = pipeline.png({ 
                    quality: config.quality,
                    progressive: config.progressive 
                });
                break;
            default:
                // Keep original format
                break;
        }
        
        // Strip metadata if requested
        if (config.stripMetadata) {
            pipeline = pipeline.removeMetadata();
        }
        
        await pipeline.toFile(outputPath);
        
        const stats = await fs.stat(outputPath);
        const originalStats = await fs.stat(inputPath);
        
        return {
            originalPath: inputPath,
            optimizedPath: outputPath,
            path: outputPath,
            filename: path.basename(outputPath),
            originalSize: originalStats.size,
            optimizedSize: stats.size,
            size: this.formatFileSize(stats.size),
            compression: Math.round((1 - stats.size / originalStats.size) * 100),
            dimensions: await this.getImageDimensions(outputPath),
            format: config.format
        };
    }
    
    async optimizeWithJimp(inputPath, config) {
        const outputDir = path.join(path.dirname(inputPath), 'optimized');
        await this.ensureDirectory(outputDir);
        
        const image = await this.jimp.read(inputPath);
        
        // Resize if needed
        if (config.maxWidth && image.getWidth() > config.maxWidth) {
            image.resize(config.maxWidth, this.jimp.AUTO);
        }
        if (config.maxHeight && image.getHeight() > config.maxHeight) {
            image.resize(this.jimp.AUTO, config.maxHeight);
        }
        
        // Apply quality
        image.quality(config.quality);
        
        const ext = this.getJimpFormat(config.format) !== config.format ? 
            `.${this.getJimpFormat(config.format)}` : 
            path.extname(inputPath);
        const outputPath = path.join(outputDir, `${path.basename(inputPath, path.extname(inputPath))}_optimized${ext}`);
        
        await image.writeAsync(outputPath);
        
        const stats = await fs.stat(outputPath);
        const originalStats = await fs.stat(inputPath);
        
        return {
            originalPath: inputPath,
            optimizedPath: outputPath,
            path: outputPath,
            filename: path.basename(outputPath),
            originalSize: originalStats.size,
            optimizedSize: stats.size,
            size: this.formatFileSize(stats.size),
            compression: Math.round((1 - stats.size / originalStats.size) * 100),
            dimensions: {
                width: image.getWidth(),
                height: image.getHeight()
            },
            format: this.getJimpFormat(config.format)
        };
    }
    
    async fallbackOptimization(inputPath, config) {
        const outputDir = path.join(path.dirname(inputPath), 'optimized');
        await this.ensureDirectory(outputDir);
        
        const outputPath = path.join(outputDir, path.basename(inputPath));
        await fs.copyFile(inputPath, outputPath);
        
        const stats = await fs.stat(outputPath);
        
        return {
            originalPath: inputPath,
            optimizedPath: outputPath,
            path: outputPath,
            filename: path.basename(outputPath),
            originalSize: stats.size,
            optimizedSize: stats.size,
            size: this.formatFileSize(stats.size),
            compression: 0,
            dimensions: await this.getImageDimensions(outputPath),
            format: path.extname(inputPath).substring(1),
            note: 'No optimization applied - install sharp or jimp for compression'
        };
    }
    
    async batchOptimize(inputPaths, options = {}) {
        const results = [];
        
        for (const inputPath of inputPaths) {
            try {
                const result = await this.optimizeImage(inputPath, options);
                results.push(result);
            } catch (error) {
                results.push({
                    originalPath: inputPath,
                    error: error.message,
                    success: false
                });
            }
        }
        
        return {
            results,
            summary: this.generateBatchSummary(results)
        };
    }
    
    async optimizeForAI(inputPath, aiType = 'general') {
        const aiConfigs = {
            general: {
                maxWidth: 1024,
                maxHeight: 1024,
                quality: 85,
                format: 'webp'
            },
            perplexity: {
                maxWidth: 1200,
                maxHeight: 900,
                quality: 90,
                format: 'webp',
                progressive: true
            },
            claude: {
                maxWidth: 1568,
                maxHeight: 1176,
                quality: 90,
                format: 'png' // Claude often prefers PNG for clarity
            },
            gpt4: {
                maxWidth: 2048,
                maxHeight: 2048,
                quality: 95,
                format: 'png'
            }
        };
        
        const config = aiConfigs[aiType] || aiConfigs.general;
        return await this.optimizeImage(inputPath, config);
    }
    
    async createThumbnail(inputPath, size = 150) {
        return await this.optimizeImage(inputPath, {
            maxWidth: size,
            maxHeight: size,
            quality: 80,
            format: 'webp'
        });
    }
    
    async optimizeForEmail(inputPath) {
        // Email-optimized: smaller size, better compatibility
        return await this.optimizeImage(inputPath, {
            maxWidth: 600,
            maxHeight: 400,
            quality: 75,
            format: 'jpeg', // Better email client support
            progressive: false
        });
    }
    
    async optimizeForWeb(inputPath) {
        // Web-optimized: balance of quality and size
        return await this.optimizeImage(inputPath, {
            maxWidth: 1200,
            maxHeight: 900,
            quality: 80,
            format: 'webp',
            progressive: true
        });
    }
    
    async getImageInfo(imagePath) {
        try {
            const stats = await fs.stat(imagePath);
            const dimensions = await this.getImageDimensions(imagePath);
            
            return {
                path: imagePath,
                filename: path.basename(imagePath),
                size: stats.size,
                sizeFormatted: this.formatFileSize(stats.size),
                dimensions,
                format: path.extname(imagePath).substring(1).toLowerCase(),
                lastModified: stats.mtime
            };
        } catch (error) {
            throw new Error(`Failed to get image info: ${error.message}`);
        }
    }
    
    async getImageDimensions(imagePath) {
        await this.initialize();
        
        try {
            if (this.sharp) {
                const metadata = await this.sharp(imagePath).metadata();
                return {
                    width: metadata.width,
                    height: metadata.height
                };
            } else if (this.jimp) {
                const image = await this.jimp.read(imagePath);
                return {
                    width: image.getWidth(),
                    height: image.getHeight()
                };
            } else {
                // Fallback: return null dimensions
                return { width: null, height: null };
            }
        } catch (error) {
            console.warn(`Failed to get dimensions for ${imagePath}:`, error.message);
            return { width: null, height: null };
        }
    }
    
    generateBatchSummary(results) {
        const successful = results.filter(r => !r.error);
        const failed = results.filter(r => r.error);
        
        const totalOriginalSize = successful.reduce((sum, r) => sum + (r.originalSize || 0), 0);
        const totalOptimizedSize = successful.reduce((sum, r) => sum + (r.optimizedSize || 0), 0);
        const totalSavings = totalOriginalSize - totalOptimizedSize;
        const averageCompression = successful.length > 0 ?
            successful.reduce((sum, r) => sum + (r.compression || 0), 0) / successful.length : 0;
        
        return {
            total: results.length,
            successful: successful.length,
            failed: failed.length,
            totalOriginalSize,
            totalOptimizedSize,
            totalSavings,
            totalSavingsFormatted: this.formatFileSize(totalSavings),
            averageCompression: Math.round(averageCompression),
            errors: failed.map(r => ({ path: r.originalPath, error: r.error }))
        };
    }
    
    async ensureDirectory(dir) {
        try {
            await fs.access(dir);
        } catch (error) {
            await fs.mkdir(dir, { recursive: true });
        }
    }
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }
    
    getJimpFormat(format) {
        // Map formats to Jimp-supported formats
        const formatMap = {
            'webp': 'jpeg', // Jimp doesn't support WebP
            'jpg': 'jpeg',
            'jpeg': 'jpeg',
            'png': 'png'
        };
        
        return formatMap[format] || 'jpeg';
    }
    
    // Compression level presets
    getCompressionPreset(level) {
        const presets = {
            maximum: {
                maxWidth: 800,
                maxHeight: 600,
                quality: 60,
                format: 'webp'
            },
            high: {
                maxWidth: 1024,
                maxHeight: 768,
                quality: 70,
                format: 'webp'
            },
            medium: {
                maxWidth: 1200,
                maxHeight: 900,
                quality: 80,
                format: 'webp'
            },
            light: {
                maxWidth: 1600,
                maxHeight: 1200,
                quality: 90,
                format: 'original'
            }
        };
        
        return presets[level] || presets.medium;
    }
    
    async optimizeWithPreset(inputPath, preset) {
        const config = this.getCompressionPreset(preset);
        return await this.optimizeImage(inputPath, config);
    }
}

// Export both the class and a convenience function
const imageOptimizer = new ImageOptimizer();

async function optimizeImage(inputPath, options = {}) {
    return await imageOptimizer.optimizeImage(inputPath, options);
}

module.exports = {
    ImageOptimizer,
    optimizeImage,
    imageOptimizer
};