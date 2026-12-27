# Omecron MC Dashboard

A professional, industry-standard administrative interface designed specifically for the Omecron Technology Minecraft infrastructure.

## 🚀 Overview

The Omecron MC Dashboard provides a "single-pane-of-glass" view into the state of the Minecraft server cluster. Purpose-built for the **Hibernating Proxy Architecture** (Velocity -> LazyMC -> Paper), it allows administrators to monitor health, manage instances, and control server state with high precision.

## 🛠 Technical Architecture

### Infrastructure Chain
`Bedrock/Java Client` -> `Velocity Proxy` -> `LazyMC (Hibernation)` -> `PaperMC Server`

### Tech Stack
- **Backend**: Python 3.11+ / [FastAPI](https://fastapi.tiangolo.com/)
  - High-performance asynchronous API.
  - Integration with `systemd` for service control.
  - **Metrics-Siphon Sidecar**: A dedicated background agent that pushes server health data to a local cache, ensuring 100% reliability even if the server's RCON thread hangs.
- **Frontend**: [React](https://react.dev/) / [Tailwind CSS](https://tailwindcss.com/)
  - BSM-inspired (Bedrock Server Manager) obsidian-palette UI.
  - High-density "Tool" layout for maximum information visibility.
- **Deployment**: Nginx Reverse Proxy / API Key Authentication.

## ✨ Key Features

### 📊 Reliability-First Monitoring
- **JVM Heap & State**: Live tracking via process-level monitoring (bypassing RCON for core health metrics).
- **TPS Tracking**: Implements a multi-stage fetch (RCON -> Log Scraping) to ensure reporting even during server instability.
- **Hibernation State**: Visual indicator showing if the backend is `Active/Wake` or `Hibernating/Idle`.

### 🎮 Remote Control
- **Service Management**: Individual and Global "Restart All" controls for Velocity, Geyser, and Paper.
- **RCON Console**: Full-featured web console running on port `25580`.
- **User Management**: Interface for LuckPerms permission editing and player moderation (Kick/Ban/Op).

### ⚙️ Data & Config Management
- **Instance & Data Center**: A unified hub for managing worlds, executing full-server backups, and restoring data.
- **Structured Config Editor**: Categorized editing of `velocity.toml`, `lazymc.toml`, and `server.properties` with a "Pending Changes" workflow.
- **Audit Logs**: Comprehensive logging of all administrative actions performed via the dashboard.
- **Plugin Manager**: Full visibility into installed `.jar` files with export/removal capabilities.

## 🛠 Infrastructure Hardening
- **Robust Hibernation**: Implements a custom `stop_server.sh` wrapper that attempts a graceful shutdown but executes a `pkill -9` fallback to guarantee the server sleeps.
- **Secure Access**: The API is secured via a mandatory `X-API-Key` header.

## 📦 Installation (Development)

### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run build
```

---
**Maintainer**: @minecraft-admin (Omecron Technology)
