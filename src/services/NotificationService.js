// src/services/NotificationService.js
'use strict';

const { execFile } = require('child_process');

class NotificationService {
  constructor() {
    this._recent = new Map(); // udid → notification[]
  }

  static getRecent(udid) {
    return NotificationService._store.get(udid) || [];
  }

  static addNotification(udid, notification) {
    if (!NotificationService._store.has(udid)) {
      NotificationService._store.set(udid, []);
    }
    const list = NotificationService._store.get(udid);
    list.unshift({ ...notification, id: Date.now() });
    if (list.length > 100) list.pop();
  }
}

NotificationService._store = new Map();
module.exports = NotificationService;
