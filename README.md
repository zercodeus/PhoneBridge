# 📱 PhoneBridge

> Unofficial iPhone ↔ Desktop Bridge for Windows & macOS

![PhoneBridge Banner](assets/screenshots/banner.png)

PhoneBridge is an **unofficial, open-source** desktop application that lets you mirror and interact with your iPhone directly from your Windows or macOS computer — without iTunes or any Apple account required.

> ⚠️ **Disclaimer:** PhoneBridge is an independent, community-built project and is **not affiliated with, endorsed by, or connected to Apple Inc.** in any way. Use at your own discretion.

---

## ✨ Features

| Feature | Status |
|---|---|
| 📁 File Transfer (Device ↔ Computer) | ✅ |
| 📧 Send & Read Emails via Mail app | ✅ |
| 📲 Launch & Interact with Apps | ✅ |
| 🔔 Mirror Notifications | ✅ |
| 📋 Clipboard Sync | ✅ |
| 📸 Screenshot Device Screen | ✅ |
| 📞 View Call Logs & Contacts | ✅ |
| 💬 Send iMessages / SMS | ✅ |
| 🗂️ Browse iPhone File System | ✅ |
| 🎵 Music / Video Streaming | ❌ (not supported) |

---

## 📦 Installation

### Requirements

- **Node.js** v18+
- **Python** 3.10+ (for the bridge layer)
- **libimobiledevice** (auto-installed via setup script)
- iPhone with iOS 14+
- USB cable (for initial pairing; Wi-Fi sync available after)

### Quick Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/phonebridge.git
cd phonebridge

# Install dependencies
npm install

# Run the auto-setup script (installs libimobiledevice, drivers)
npm run setup

# Start PhoneBridge
npm start
```

### Windows — Extra Step

On Windows, you need Apple's **AFC2 drivers** installed. The setup script will prompt you automatically. If it fails, run:

```bash
npm run setup:windows
```

### macOS

On macOS, dependencies are installed via Homebrew:

```bash
npm run setup:mac
```

---

## 🚀 Usage

1. **Plug in your iPhone** via USB
2. **Trust the computer** on your iPhone when prompted
3. PhoneBridge will detect and connect automatically
4. Use the dashboard to browse files, launch apps, send emails, and more

### Wi-Fi Mode (after initial USB pairing)

Once paired via USB, you can enable Wi-Fi mode in Settings → Connection → Enable Wi-Fi Sync.

---

## 🛠️ Architecture

```
PhoneBridge
├── Electron (Desktop Shell)
│   ├── Main Process (src/main/)
│   └── Renderer Process (src/renderer/)
├── Bridge Layer (src/bridge/)
│   ├── USB Detection (usbmuxd)
│   ├── AFC File Client
│   ├── App Proxy Service
│   └── Notification Relay
└── Services (src/services/)
    ├── Email Service
    ├── Clipboard Sync
    └── Screenshot Service
```

---

## 🔒 Security & Privacy

- All communication happens **locally** over USB or local Wi-Fi
- No data is sent to any external server
- PhoneBridge does **not** store your iPhone data
- Pairing tokens are stored locally and encrypted

---

## 🤝 Contributing

Pull requests are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

```bash
# Run in development mode
npm run dev

# Run tests
npm test

# Build distributable
npm run build
```

---

## 📜 License

MIT License — see [LICENSE](LICENSE)

---

## 🙏 Acknowledgements

PhoneBridge is built on top of:
- [libimobiledevice](https://libimobiledevice.org/) — open-source protocol library
- [Electron](https://electronjs.org/) — cross-platform desktop framework
- [node-idevice](https://github.com/) — Node.js bindings for libimobiledevice

---

*PhoneBridge is not affiliated with Apple Inc. iPhone, iOS, iMessage, and FaceTime are trademarks of Apple Inc.*
