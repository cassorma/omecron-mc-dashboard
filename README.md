# Omecron MC Dashboard

A professional, industry-standard administrative interface designed specifically for the Omecron Technology Minecraft infrastructure.

## 🚀 Overview

The Omecron MC Dashboard provides a "single-pane-of-glass" view into the state of the Minecraft server cluster. Unlike generic panels, this dashboard is purpose-built to handle the **Hibernating Proxy Architecture** (Velocity $\rightarrow$ LazyMC $\rightarrow$ Paper), allowing administrators to monitor health, manage players, and control server state without needing direct SSH access.

## 🛠 Technical Architecture

### Infrastructure Chain
`Bedrock/Java Client` $\rightarrow$ `Velocity Proxy` $\rightarrow$ `LazyMC (Hibernation)` $\rightarrow$ `PaperMC Server`

### Tech Stack
- **Backend**: Python 3.11+ / [FastAPI](https://fastapi.tiangolo.com/)
  - High-performance asynchronous API.
  - Integration with `systemd` for service control.
  - RCON integration for real-time server commands.
- **Frontend**: [React](https://react.dev/) / [Tailwind CSS](https://tailwindcss.com/)
  - BSM-inspired (Bedrock Server Manager) dark-mode UI.
  - Real-time updates via WebSockets.
- **Deployment**: Nginx Reverse Proxy / JWT Authentication.

## ✨ Key Features

### 📊 Real-Time Monitoring
- **System Health**: Live CPU and RAM telemetry from the Proxmox LXC container.
- **Player Analytics**: Real-time player counts, UUID tracking, and client-type detection (Java vs Bedrock).
- **Hibernation State**: Visual indicator showing if the backend is `Awake`, `Sleeping`, or `Waking Up`.

### 🎮 Remote Control
- **Service Management**: One-click Start/Stop/Restart for Velocity, Geyser, and Paper.
- **Quick Actions**: Common commands (e.g., `/broadcast`, `/say`) sent via RCON.
- **User Management**: Interface for LuckPerms permission editing and player moderation (Kick/Ban).

### ⚙️ Configuration Management
- **Quick-Tuning**: Web-based editing of critical values (e.g., MOTD, Hibernation Timeout) with automatic config validation.
- **Log Viewer**: Live-streaming server logs with filtering and search capabilities.

## 🗺 Roadmap

- [ ] **Phase 1: Foundation**
  - [ ] Initialize Backend API and basic systemd integration.
  - [ ] Develop BSM-inspired Frontend layout.
  - [ ] Implement basic Server Status (Online/Offline).
- [ ] **Phase 2: Control & Monitoring**
  - [ ] Implement RCON command execution.
  - [ ] Add live CPU/RAM telemetry.
  - [ ] Implement Player List and Moderation tools.
- [ ] **Phase 3: Configuration & Logs**
  - [ ] Build config-editing interface for `velocity.toml` and `lazymc.toml`.
  - [ ] Implement real-time log streaming.
- [ ] **Phase 4: Hardening & Deployment**
  - [ ] Implement JWT Authentication.
  - [ ] Set up Nginx reverse proxy and SSL.
  - [ ] Final integration testing and deployment.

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
npm run dev
```

---
**Maintainer**: @minecraft-admin (Omecron Technology)
