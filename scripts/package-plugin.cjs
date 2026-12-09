const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const pluginDir = path.join(__dirname, '..', 'wordpress', 'plugins', 'omni-ai-suite');
const distDir = path.join(pluginDir, 'dist');
const distPluginDir = path.join(distDir, 'omni-ai-suite');
const zipPath = path.join(distDir, 'omni-ai-suite.zip');

// Clean previous dist build completely so stale files never linger
if (fs.existsSync(distPluginDir)) {
  fs.rmSync(distPluginDir, { recursive: true, force: true });
}
fs.mkdirSync(distPluginDir, { recursive: true });

// Copy all production plugin files and directories
const entriesToCopy = [
  'assets',
  'includes',
  'languages',
  'omni-ai-suite.php',
  'uninstall.php',
  'readme.txt',
];

for (const entry of entriesToCopy) {
  const src = path.join(pluginDir, entry);
  const dest = path.join(distPluginDir, entry);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, { recursive: true });
  }
}

// Delete existing zip if exists
if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath);
}

// Compress using PowerShell Compress-Archive
console.log('Compressing plugin archive...');
const psCommand = `powershell -NoProfile -Command "Compress-Archive -Path '${distPluginDir}' -DestinationPath '${zipPath}' -Force"`;
execSync(psCommand, { stdio: 'inherit' });

console.log('Done! Zip size:', fs.statSync(zipPath).size, 'bytes');
