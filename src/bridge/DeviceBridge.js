// src/bridge/DeviceBridge.js — Core USB/Wi-Fi Device Bridge
'use strict';

const EventEmitter = require('events');
const { execFile, spawn } = require('child_process');
const path = require('path');
const os = require('os');
const fs = require('fs');

/**
 * DeviceBridge
 * Wraps libimobiledevice CLI tools and the usbmuxd socket
 * to detect, pair, and communicate with iOS devices.
 */
class DeviceBridge extends EventEmitter {
  constructor() {
    super();
    this._devices = new Map();       // udid → deviceInfo
    this._pollTimer = null;
    this._notifListeners = new Map(); // udid → process
    this._platform = process.platform;
  }

  // ─── Lifecycle ─────────────────────────────────────────────────────────────

  async startListening() {
    await this._pollDevices();
    this._pollTimer = setInterval(() => this._pollDevices(), 3000);
    console.log('[DeviceBridge] Started polling for iOS devices...');
  }

  async stop() {
    if (this._pollTimer) clearInterval(this._pollTimer);
    for (const [udid, proc] of this._notifListeners) {
      proc.kill();
      this._notifListeners.delete(udid);
    }
    console.log('[DeviceBridge] Stopped.');
  }

  // ─── Device Detection ──────────────────────────────────────────────────────

  async _pollDevices() {
    try {
      const udids = await this._listDeviceUDIDs();
      const currentUdids = new Set(udids);
      const knownUdids = new Set(this._devices.keys());

      // New devices
      for (const udid of currentUdids) {
        if (!knownUdids.has(udid)) {
          const info = await this._fetchDeviceInfo(udid);
          this._devices.set(udid, info);
          this._startNotificationListener(udid);
          this.emit('device:connected', info);
          console.log(`[DeviceBridge] Device connected: ${info.DeviceName} (${udid})`);
        }
      }

      // Disconnected devices
      for (const udid of knownUdids) {
        if (!currentUdids.has(udid)) {
          this._devices.delete(udid);
          const proc = this._notifListeners.get(udid);
          if (proc) { proc.kill(); this._notifListeners.delete(udid); }
          this.emit('device:disconnected', udid);
          console.log(`[DeviceBridge] Device disconnected: ${udid}`);
        }
      }
    } catch (err) {
      // libimobiledevice not installed yet
    }
  }

  _listDeviceUDIDs() {
    return new Promise((resolve) => {
      execFile('idevice_id', ['-l'], (err, stdout) => {
        if (err || !stdout.trim()) return resolve([]);
        resolve(stdout.trim().split('\n').map(s => s.trim()).filter(Boolean));
      });
    });
  }

  async _fetchDeviceInfo(udid) {
    return new Promise((resolve) => {
      execFile('ideviceinfo', ['-u', udid], (err, stdout) => {
        const info = { udid, DeviceName: 'iPhone', ProductType: 'iPhone', ProductVersion: 'Unknown' };
        if (!err && stdout) {
          for (const line of stdout.split('\n')) {
            const [key, ...rest] = line.split(':');
            if (key && rest.length) info[key.trim()] = rest.join(':').trim();
          }
        }
        resolve(info);
      });
    });
  }

  // ─── Notification Listener ─────────────────────────────────────────────────

  _startNotificationListener(udid) {
    try {
      const proc = spawn('idevicesyslog', ['-u', udid, '--match', 'UserNotification']);
      proc.stdout.on('data', (data) => {
        const lines = data.toString().split('\n');
        for (const line of lines) {
          if (line.includes('UserNotification')) {
            this.emit('notification', { udid, raw: line, timestamp: Date.now() });
          }
        }
      });
      proc.on('error', () => {}); // graceful if not found
      this._notifListeners.set(udid, proc);
    } catch (_) {}
  }

  // ─── Public API ────────────────────────────────────────────────────────────

  getConnectedDevices() {
    return Array.from(this._devices.values());
  }

  getDeviceInfo(udid) {
    return this._devices.get(udid) ?? null;
  }

  /**
   * Pair a newly connected device (user must tap "Trust" on the phone)
   */
  pairDevice(udid) {
    return new Promise((resolve, reject) => {
      execFile('idevicepair', ['-u', udid, 'pair'], (err, stdout) => {
        if (err) return reject(err);
        resolve(stdout.trim());
      });
    });
  }

  /**
   * Run an arbitrary idevice CLI command
   */
  runCommand(cmd, args) {
    return new Promise((resolve, reject) => {
      execFile(cmd, args, { timeout: 15000 }, (err, stdout, stderr) => {
        if (err) return reject(new Error(stderr || err.message));
        resolve(stdout);
      });
    });
  }
}

module.exports = DeviceBridge;
