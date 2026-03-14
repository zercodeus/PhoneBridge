# Contributing to PhoneBridge

Thank you for your interest! Here's how to get started.

## Setup

```bash
git clone https://github.com/yourusername/phonebridge.git
cd phonebridge
npm install
npm run setup
npm run dev
```

## Project Structure

```
src/
├── main/          # Electron main process (Node.js)
│   ├── index.js   # App entry point + IPC handlers
│   └── preload.js # Context bridge (security layer)
├── bridge/        # Device communication layer
│   └── DeviceBridge.js
├── services/      # Feature-specific services
│   ├── FileService.js
│   ├── AppService.js
│   ├── EmailService.js
│   ├── ClipboardService.js
│   └── NotificationService.js
└── renderer/      # Frontend (HTML/CSS/JS)
    ├── index.html
    ├── styles/
    └── scripts/
```

## Guidelines

- Open an issue before large changes
- Write tests for new features
- Follow the existing code style
- Keep commits atomic and descriptive

## Running Tests

```bash
npm test
```
