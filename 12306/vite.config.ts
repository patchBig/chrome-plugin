import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync } from 'fs';

// This is just for copying static files
export default defineConfig({
  plugins: [
    {
      name: 'copy-static-files',
      closeBundle() {
        // Copy manifest.json
        copyFileSync(
          resolve(__dirname, 'public/manifest.json'),
          resolve(__dirname, 'dist/manifest.json')
        );
        
        // Copy icons
        const iconsDir = resolve(__dirname, 'dist/icons');
        if (!existsSync(iconsDir)) {
          mkdirSync(iconsDir, { recursive: true });
        }
        
        ['icon16.png', 'icon48.png', 'icon128.png'].forEach((icon) => {
          copyFileSync(
            resolve(__dirname, 'public/icons', icon),
            resolve(__dirname, 'dist/icons', icon)
          );
        });
      },
    },
  ],
  build: {
    outDir: 'dist',
  },
});

