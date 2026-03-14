// src/renderer/scripts/app.js — PhoneBridge Frontend App
'use strict';

const API = window.PhoneBridge;

// ─── State ────────────────────────────────────────────────────────────────────
let state = {
  currentPage: 'dashboard',
  device: null,
  devices: [],
  files: { path: '/', items: [] },
  apps: [],
  notifications: [],
};

// ─── Toast ────────────────────────────────────────────────────────────────────
function toast(msg, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ─── Navigation ───────────────────────────────────────────────────────────────
function navigate(page) {
  state.currentPage = page;
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });
  renderPage(page);
}

document.querySelectorAll('.nav-item').forEach(el => {
  el.addEventListener('click', () => navigate(el.dataset.page));
});

// ─── Window Controls ──────────────────────────────────────────────────────────
document.getElementById('btn-minimize').addEventListener('click', () => API.window.minimize());
document.getElementById('btn-maximize').addEventListener('click', () => API.window.maximize());
document.getElementById('btn-close').addEventListener('click', () => API.window.close());

// ─── Device Events ────────────────────────────────────────────────────────────
API.device.onConnected((device) => {
  state.device = device;
  state.devices.push(device);
  updateDevicePanel(device);
  toast(`📱 ${device.DeviceName} connected`, 'success');
  if (state.currentPage === 'dashboard') renderPage('dashboard');
});

API.device.onDisconnected((udid) => {
  state.devices = state.devices.filter(d => d.udid !== udid);
  if (state.device?.udid === udid) {
    state.device = state.devices[0] || null;
  }
  updateDevicePanel(state.device);
  toast('Device disconnected', 'error');
  if (state.currentPage === 'dashboard') renderPage('dashboard');
});

API.notifications.onNew((notif) => {
  state.notifications.unshift(notif);
  if (state.currentPage === 'notifications') renderPage('notifications');
});

function updateDevicePanel(device) {
  const nameEl = document.getElementById('device-name');
  const iosEl = document.getElementById('device-ios');
  const dot = document.getElementById('connection-dot');
  const headerDevice = document.getElementById('titlebar-device');
  const headerName = document.getElementById('device-name-header');

  if (device) {
    nameEl.textContent = device.DeviceName || 'iPhone';
    iosEl.textContent = `iOS ${device.ProductVersion || '?'} · ${device.ProductType || 'iPhone'}`;
    dot.className = 'dot-connected';
    headerDevice.classList.remove('hidden');
    headerName.textContent = device.DeviceName || 'iPhone';
  } else {
    nameEl.textContent = 'No Device';
    iosEl.textContent = 'Connect your iPhone';
    dot.className = 'dot-disconnected';
    headerDevice.classList.add('hidden');
  }
}

// ─── Page Renderer ────────────────────────────────────────────────────────────
function renderPage(page) {
  const content = document.getElementById('content');
  switch (page) {
    case 'dashboard':     content.innerHTML = pageDashboard(); break;
    case 'files':         content.innerHTML = pageFiles(); setupFilesEvents(); break;
    case 'apps':          content.innerHTML = pageApps(); loadApps(); break;
    case 'email':         content.innerHTML = pageEmail(); setupEmailEvents(); break;
    case 'notifications': content.innerHTML = pageNotifications(); break;
    case 'clipboard':     content.innerHTML = pageClipboard(); setupClipboardEvents(); break;
    case 'screenshot':    content.innerHTML = pageScreenshot(); setupScreenshotEvents(); break;
    case 'settings':      content.innerHTML = pageSettings(); setupSettingsEvents(); break;
    default:              content.innerHTML = '<div class="empty-state"><p>Page not found</p></div>';
  }
}

// ─── Pages ────────────────────────────────────────────────────────────────────

function noDevicePrompt() {
  return `<div id="connect-prompt">
    <div class="connect-icon">
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <rect x="5" y="1" width="14" height="22" rx="3"/>
        <circle cx="12" cy="19" r="1" fill="currentColor"/>
        <line x1="9" y1="4" x2="15" y2="4" stroke-linecap="round"/>
      </svg>
    </div>
    <div class="connect-title">No iPhone Connected</div>
    <div class="connect-steps">
      1. Connect your iPhone with a USB cable<br>
      2. Unlock your iPhone<br>
      3. Tap "Trust This Computer" on the device<br>
      4. PhoneBridge will detect it automatically
    </div>
  </div>`;
}

function pageDashboard() {
  if (!state.device) return noDevicePrompt();
  const d = state.device;
  return `
  <div class="page-header">
    <div class="page-title">Dashboard</div>
    <div class="page-subtitle">Overview for ${d.DeviceName}</div>
  </div>
  <div class="stat-grid">
    <div class="stat-card">
      <div class="stat-label">Device</div>
      <div class="stat-value" style="font-size:15px">${d.DeviceName || 'iPhone'}</div>
      <div class="stat-sub">${d.ProductType || ''}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">iOS Version</div>
      <div class="stat-value">${d.ProductVersion || '?'}</div>
      <div class="stat-sub">Installed</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Serial</div>
      <div class="stat-value" style="font-size:12px;font-family:var(--font-mono)">${(d.SerialNumber || 'N/A').substring(0,12)}</div>
      <div class="stat-sub">Serial Number</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Connection</div>
      <div class="stat-value" style="font-size:15px">USB</div>
      <div class="stat-sub"><span class="badge badge-green">● Active</span></div>
    </div>
  </div>
  <div class="two-col section-gap">
    <div class="card">
      <div class="card-title">Quick Actions</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button class="btn btn-secondary" onclick="navigate('files')">📁 Browse Files</button>
        <button class="btn btn-secondary" onclick="navigate('apps')">📱 Manage Apps</button>
        <button class="btn btn-secondary" onclick="navigate('email')">📧 Send Email</button>
        <button class="btn btn-secondary" onclick="navigate('screenshot')">📸 Take Screenshot</button>
      </div>
    </div>
    <div class="card">
      <div class="card-title">Device Details</div>
      <div style="font-family:var(--font-mono);font-size:11px;line-height:2">
        ${Object.entries(d)
          .filter(([k]) => ['DeviceName','ProductType','ProductVersion','ModelNumber','WiFiAddress','BluetoothAddress'].includes(k))
          .map(([k,v]) => `<div><span style="color:var(--text-dim)">${k}:</span> <span style="color:var(--accent)">${v}</span></div>`)
          .join('')}
      </div>
    </div>
  </div>`;
}

function pageFiles() {
  if (!state.device) return noDevicePrompt();
  return `
  <div class="page-header">
    <div class="page-title">File Transfer</div>
    <div class="page-subtitle">Browse and transfer files between your iPhone and this computer</div>
  </div>
  <div style="display:flex;gap:10px;margin-bottom:16px;align-items:center">
    <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-secondary);background:var(--bg-card);border:1px solid var(--border);padding:6px 12px;border-radius:6px;flex:1" id="path-display">/</div>
    <button class="btn btn-primary" id="btn-upload">⬆ Upload</button>
    <button class="btn btn-secondary" id="btn-mkdir">+ New Folder</button>
    <button class="btn btn-secondary" id="btn-refresh-files">↻ Refresh</button>
  </div>
  <div class="table-wrapper" id="files-table-wrapper">
    <div class="empty-state">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 3h7l2 3h9v13H3z"/></svg>
      <div class="empty-state-title">Loading files...</div>
      <div class="empty-state-sub">Fetching device file system</div>
    </div>
  </div>`;
}

function setupFilesEvents() {
  loadFiles('/');
  document.getElementById('btn-refresh-files')?.addEventListener('click', () => loadFiles(state.files.path));
  document.getElementById('btn-upload')?.addEventListener('click', async () => {
    if (!state.device) return;
    const result = await API.files.upload(state.device.udid, state.files.path);
    if (result) { toast('Files uploaded!', 'success'); loadFiles(state.files.path); }
  });
  document.getElementById('btn-mkdir')?.addEventListener('click', async () => {
    const name = prompt('New folder name:');
    if (!name || !state.device) return;
    await API.files.mkdir(state.device.udid, state.files.path + name + '/');
    toast('Folder created', 'success');
    loadFiles(state.files.path);
  });
}

async function loadFiles(dir) {
  if (!state.device) return;
  state.files.path = dir;
  const el = document.getElementById('path-display');
  if (el) el.textContent = dir;
  const wrapper = document.getElementById('files-table-wrapper');
  if (!wrapper) return;
  wrapper.innerHTML = '<div class="empty-state"><div class="empty-state-title">Loading...</div></div>';

  const items = await API.files.list(state.device.udid, dir).catch(() => []);
  state.files.items = items;

  if (!items.length) {
    wrapper.innerHTML = `<div class="empty-state"><div class="empty-state-title">Empty folder</div><div class="empty-state-sub">No files found at ${dir}</div></div>`;
    return;
  }

  wrapper.innerHTML = `<table>
    <thead><tr><th></th><th>Name</th><th>Size</th><th>Modified</th><th>Actions</th></tr></thead>
    <tbody>
      ${items.map(item => `
        <tr>
          <td><div class="file-icon ${item.type === 'directory' ? 'file-icon-folder' : getIconClass(item.name)}">${item.type === 'directory' ? '📁' : getFileEmoji(item.name)}</div></td>
          <td style="cursor:pointer;color:var(--accent)" data-path="${item.path}" data-type="${item.type}">${item.name}</td>
          <td>${item.type === 'directory' ? '—' : formatSize(item.size)}</td>
          <td style="color:var(--text-dim)">${item.modified || '—'}</td>
          <td>
            ${item.type !== 'directory' ? `<button class="btn btn-secondary" style="padding:4px 8px;font-size:11px" data-download="${item.path}">⬇ Download</button>` : ''}
            <button class="btn btn-danger" style="padding:4px 8px;font-size:11px;margin-left:4px" data-delete="${item.path}">✕</button>
          </td>
        </tr>`).join('')}
    </tbody>
  </table>`;

  // Events
  wrapper.querySelectorAll('[data-type="directory"]').forEach(el => {
    el.addEventListener('click', () => loadFiles(el.dataset.path));
  });
  wrapper.querySelectorAll('[data-download]').forEach(el => {
    el.addEventListener('click', async () => {
      const r = await API.files.download(state.device.udid, el.dataset.download);
      if (r) toast('Download saved!', 'success');
    });
  });
  wrapper.querySelectorAll('[data-delete]').forEach(el => {
    el.addEventListener('click', async () => {
      if (!confirm('Delete this file?')) return;
      await API.files.delete(state.device.udid, el.dataset.delete);
      toast('Deleted', 'success');
      loadFiles(state.files.path);
    });
  });
}

function getIconClass(name) {
  const ext = name.split('.').pop().toLowerCase();
  if (['jpg','jpeg','png','gif','webp','heic'].includes(ext)) return 'file-icon-img';
  if (['pdf'].includes(ext)) return 'file-icon-pdf';
  if (['doc','docx','txt','pages'].includes(ext)) return 'file-icon-doc';
  return 'file-icon-other';
}

function getFileEmoji(name) {
  const ext = name.split('.').pop().toLowerCase();
  if (['jpg','jpeg','png','gif','webp','heic'].includes(ext)) return '🖼';
  if (['pdf'].includes(ext)) return '📄';
  if (['doc','docx','txt','pages'].includes(ext)) return '📝';
  if (['zip','rar','7z'].includes(ext)) return '🗜';
  return '📄';
}

function formatSize(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B','KB','MB','GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i];
}

// ─── Apps Page ─────────────────────────────────────────────────────────────────

function pageApps() {
  if (!state.device) return noDevicePrompt();
  return `
  <div class="page-header">
    <div class="page-title">Apps</div>
    <div class="page-subtitle">Launch and manage iPhone apps remotely</div>
  </div>
  <div style="margin-bottom:16px;display:flex;gap:10px">
    <input type="text" id="app-search" placeholder="Search apps..." style="max-width:280px">
    <button class="btn btn-secondary" id="btn-reload-apps">↻ Reload</button>
  </div>
  <div id="apps-grid" class="app-grid">
    <div class="empty-state"><div class="empty-state-title">Loading apps...</div></div>
  </div>`;
}

async function loadApps() {
  if (!state.device) return;
  const grid = document.getElementById('apps-grid');
  if (!grid) return;

  const apps = await API.apps.list(state.device.udid).catch(() => []);
  state.apps = apps;

  document.getElementById('btn-reload-apps')?.addEventListener('click', loadApps);
  document.getElementById('app-search')?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('.app-card').forEach(card => {
      card.style.display = card.dataset.name.includes(q) ? '' : 'none';
    });
  });

  renderAppGrid(apps);
}

function renderAppGrid(apps) {
  const grid = document.getElementById('apps-grid');
  if (!grid) return;

  if (!apps.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-state-title">No apps found</div>
      <div class="empty-state-sub">Make sure your device is unlocked</div>
    </div>`;
    return;
  }

  const knownIcons = {
    'com.apple.mobilemail': '📧', 'com.apple.mobilesafari': '🌐',
    'com.apple.mobilephone': '📞', 'com.apple.MobileSMS': '💬',
    'com.apple.Maps': '🗺', 'com.apple.camera': '📷',
    'com.apple.mobilecal': '📅', 'com.apple.Preferences': '⚙️',
    'com.apple.mobilemusic': '🎵', 'com.apple.weather': '🌤',
  };

  grid.innerHTML = apps.map(app => `
    <div class="app-card" data-bundle="${app.bundleId}" data-name="${app.name.toLowerCase()}">
      <div class="app-card-icon">${knownIcons[app.bundleId] || '📱'}</div>
      <div class="app-card-name">${app.name}</div>
      <div class="app-card-bundle">${app.version || ''}</div>
      <button class="btn btn-primary" style="font-size:11px;padding:5px 10px;margin-top:4px" data-launch="${app.bundleId}">Launch</button>
    </div>`).join('');

  grid.querySelectorAll('[data-launch]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const bundleId = btn.dataset.launch;
      btn.textContent = 'Launching...';
      const res = await API.apps.launch(state.device.udid, bundleId).catch(err => ({ error: err.message }));
      if (res.error) { toast('Could not launch: ' + res.error, 'error'); }
      else { toast('App launched on device!', 'success'); }
      btn.textContent = 'Launch';
    });
  });
}

// ─── Email Page ───────────────────────────────────────────────────────────────

function pageEmail() {
  if (!state.device) return noDevicePrompt();
  return `
  <div class="page-header">
    <div class="page-title">Email</div>
    <div class="page-subtitle">Compose and send emails through your iPhone's Mail app</div>
  </div>
  <div class="two-col">
    <div class="card">
      <div class="card-title">Compose</div>
      <div class="form-group"><label>To</label><input type="email" id="email-to" placeholder="recipient@example.com"></div>
      <div class="form-group"><label>CC</label><input type="email" id="email-cc" placeholder="optional"></div>
      <div class="form-group"><label>Subject</label><input type="text" id="email-subject" placeholder="Subject line"></div>
      <div class="form-group"><label>Message</label><textarea id="email-body" rows="6" placeholder="Your message..."></textarea></div>
      <button class="btn btn-primary" id="btn-send-email" style="width:100%">Send via iPhone Mail</button>
    </div>
    <div class="card">
      <div class="card-title">Info</div>
      <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-secondary);line-height:1.8">
        <p>Emails are sent through your iPhone's configured Mail accounts.</p>
        <br>
        <p>Clicking Send will open the Mail compose screen on your iPhone — tap Send on the device to confirm.</p>
        <br>
        <p>Make sure your iPhone is unlocked and Mail has access to your accounts.</p>
      </div>
    </div>
  </div>`;
}

function setupEmailEvents() {
  document.getElementById('btn-send-email')?.addEventListener('click', async () => {
    const to = document.getElementById('email-to')?.value;
    const cc = document.getElementById('email-cc')?.value;
    const subject = document.getElementById('email-subject')?.value;
    const body = document.getElementById('email-body')?.value;
    if (!to || !subject) return toast('To and Subject are required', 'error');
    const btn = document.getElementById('btn-send-email');
    btn.textContent = 'Sending...'; btn.disabled = true;
    const res = await API.email.send(state.device.udid, { to, cc, subject, body }).catch(e => ({ error: e.message }));
    btn.textContent = 'Send via iPhone Mail'; btn.disabled = false;
    if (res.error) toast('Error: ' + res.error, 'error');
    else toast('Mail opened on your iPhone!', 'success');
  });
}

// ─── Notifications Page ───────────────────────────────────────────────────────

function pageNotifications() {
  if (!state.device) return noDevicePrompt();
  const notifs = state.notifications;
  return `
  <div class="page-header">
    <div class="page-title">Notifications</div>
    <div class="page-subtitle">Live notification mirror from your iPhone</div>
  </div>
  <div class="card" style="padding:0;overflow:hidden">
    ${!notifs.length
      ? `<div class="empty-state"><div class="empty-state-title">No notifications yet</div><div class="empty-state-sub">Notifications will appear here when received</div></div>`
      : notifs.map(n => `
        <div class="notif-item">
          <div class="notif-icon">🔔</div>
          <div class="notif-body">
            <div class="notif-app">${n.app || 'System'}</div>
            <div class="notif-title">${n.title || 'Notification'}</div>
            <div class="notif-text">${n.body || n.raw || ''}</div>
          </div>
          <div class="notif-time">${new Date(n.timestamp).toLocaleTimeString()}</div>
        </div>`).join('')}
  </div>`;
}

// ─── Clipboard Page ───────────────────────────────────────────────────────────

function pageClipboard() {
  if (!state.device) return noDevicePrompt();
  return `
  <div class="page-header">
    <div class="page-title">Clipboard Sync</div>
    <div class="page-subtitle">Share clipboard content between iPhone and this computer</div>
  </div>
  <div class="two-col">
    <div class="card">
      <div class="card-title">From iPhone → Computer</div>
      <div class="form-group">
        <textarea id="device-clipboard" rows="5" placeholder="Click 'Get from iPhone' to fetch clipboard..." readonly style="opacity:0.7"></textarea>
      </div>
      <button class="btn btn-secondary" id="btn-get-clipboard">⬇ Get from iPhone</button>
    </div>
    <div class="card">
      <div class="card-title">From Computer → iPhone</div>
      <div class="form-group">
        <textarea id="host-clipboard" rows="5" placeholder="Type or paste content to send to iPhone..."></textarea>
      </div>
      <button class="btn btn-primary" id="btn-set-clipboard">⬆ Send to iPhone</button>
    </div>
  </div>`;
}

function setupClipboardEvents() {
  document.getElementById('btn-get-clipboard')?.addEventListener('click', async () => {
    const res = await API.clipboard.get(state.device.udid).catch(() => null);
    if (res) {
      document.getElementById('device-clipboard').value = res.text || '';
      toast('Clipboard fetched!', 'success');
    } else {
      toast('Could not get clipboard', 'error');
    }
  });
  document.getElementById('btn-set-clipboard')?.addEventListener('click', async () => {
    const text = document.getElementById('host-clipboard')?.value;
    if (!text) return toast('Enter text to send', 'error');
    await API.clipboard.set(state.device.udid, text);
    toast('Clipboard synced to iPhone!', 'success');
  });
}

// ─── Screenshot Page ──────────────────────────────────────────────────────────

function pageScreenshot() {
  if (!state.device) return noDevicePrompt();
  return `
  <div class="page-header">
    <div class="page-title">Screenshot</div>
    <div class="page-subtitle">Capture your iPhone's current screen</div>
  </div>
  <div style="display:flex;gap:10px;margin-bottom:16px">
    <button class="btn btn-primary" id="btn-screenshot">📸 Take Screenshot</button>
    <button class="btn btn-secondary" id="btn-save-screenshot" disabled>💾 Save Image</button>
  </div>
  <div id="screenshot-preview">
    <div class="empty-state">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21,15 16,10 5,21"/></svg>
      <div class="empty-state-title">No Screenshot</div>
      <div class="empty-state-sub">Click "Take Screenshot" to capture the screen</div>
    </div>
  </div>`;
}

let lastScreenshot = null;
function setupScreenshotEvents() {
  document.getElementById('btn-screenshot')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-screenshot');
    btn.textContent = 'Capturing...'; btn.disabled = true;
    const res = await API.apps.screenshot(state.device.udid).catch(e => ({ error: e.message }));
    btn.textContent = '📸 Take Screenshot'; btn.disabled = false;
    if (res.error) return toast('Screenshot failed: ' + res.error, 'error');
    lastScreenshot = res;
    const preview = document.getElementById('screenshot-preview');
    preview.innerHTML = `<img src="data:image/png;base64,${res.base64}" alt="Screenshot">`;
    document.getElementById('btn-save-screenshot').disabled = false;
    toast('Screenshot captured!', 'success');
  });
  document.getElementById('btn-save-screenshot')?.addEventListener('click', () => {
    if (!lastScreenshot) return;
    const a = document.createElement('a');
    a.href = `data:image/png;base64,${lastScreenshot.base64}`;
    a.download = lastScreenshot.filename || 'screenshot.png';
    a.click();
  });
}

// ─── Settings Page ────────────────────────────────────────────────────────────

function pageSettings() {
  return `
  <div class="page-header">
    <div class="page-title">Settings</div>
    <div class="page-subtitle">Configure PhoneBridge preferences</div>
  </div>
  <div style="max-width:560px;display:flex;flex-direction:column;gap:16px">
    <div class="card">
      <div class="card-title">Connection</div>
      <div class="form-group">
        <label>Connection Mode</label>
        <select id="setting-connection">
          <option value="usb">USB Only</option>
          <option value="wifi">Wi-Fi (after USB pair)</option>
          <option value="both">USB + Wi-Fi</option>
        </select>
      </div>
      <div class="form-group">
        <label>Poll Interval (ms)</label>
        <input type="text" id="setting-poll" placeholder="3000">
      </div>
    </div>
    <div class="card">
      <div class="card-title">Notifications</div>
      <div class="form-group">
        <label>Mirror Notifications</label>
        <select id="setting-notif">
          <option value="1">Enabled</option>
          <option value="0">Disabled</option>
        </select>
      </div>
    </div>
    <div class="card">
      <div class="card-title">About</div>
      <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-secondary);line-height:2">
        <div>PhoneBridge v1.0.0</div>
        <div>Unofficial iOS ↔ Desktop Bridge</div>
        <div style="color:var(--text-dim);margin-top:4px">Not affiliated with Apple Inc.</div>
        <a href="#" id="link-github" style="color:var(--accent)">GitHub Repository</a>
      </div>
    </div>
    <button class="btn btn-primary" id="btn-save-settings" style="align-self:flex-start">Save Settings</button>
  </div>`;
}

function setupSettingsEvents() {
  document.getElementById('btn-save-settings')?.addEventListener('click', () => {
    toast('Settings saved', 'success');
  });
  document.getElementById('link-github')?.addEventListener('click', (e) => {
    e.preventDefault();
    API.shell.openExternal('https://github.com/yourusername/phonebridge');
  });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
(async function init() {
  // Load already-connected devices
  const devices = await API.device.list().catch(() => []);
  if (devices.length) {
    state.devices = devices;
    state.device = devices[0];
    updateDevicePanel(state.device);
  }
  renderPage('dashboard');
})();
