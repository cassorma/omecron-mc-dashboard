import subprocess
import psutil
import struct
import socket
import os
import datetime
import shutil
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Dict, List, Optional
from mcrcon import MCRcon

app = FastAPI(title="Omecron MC Dashboard API")

# Configuration - Secrets are now pulled from environment variables
RCON_PASSWORD = os.environ.get("RCON_PASSWORD", "default_fallback_if_needed")
RCON_HOST = "127.0.0.1"
RCON_PORT = 25575

# Service Mapping
SERVICES_MAP = {
    "velocity": {"config": "/opt/velocity/velocity.toml", "logs": "/opt/velocity/logs/latest.log", "systemd": "velocity.service"},
    "geyser": {"config": "/opt/geyser/config.yml", "logs": "/opt/geyser/logs/latest.log", "systemd": "geyser.service"},
    "minecraft": {"config": "/opt/minecraft/server.properties", "logs": "/opt/minecraft/logs/latest.log", "systemd": "minecraft.service"},
    "lazymc": {"config": "/opt/lazymc/lazymc.toml", "logs": None, "systemd": None},
}

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ServiceStatus(BaseModel):
    name: str
    status: str
    pid: Optional[int] = None
    uptime: Optional[str] = None

class SystemHealth(BaseModel):
    cpu_usage: float
    ram_usage: float
    ram_total: int
    ram_used: int

class DashboardStatus(BaseModel):
    services: List[ServiceStatus]
    system: SystemHealth

class CommandRequest(BaseModel):
    command: str

class ConfigRequest(BaseModel):
    content: str

class ActionResponse(BaseModel):
    success: bool
    message: str

class RCONClient:
    def __init__(self, host, port, password):
        self.host = host
        self.port = port
        self.password = password

    def send_command(self, cmd):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.settimeout(5)
                s.connect((self.host, self.port))
                auth_packet = struct.pack('>I H', 2, 1) + self.password.encode('utf-8') + b'\x00\x00'
                s.sendall(auth_packet)
                response = self._read_packet(s)
                if response[0] != 2:
                    return f"Authentication failed: {response[1]}"
                cmd_packet = struct.pack('>I H', len(cmd) + 2, 1) + cmd.encode('utf-8') + b'\x00'
                s.sendall(cmd_packet)
                response = self._read_packet(s)
                return response[1]
        except Exception as e:
            return f"Connection Error: {str(e)}"

    def _read_packet(self, s):
        length_data = s.recv(4)
        if not length_data:
            return (0, "")
        length = struct.unpack('>I', length_data)[0]
        data = b""
        while len(data) < length:
            chunk = s.recv(length - len(data))
            if not chunk:
                break
            data += chunk
        request_id = struct.unpack('>H', data[:2])[0]
        payload = data[2:].decode('utf-8', errors='replace')
        return (request_id, payload)

def run_local(command: str):
    return subprocess.run(["sh", "-c", command], capture_output=True, text=True)

def get_service_status(service_id: str) -> ServiceStatus:
    service_name = SERVICES_MAP[service_id]["systemd"]
    if not service_name:
        return ServiceStatus(name=service_id, status="unknown")
    try:
        result = run_local(f"systemctl is-active {service_name}")
        status = "online" if result.stdout.strip() == "active" else "offline"
        pid = None
        uptime = "N/A"
        if status == "online":
            pid_result = run_local(f"systemctl show {service_name} --property=MainPID")
            pid_str = pid_result.stdout.strip().split("=")[-1]
            pid = int(pid_str) if pid_str and pid_str != "0" else None
            up_result = run_local(f"systemctl show {service_name} --property=ActiveEnterTimestamp")
            up_str = up_result.stdout.strip().split("=")[-1]
            uptime = up_str if up_str else "N/A"
        return ServiceStatus(name=service_id, status=status, pid=pid, uptime=uptime)
    except Exception as e:
        return ServiceStatus(name=service_id, status=f"error: {str(e)}")

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "Omecron MC Dashboard API is running"}

@app.get("/api/status", response_model=DashboardStatus)
async def get_dashboard_status():
    services_info = [get_service_status(sid) for sid in SERVICES_MAP]
    ram = psutil.virtual_memory()
    system_info = SystemHealth(
        cpu_usage=psutil.cpu_percent(interval=1),
        ram_usage=ram.percent,
        ram_total=ram.total,
        ram_used=ram.used
    )
    return DashboardStatus(services=services_info, system=system_info)

@app.post("/api/service/{action}/{service}", response_model=ActionResponse)
async def control_service(action: str, service: str):
    if action not in ["start", "stop", "restart"]:
        raise HTTPException(status_code=400, detail="Invalid action.")
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    svc_name = SERVICES_MAP[service]["systemd"]
    if not svc_name:
        return ActionResponse(success=False, message="Service has no systemd unit.")
    try:
        run_local(f"systemctl {action} {svc_name}")
        return ActionResponse(success=True, message=f"Service {service} {action}ed successfully.")
    except Exception as e:
        return ActionResponse(success=False, message=f"Failed: {str(e)}")

@app.post("/api/rcon/send", response_model=ActionResponse)
async def send_rcon_command(req: CommandRequest):
    client = RCONClient(RCON_HOST, RCON_PORT, RCON_PASSWORD)
    response = client.send_command(req.command)
    if "Connection Error" in response or "Authentication failed" in response:
        return ActionResponse(success=False, message=response)
    return ActionResponse(success=True, message=response)

@app.get("/api/config/{service}")
async def get_config(service: str):
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    path = SERVICES_MAP[service]["config"]
    result = run_local(f"cat {path}")
    if result.returncode != 0:
        raise HTTPException(status_code=500, detail=f"Could not read config: {result.stderr}")
    return {"content": result.stdout}

@app.post("/api/config/{service}", response_model=ActionResponse)
async def save_config(service: str, req: ConfigRequest):
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    path = SERVICES_MAP[service]["config"]
    escaped_content = req.content.replace("'", "'\\''")
    cmd = f"printf '%s' '{escaped_content}' > {path}"
    result = run_local(cmd)
    if result.returncode != 0:
        return ActionResponse(success=False, message=f"Failed to save config: {result.stderr}")
    svc_name = SERVICES_MAP[service]["systemd"]
    if svc_name:
        run_local(f"systemctl restart {svc_name}")
    return ActionResponse(success=True, message=f"Configuration for {service} updated and service restarted.")

@app.get("/api/logs/{service}")
async def get_logs(service: str):
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    path = SERVICES_MAP[service]["logs"]
    if not path:
        svc_name = SERVICES_MAP[service]["systemd"]
        if svc_name:
            result = run_local(f"journalctl -u {svc_name} -n 100 --no-pager")
        else:
            return {"logs": "No logs available for this service."}
    else:
        result = run_local(f"tail -n 100 {path}")
    if result.returncode != 0:
        return {"logs": f"Error reading logs: {result.stderr}"}
    return {"logs": result.stdout}

@app.get("/api/worlds")
async def list_worlds():
    world_path = "/opt/minecraft/world"
    try:
        result = run_local(f"find {world_path} -maxdepth 1 -mindepth 1 -type d -exec du -sh {{}} +")
        lines = result.stdout.strip().split('\n') if result.stdout.strip() else []
        worlds = []
        for line in lines:
            parts = line.split('\t')
            if len(parts) >= 2:
                worlds.append({"name": os.path.basename(parts[1]), "size": parts[0]})
        return {"worlds": worlds}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error listing worlds: {str(e)}")

@app.post("/api/worlds/{action}/{world}", response_model=ActionResponse)
async def world_action(action: str, world: str):
    world_path = f"/opt/minecraft/world/{world}"
    if action == "delete" or action == "reset":
        result = run_local(f"rm -rf {world_path}")
        if result.returncode != 0:
            return ActionResponse(success=False, message=f"Failed to {action} world: {result.stderr}")
        return ActionResponse(success=True, message=f"World {world} {action}ed successfully.")
    elif action == "backup":
        timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_path = f"/opt/minecraft/backups/{world}_{timestamp}.tar.gz"
        run_local(f"mkdir -p /opt/minecraft/backups")
        result = run_local(f"tar -czf {backup_path} -C /opt/minecraft/world {world}")
        if result.returncode != 0:
            return ActionResponse(success=False, message=f"Backup failed: {result.stderr}")
        return ActionResponse(success=True, message=f"Backup created at {backup_path}")
    raise HTTPException(status_code=400, detail="Invalid action. Use delete, reset, or backup.")

@app.get("/api/worlds/export/{world}")
async def export_world(world: str):
    world_path = f"/opt/minecraft/world/{world}"
    if not os.path.exists(world_path):
        raise HTTPException(status_code=404, detail="World not found.")
    
    export_filename = f"{world}_export.tar.gz"
    export_path = f"/tmp/{export_filename}"
    
    result = run_local(f"tar -czf {export_path} -C /opt/minecraft/world {world}")
    if result.returncode != 0:
        raise HTTPException(status_code=500, detail=f"Export failed: {result.stderr}")
    
    return FileResponse(export_path, filename=export_filename, media_type="application/gzip")

@app.post("/api/worlds/upload")
async def upload_world(file: UploadFile = File(...)):
    try:
        temp_path = f"/tmp/{file.filename}"
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        result = run_local(f"tar -xzf {temp_path} -C /opt/minecraft/world")
        if result.returncode != 0:
            return ActionResponse(success=False, message=f"Upload failed: {result.stderr}")
        
        os.remove(temp_path)
        return ActionResponse(success=True, message=f"World {file.filename} uploaded successfully.")
    except Exception as e:
        return ActionResponse(success=False, message=f"Unexpected error: {str(e)}")

@app.get("/api/plugins")
async def list_plugins():
    plugin_path = "/opt/minecraft/plugins"
    try:
        result = run_local(f"ls -lh {plugin_path} | grep '.jar$'")
        lines = result.stdout.strip().split('\n') if result.stdout.strip() else []
        plugins = []
        for line in lines:
            parts = line.split()
            if len(parts) >= 5:
                plugins.append({"name": parts[-1], "size": parts[4]})
        return {"plugins": plugins}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error listing plugins: {str(e)}")

@app.post("/api/plugins/{action}/{plugin}", response_model=ActionResponse)
async def plugin_action(action: str, plugin: str):
    plugin_path = f"/opt/minecraft/plugins/{plugin}"
    if action == "delete":
        result = run_local(f"rm {plugin_path}")
        if result.returncode != 0:
            return ActionResponse(success=False, message=f"Failed to delete plugin: {result.stderr}")
        return ActionResponse(success=True, message=f"Plugin {plugin} removed successfully.")
    raise HTTPException(status_code=400, detail="Invalid action. Use delete.")

@app.get("/api/plugins/export/{plugin}")
async def export_plugin(plugin: str):
    plugin_path = f"/opt/minecraft/plugins/{plugin}"
    if not os.path.exists(plugin_path):
        raise HTTPException(status_code=404, detail="Plugin not found.")
    return FileResponse(plugin_path, filename=plugin, media_type="application/java-archive")

@app.post("/api/plugins/upload")
async def upload_plugin(file: UploadFile = File(...)):
    if not file.filename.endswith(".jar"):
        return ActionResponse(success=False, message="Only .jar files are allowed.")
    try:
        dest_path = f"/opt/minecraft/plugins/{file.filename}"
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        return ActionResponse(success=True, message=f"Plugin {file.filename} uploaded successfully.")
    except Exception as e:
        return ActionResponse(success=False, message=f"Unexpected error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
