#!/usr/bin/env node
// scripts/setup.js — Auto-install dependencies for PhoneBridge
'use strict';

const { execSync, spawnSync } = require('child_process');
const os = require('os');
const platform = os.platform();

const colors = {
  reset: '\x1b[0m', green: '\x1b[32m', yellow: '\x1b[33m',
  red: '\x1b[31m', cyan: '\x1b[36m', bold: '\x1b[1m',
};

const log = (msg, color = '') => console.log(`${color}${msg}${colors.reset}`);
const run = (cmd, opts = {}) => {
  log(`  → ${cmd}`, colors.cyan);
  return spawnSync(cmd, { shell: true, stdio: 'inherit', ...opts });
};

log('\n╔══════════════════════════════════════╗', colors.bold);
log('║   PhoneBridge — Setup Wizard          ║', colors.bold);
log('╚══════════════════════════════════════╝\n', colors.bold);

// Check Node version
const nodeVersion = parseInt(process.version.slice(1).split('.')[0]);
if (nodeVersion < 18) {
  log(`✗ Node.js v18+ required. You have ${process.version}`, colors.red);
  process.exit(1);
}
log(`✓ Node.js ${process.version}`, colors.green);

// Install npm deps
log('\n[1/3] Installing npm dependencies...', colors.yellow);
run('npm install');

if (platform === 'darwin') {
  // macOS
  log('\n[2/3] Installing macOS dependencies via Homebrew...', colors.yellow);
  try {
    execSync('which brew', { stdio: 'ignore' });
    log('✓ Homebrew found', colors.green);
  } catch {
    log('Installing Homebrew...', colors.yellow);
    run('/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"');
  }
  run('brew install libimobiledevice ideviceinstaller ifuse');
  run('brew install --cask osxfuse');

} else if (platform === 'win32') {
  log('\n[2/3] Windows setup...', colors.yellow);
  log('  Checking for iTunes / Apple drivers...', colors.cyan);
  log('  → If iTunes is NOT installed, please download Apple Drivers from:', colors.yellow);
  log('    https://support.apple.com/en-us/HT210384', colors.cyan);
  log('\n  Installing libimobiledevice for Windows...', colors.yellow);
  run('npm install -g windows-build-tools --vs2019');

} else {
  // Linux
  log('\n[2/3] Installing Linux dependencies...', colors.yellow);
  run('sudo apt-get update && sudo apt-get install -y libimobiledevice-utils ifuse usbmuxd ideviceinstaller');
  run('sudo systemctl enable --now usbmuxd');
}

log('\n[3/3] Setup complete!', colors.green);
log('\n╔══════════════════════════════════════╗', colors.bold);
log('║  Run: npm start  to launch PhoneBridge  ║', colors.bold);
log('╚══════════════════════════════════════╝\n', colors.bold);
log('Connect your iPhone with a USB cable, unlock it, and trust this computer.\n', colors.cyan);
