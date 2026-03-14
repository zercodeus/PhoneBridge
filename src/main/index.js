// src/main/index.js — PhoneBridge Main Process
'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const Store = require('electron-store');
const DeviceBridge = require('../bridge/DeviceBridge');
const FileService = require('../services/FileService');
const EmailService = require('../services/EmailService');
const AppService = require('../services/AppService');
const ClipboardService = require('../services/ClipboardService');
const NotificationService = require('../services/NotificationService');

const store = new Store();
let mainWindow = null;
let tray = null;
let bridge = null;

// ─── Window Creation ────────────────────────────────────────────────────────

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 600,
    frame: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    backgroundColor: '#0d0d0f',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    icon: path.join(__dirname, '../../assets/icons/icon.png'),
    show: false,
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (process.env.NODE_ENV === 'development') {
      mainWindow.webContents.openDevTools();
    }
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

// ─── Tray ────────────────────────────────────────────────────────────────────

function createTray() {
  const iconPath = path.join(__dirname, '../../assets/icons/tray.png');
  tray = new Tray(nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }));
  const menu = Menu.buildFromTemplate([
    { label: 'Open PhoneBridge', click: () => mainWindow?.show() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);
  tray.setToolTip('PhoneBridge');
  tray.setContextMenu(menu);
  tray.on('double-click', () => mainWindow?.show());
}

// ─── App Lifecycle ───────────────────────────────────────────────────────────

app.whenReady().then(async () => {
  createMainWindow();
  createTray();

  bridge = new DeviceBridge();
  bridge.on('device:connected', (device) => {
    mainWindow?.webContents.send('device:connected', device);
  });
  bridge.on('device:disconnected', (udid) => {
    mainWindow?.webContents.send('device:disconnected', udid);
  });
  bridge.on('notification', (notification) => {
    mainWindow?.webContents.send('notification', notification);
  });

  await bridge.startListening();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (!mainWindow) createMainWindow();
});

app.on('before-quit', async () => {
  await bridge?.stop();
});

// ─── IPC Handlers ────────────────────────────────────────────────────────────

// Window controls
ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize();
  else mainWindow?.maximize();
});
ipcMain.on('window:close', () => mainWindow?.close());

// Device info
ipcMain.handle('device:list', async () => bridge?.getConnectedDevices() ?? []);
ipcMain.handle('device:info', async (_, udid) => bridge?.getDeviceInfo(udid));

// File operations
ipcMain.handle('files:list', async (_, { udid, remotePath }) => {
  return FileService.listDirectory(udid, remotePath);
});
ipcMain.handle('files:download', async (_, { udid, remotePath }) => {
  const savePath = await dialog.showSaveDialog({ defaultPath: path.basename(remotePath) });
  if (savePath.canceled) return null;
  return FileService.downloadFile(udid, remotePath, savePath.filePath);
});
ipcMain.handle('files:upload', async (_, { udid, remotePath }) => {
  const result = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'] });
  if (result.canceled) return null;
  return FileService.uploadFiles(udid, result.filePaths, remotePath);
});
ipcMain.handle('files:delete', async (_, { udid, remotePath }) => {
  return FileService.deleteFile(udid, remotePath);
});
ipcMain.handle('files:mkdir', async (_, { udid, remotePath }) => {
  return FileService.createDirectory(udid, remotePath);
});

// App operations
ipcMain.handle('apps:list', async (_, udid) => AppService.listApps(udid));
ipcMain.handle('apps:launch', async (_, { udid, bundleId }) => AppService.launchApp(udid, bundleId));
ipcMain.handle('apps:screenshot', async (_, udid) => AppService.takeScreenshot(udid));

// Email
ipcMain.handle('email:send', async (_, { udid, to, subject, body, cc, bcc }) => {
  return EmailService.sendEmail(udid, { to, subject, body, cc, bcc });
});
ipcMain.handle('email:list', async (_, { udid, mailbox, limit }) => {
  return EmailService.listEmails(udid, mailbox, limit);
});

// Clipboard
ipcMain.handle('clipboard:get', async (_, udid) => ClipboardService.getClipboard(udid));
ipcMain.handle('clipboard:set', async (_, { udid, text }) => ClipboardService.setClipboard(udid, text));

// Notifications
ipcMain.handle('notifications:list', async (_, udid) => NotificationService.getRecent(udid));

// Settings
ipcMain.handle('settings:get', (_, key) => store.get(key));
ipcMain.handle('settings:set', (_, { key, value }) => store.set(key, value));
ipcMain.handle('settings:getAll', () => store.store);

// Open external links safely
ipcMain.on('shell:openExternal', (_, url) => {
  if (url.startsWith('https://')) shell.openExternal(url);
});
