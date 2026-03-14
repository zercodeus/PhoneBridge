// src/main/preload.js — Secure Context Bridge
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('PhoneBridge', {
  // Window controls
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },

  // Device
  device: {
    list: () => ipcRenderer.invoke('device:list'),
    info: (udid) => ipcRenderer.invoke('device:info', udid),
    onConnected: (cb) => ipcRenderer.on('device:connected', (_, d) => cb(d)),
    onDisconnected: (cb) => ipcRenderer.on('device:disconnected', (_, udid) => cb(udid)),
  },

  // Files
  files: {
    list: (udid, remotePath) => ipcRenderer.invoke('files:list', { udid, remotePath }),
    download: (udid, remotePath) => ipcRenderer.invoke('files:download', { udid, remotePath }),
    upload: (udid, remotePath) => ipcRenderer.invoke('files:upload', { udid, remotePath }),
    delete: (udid, remotePath) => ipcRenderer.invoke('files:delete', { udid, remotePath }),
    mkdir: (udid, remotePath) => ipcRenderer.invoke('files:mkdir', { udid, remotePath }),
  },

  // Apps
  apps: {
    list: (udid) => ipcRenderer.invoke('apps:list', udid),
    launch: (udid, bundleId) => ipcRenderer.invoke('apps:launch', { udid, bundleId }),
    screenshot: (udid) => ipcRenderer.invoke('apps:screenshot', udid),
  },

  // Email
  email: {
    send: (udid, opts) => ipcRenderer.invoke('email:send', { udid, ...opts }),
    list: (udid, mailbox, limit) => ipcRenderer.invoke('email:list', { udid, mailbox, limit }),
  },

  // Clipboard
  clipboard: {
    get: (udid) => ipcRenderer.invoke('clipboard:get', udid),
    set: (udid, text) => ipcRenderer.invoke('clipboard:set', { udid, text }),
  },

  // Notifications
  notifications: {
    list: (udid) => ipcRenderer.invoke('notifications:list', udid),
    onNew: (cb) => ipcRenderer.on('notification', (_, n) => cb(n)),
  },

  // Settings
  settings: {
    get: (key) => ipcRenderer.invoke('settings:get', key),
    set: (key, value) => ipcRenderer.invoke('settings:set', { key, value }),
    getAll: () => ipcRenderer.invoke('settings:getAll'),
  },

  // Shell
  shell: {
    openExternal: (url) => ipcRenderer.send('shell:openExternal', url),
  },

  // Platform info
  platform: process.platform,
  version: process.env.npm_package_version || '1.0.0',
});
