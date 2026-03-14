// src/services/AppService.js — Launch Apps, Take Screenshots
'use strict';

const { execFile } = require('child_process');
const path = require('path');
const os = require('os');
const fs = require('fs');

class AppService {
  /**
   * List all installed apps on the device.
   * Returns an array of { bundleId, name, version, type }
   */
  static listApps(udid) {
    return new Promise((resolve) => {
      execFile('ideviceinstaller', ['-u', udid, '-l', '-o', 'xml'], (err, stdout) => {
        if (err || !stdout) return resolve([]);
        // Parse the plist output
        const apps = [];
        const bundleRegex = /CFBundleIdentifier.*?<string>(.*?)<\/string>/gs;
        const nameRegex = /CFBundleDisplayName.*?<string>(.*?)<\/string>/gs;
        const versionRegex = /CFBundleShortVersionString.*?<string>(.*?)<\/string>/gs;

        let bm, nm, vm;
        const bundles = [], names = [], versions = [];

        while ((bm = bundleRegex.exec(stdout))) bundles.push(bm[1]);
        while ((nm = nameRegex.exec(stdout))) names.push(nm[1]);
        while ((vm = versionRegex.exec(stdout))) versions.push(vm[1]);

        for (let i = 0; i < bundles.length; i++) {
          apps.push({
            bundleId: bundles[i],
            name: names[i] || bundles[i],
            version: versions[i] || '?',
            icon: null, // icon fetch is separate
          });
        }

        resolve(apps);
      });
    });
  }

  /**
   * Launch an app on the device by bundle ID using debugserver proxy.
   */
  static launchApp(udid, bundleId) {
    return new Promise((resolve, reject) => {
      execFile(
        'idevicedebug',
        ['-u', udid, 'run', bundleId],
        { timeout: 8000 },
        (err, stdout) => {
          if (err && !stdout?.includes('OK')) {
            // Attempt via ios-deploy fallback
            execFile('ios-deploy', ['--id', udid, '--bundle_id', bundleId, '--justlaunch'], (e2) => {
              if (e2) return reject(new Error(`Cannot launch ${bundleId}`));
              resolve({ bundleId, launched: true, method: 'ios-deploy' });
            });
          } else {
            resolve({ bundleId, launched: true, method: 'idevicedebug' });
          }
        }
      );
    });
  }

  /**
   * Take a screenshot of the device's current screen.
   * Returns the local file path of the saved screenshot.
   */
  static takeScreenshot(udid) {
    return new Promise((resolve, reject) => {
      const filename = `screenshot_${Date.now()}.png`;
      const outPath = path.join(os.tmpdir(), filename);

      execFile('idevicescreenshot', ['-u', udid, outPath], (err) => {
        if (err) return reject(new Error('Screenshot failed: ' + err.message));
        // Read file and return as base64
        fs.readFile(outPath, (readErr, data) => {
          if (readErr) return reject(readErr);
          resolve({
            path: outPath,
            base64: data.toString('base64'),
            filename,
            timestamp: Date.now(),
          });
        });
      });
    });
  }

  /**
   * Uninstall an app from the device.
   */
  static uninstallApp(udid, bundleId) {
    return new Promise((resolve, reject) => {
      execFile('ideviceinstaller', ['-u', udid, '-U', bundleId], (err, stdout) => {
        if (err) return reject(new Error('Uninstall failed: ' + err.message));
        resolve({ bundleId, uninstalled: true });
      });
    });
  }
}

module.exports = AppService;
