// src/services/ClipboardService.js
'use strict';

const { execFile } = require('child_process');
const { clipboard } = require('electron');

class ClipboardService {
  /**
   * Get the current clipboard content from the device.
   */
  static getClipboard(udid) {
    return new Promise((resolve) => {
      execFile('idevicediagnostics', ['-u', udid, 'mobilegestalt', 'clipboard'], (err, stdout) => {
        if (err) return resolve({ text: '', error: err.message });
        resolve({ text: stdout.trim(), timestamp: Date.now() });
      });
    });
  }

  /**
   * Set clipboard content on the device AND sync to host clipboard.
   */
  static setClipboard(udid, text) {
    // Sync to host clipboard immediately
    clipboard.writeText(text);
    return new Promise((resolve) => {
      // Also push to device via automation URL
      execFile(
        'idevicedebug',
        ['-u', udid, 'openurl', `phonebridge://clipboard?text=${encodeURIComponent(text)}`],
        { timeout: 3000 },
        (err) => {
          resolve({ synced: !err, text, timestamp: Date.now() });
        }
      );
    });
  }
}

module.exports = ClipboardService;
