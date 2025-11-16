import { copyFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

// Copy manifest.json
copyFileSync(
  resolve(projectRoot, 'public/manifest.json'),
  resolve(projectRoot, 'dist/manifest.json')
);

console.log('✓ Copied manifest.json');

// Copy icons
const iconsDir = resolve(projectRoot, 'dist/icons');
if (!existsSync(iconsDir)) {
  mkdirSync(iconsDir, { recursive: true });
}

['icon16.png', 'icon48.png', 'icon128.png'].forEach((icon) => {
  copyFileSync(
    resolve(projectRoot, 'public/icons', icon),
    resolve(projectRoot, 'dist/icons', icon)
  );
});

console.log('✓ Copied icons');

// Copy popup files
['popup.html', 'popup.css', 'popup.js'].forEach((file) => {
  copyFileSync(
    resolve(projectRoot, 'public', file),
    resolve(projectRoot, 'dist', file)
  );
});

console.log('✓ Copied popup files');
console.log('✓ All static files copied successfully');

