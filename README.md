# Omecron MC Dashboard

A professional, industry-standard administrative interface designed specifically for the Omecron Technology Minecraft infrastructure.

## 🚀 Overview

The Omecron MC Dashboard provides a "single-pane-of-glass" view into the state of the Minecraft server cluster. Unlike generic panels, this dashboard is purpose-built to handle the **Hibernating Proxy Architecture** (Velocity -> LazyMC -> Paper), allowing administrators to monitor health, manage players, and control server state without needing direct SSH access.

## 🛠 Technical Architecture

### Infrastructure Chain
`Bedrock/Java Client` -> `Velocity Proxy` -> `LazyMC (Hibernation)` -> `PaperMC Server`

### Tech Stack
- **Backend**: Python 3.11+ / [FastAPI](https://fastapi.tiangolo.com/)
  - High-performance asynchronous asynchronous API.
  - Integration with `systemd` for service control.
  - RCON integration for real-time server commands.
- **Frontend**: [React](https://react.dev/) / [Tailwind CSS](https://tailwindcss.com/)
  - BSM-inspired (Bedrock Server Manager) dark-mode UI.
  - High-density layout for maximum information visibility.
- **Deployment**: Nginx Reverse Proxy / API Key Authentication.

## ✨ Key Features

### 📊 Real-Time Monitoring
- **System Health**: Live CPU, RAM, and Disk telemetry from the Proxmox LXC container.
- **JVM Heap**: Live tracking of the Paper server's memory usage.
- **Player Analytics**: Real-time player counts and player list.
- **Hibernation State**: Visual indicator showing if the backend is `Active/Wake` or `Hibernating/Idle`.

### 🎮 Remote Control
- **Service Management**: One-click Start/Stop/Restart for Velocity, Geyser, and Paper.
- **RCON Console**: Full-featured web console for sending direct server commands.
- **User Management**: Interface for LuckPerms permission editing and player moderation (Kick/Ban/Op).

### ⚙️ Configuration & Management
- **Config Editor**: Web-based editing of `velocity.toml`, `lazymc.toml`, and `server.properties` with automatic service restarts.
- **Log Viewer**: Access to systemd journals and server logs.
- **World Manager**: Create backups, export worlds, and upload new world data.
- **Plugin Manager**: List installed plugins, export them, or remove them.

## ⚠️ Dependencies & Limitations
- **TPS Reporting**: Requires the [spark](https://spark.lucko.me/) plugin to be installed on the Paper server for accurate real-time TPS tracking.
- **Geyser Uptime**: Since Geyser is integrated as a Velocity plugin, it does not have a standalone systemd process; therefore, its individual uptime is not tracked separately from the Velocity proxy.

## 🔐 Security
The API is secured via a mandatory `X-API-Key` header. Access is restricted to authorized administrative keys stored in the backend environment.

## 🗺 Roadmap

- [x] **Phase 1: Foundation**
  - [x] Initialize Backend API and basic systemd integration.
  - [x] Develop BSM-inspired Frontend layout.
  - [x] Implement basic Server Status (Online/Offline).
- [x] **Phase 2: Control & Monitoring**
  - [x] Implement RCON command execution.
  - [x] Add live CPU/RAM telemetry.
  - [x] Implement Player List and Moderation tools.
- [x] **Phase 3: Configuration & Logs**
  - [x] Build config-editing interface for `velocity.toml` and `lazymc.toml`.
  - [x] Implement real-time log streaming.
- [x] **Phase 4: Hardening & Deployment**
  - [x] Implement API Key Authentication.
  - [x] Set up Nginx reverse proxy.
  - [x] Implement JVM Heap and Disk telemetry.
  - [x] Final integration testing and deployment.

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
