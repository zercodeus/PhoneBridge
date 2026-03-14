// src/services/FileService.js — AFC (Apple File Conduit) File Operations
'use strict';

const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

/**
 * FileService
 * Uses ideviceafc and ifuse to browse and transfer files
 * between the host computer and an iOS device.
 */
class FileService {
  /**
   * List the contents of a directory on the device.
   * @param {string} udid
   * @param {string} remotePath - e.g. '/DCIM/', '/Documents/'
   */
  static listDirectory(udid, remotePath = '/') {
    return new Promise((resolve, reject) => {
      execFile(
        'ifuse',
        ['--list-apps', '-u', udid],
        (err, stdout) => {
          if (err) return reject(new Error('ifuse not available: ' + err.message));
          // Parse AFC directory listing
          const items = stdout
            .trim()
            .split('\n')
            .filter(Boolean)
            .map((line) => {
              const parts = line.trim().split(/\s+/);
              return {
                name: parts[parts.length - 1] || line.trim(),
                type: line.startsWith('d') ? 'directory' : 'file',
                size: parseInt(parts[4]) || 0,
                modified: parts.slice(5, 8).join(' ') || '',
                path: remotePath + (parts[parts.length - 1] || ''),
              };
            });
          resolve(items);
        }
      );
    });
  }

  /**
   * Download a file from the device to a local path.
   */
  static downloadFile(udid, remotePath, localPath) {
    return new Promise((resolve, reject) => {
      execFile(
        'idevicebackup2',
        ['-u', udid, 'restore', '--system', remotePath, localPath],
        (err, stdout) => {
          if (err) {
            // Fallback: try AFC copy
            execFile('afc-copy', ['-u', udid, 'get', remotePath, localPath], (e2) => {
              if (e2) return reject(new Error('Could not download file'));
              resolve({ localPath, remotePath, success: true });
            });
          } else {
            resolve({ localPath, remotePath, success: true });
          }
        }
      );
    });
  }

  /**
   * Upload files from the host to the device.
   * @param {string} udid
   * @param {string[]} localPaths
   * @param {string} remoteDir - destination directory on device
   */
  static uploadFiles(udid, localPaths, remoteDir = '/Documents/') {
    const results = [];
    const promises = localPaths.map((localPath) => {
      const filename = path.basename(localPath);
      const remoteDest = remoteDir + filename;
      return new Promise((resolve) => {
        execFile(
          'ifuse',
          ['-u', udid, '--copy-to', remoteDest, localPath],
          (err) => {
            results.push({ localPath, remoteDest, success: !err, error: err?.message });
            resolve();
          }
        );
      });
    });
    return Promise.all(promises).then(() => results);
  }

  /**
   * Delete a file on the device.
   */
  static deleteFile(udid, remotePath) {
    return new Promise((resolve, reject) => {
      execFile('ideviceafc', ['-u', udid, 'remove', remotePath], (err) => {
        if (err) return reject(new Error('Could not delete: ' + err.message));
        resolve({ remotePath, deleted: true });
      });
    });
  }

  /**
   * Create a directory on the device.
   */
  static createDirectory(udid, remotePath) {
    return new Promise((resolve, reject) => {
      execFile('ideviceafc', ['-u', udid, 'mkdir', remotePath], (err) => {
        if (err) return reject(new Error('Could not create directory: ' + err.message));
        resolve({ remotePath, created: true });
      });
    });
  }
}

module.exports = FileService;
