
import subprocess
import psutil
import struct
import socket
import os
import datetime
import shutil
import logging
import re
import json
from fastapi import FastAPI, HTTPException, UploadFile, File, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Dict, List, Optional
from fastapi.concurrency import run_in_threadpool
from mcrcon import MCRcon

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("omecron-api")

app = FastAPI(title="Omecron MC Dashboard API")

RCON_PASSWORD = "password"
RCON_HOST = "127.0.0.1"
RCON_PORT = int(os.environ.get("RCON_PORT", 25575))

API_KEYS = {
    os.environ.get("DASHBOARD_API_KEY", "change-me-immediately"): "ADMIN",
    "mod-secret-key-123": "MODERATOR",
    "viewer-secret-key-456": "VIEWER"
}

ROLE_PERMISSIONS = {
    "ADMIN": ["all"],
    "MODERATOR": ["players", "permissions", "logs", "metrics"],
    "VIEWER": ["logs", "metrics", "status"]
}

AUDIT_LOG_PATH = "/opt/omecron-dashboard/logs/audit.log"

def log_audit(action: str, target: str, details: str, role: str):
    timestamp = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    log_entry = f"[{timestamp}] ROLE:{role} | ACTION:{action} | TARGET:{target} | DETAILS:{details}\n"
    try:
        with open(AUDIT_LOG_PATH, "a") as f:
            f.write(log_entry)
    except Exception as e:
        logger.error(f"Audit log failure: {e}")

SERVICES_MAP = {
    "velocity": {"config": "/opt/velocity/velocity.toml", "logs": "/opt/velocity/logs/latest.log", "systemd": "velocity.service"},
    "geyser": {"config": "/opt/velocity/plugins/Geyser-Velocity/config.yml", "logs": "/opt/velocity/logs/latest.log", "systemd": "velocity.service"},
    "minecraft": {"config": "/opt/minecraft/server.properties", "logs": "/opt/minecraft/logs/latest.log", "systemd": "minecraft.service"},
    "lazymc": {"config": "/opt/lazymc/lazymc.toml", "logs": None, "systemd": "lazymc.service"},
}

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

async def verify_api_key(x_api_key: str = Header(None)):
    if x_api_key not in API_KEYS:
        raise HTTPException(status_code=403, detail="Invalid or missing API Key")
    return API_KEYS[x_api_key]

def verify_role(required_role: str):
    def role_checker(role: str = Depends(verify_api_key)):
        if role == "ADMIN":
            return role
        hierarchy = {"ADMIN": 3, "MODERATOR": 2, "VIEWER": 1}
        if hierarchy.get(role, 0) < hierarchy.get(required_role, 0):
            raise HTTPException(status_code=403, detail=f"{required_role} privileges required")
        return role
    return role_checker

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
    disk_usage: float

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

class PlayerActionRequest(BaseModel):
    player: str
    action: str

def run_local(command: str):
    return subprocess.run(["sh", "-c", command], capture_output=True, text=True)

def get_service_status(service_id: str) -> ServiceStatus:
    service_name = SERVICES_MAP[service_id]["systemd"]
    if not service_name:
        return ServiceStatus(name=service_id, status="online")
    try:
        result = run_local(f"systemctl is-active {service_name}")
        status = "online" if result.stdout.strip() == "active" else "offline"
        if status == "offline" and service_id == "minecraft":
            for proc in psutil.process_iter(['pid', 'name', 'cmdline', 'create_time']):
                cmd = " ".join(proc.info['cmdline'] or []).lower()
                if 'server.jar' in cmd:
                    status = "online"
                    pid = proc.info['pid']
                    create_time = datetime.datetime.fromtimestamp(proc.info['create_time'])
                    uptime = create_time.strftime("%Y-%m-%d %H:%M:%S")
                    return ServiceStatus(name=service_id, status=status, pid=pid, uptime=uptime)
        pid = None
        uptime = "N/A"
        if status == "online":
            pid_result = run_local(f"systemctl show {service_name} --property=MainPID")
            pid_str = pid_result.stdout.strip().split("=")[-1]
            if service_id != "geyser":
                pid = int(pid_str) if pid_str and pid_str != "0" else None
            up_result = run_local(f"systemctl show {service_name} --property=ActiveEnterTimestamp")
            up_str = up_result.stdout.strip().split("=")[-1]
            uptime = up_str if up_str else "N/A"
        return ServiceStatus(name=service_id, status=status, pid=pid, uptime=uptime)
    except Exception as e:
        return ServiceStatus(name=service_id, status=f"error: {str(e)}")

class ServerMetrics(BaseModel):
    tps: float
    players_online: int
    players_max: int
    player_list: List[str]
    hibernation_state: str
    jvm_heap_usage: float

def get_jvm_heap_usage() -> float:
    try:
        for proc in psutil.process_iter(['pid', 'name', 'cmdline']):
            cmd = " ".join(proc.info['cmdline'] or []).lower()
            if 'server.jar' in cmd:
                return proc.memory_info().rss / (1024 * 1024)
    except:
        pass
    return 0.0

def send_rcon_raw(host, password, port, command):
    try:
        with MCRcon(host, password, port) as mcr:
            return mcr.command(command)
    except Exception as e:
        raise e

def get_server_metrics() -> ServerMetrics:
    heap = get_jvm_heap_usage()
    is_running = False
    for proc in psutil.process_iter(['cmdline']):
        cmd = " ".join(proc.info['cmdline'] or []).lower()
        if 'server.jar' in cmd:
            is_running = True
            break
    hib_status = "Active/Wake" if is_running else "Hibernating/Idle"
    if not is_running:
        return ServerMetrics(tps=0.0, players_online=0, players_max=100, player_list=[], hibernation_state=hib_status, jvm_heap_usage=heap)
    try:
        try:
            tps_raw = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, "spark tps")
            if not tps_raw or "Unknown" in tps_raw or "error" in tps_raw.lower():
                tps_raw = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, "tps")
        except:
            tps_raw = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, "tps")
            
        list_raw = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, "list")
    except Exception as e:
        logger.error(f"Raw RCON Error during metrics: {e}")
        return ServerMetrics(tps=0.0, players_online=0, players_max=100, player_list=[], hibernation_state=hib_status, jvm_heap_usage=heap)
    
    clean_tps = re.sub(r'§[0-9a-fk-or]', '', tps_raw)
    if ":" in clean_tps:
        clean_tps = clean_tps.split(":", 1)[1]
    tps_numbers = re.findall(r"[-+]?\d*\.\d+|\d+", clean_tps)
    tps_val = float(tps_numbers[0]) if tps_numbers else 0.0
    
    try:
        parts = list_raw.split(" of ")
        online = int(parts[0].split("There are ")[1])
        max_players = int(parts[1].split(" players online:")[0])
        names_part = list_raw.split("players online:")[-1].strip()
        player_list = [name.strip() for name in names_part.split(",")] if names_part else []
    except:
        online, max_players, player_list = 0, 100, []
    return ServerMetrics(tps=tps_val, players_online=online, players_max=max_players, player_list=player_list, hibernation_state=hib_status, jvm_heap_usage=heap)

@app.get("/api/metrics", response_model=ServerMetrics, dependencies=[Depends(verify_api_key)])
async def get_metrics():
    return await run_in_threadpool(get_server_metrics)

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "Omecron MC Dashboard API is running"}

@app.get("/api/status", response_model=DashboardStatus, dependencies=[Depends(verify_api_key)])
async def get_dashboard_status():
    services_info = [await run_in_threadpool(get_service_status, sid) for sid in SERVICES_MAP]
    ram = psutil.virtual_memory()
    try:
        disk = shutil.disk_usage("/opt/minecraft")
        disk_pct = (disk.used / disk.total) * 100
    except:
        disk_pct = 0.0
    system_info = SystemHealth(cpu_usage=psutil.cpu_percent(interval=1), ram_usage=ram.percent, ram_total=ram.total, ram_used=ram.used, disk_usage=disk_pct)
    return DashboardStatus(services=services_info, system=system_info)

@app.post("/api/service/{action}/{service}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def control_service(action: str, service: str, role: str = Depends(verify_role("ADMIN"))):
    if action not in ["start", "stop", "restart"]:
        raise HTTPException(status_code=400, detail="Invalid action.")
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    svc_name = SERVICES_MAP[service]["systemd"]
    if not svc_name:
        return ActionResponse(success=False, message="Service has no systemd unit.")
    try:
        log_audit("SERVICE_CONTROL", service, f"Action: {action}", role)
        await run_in_threadpool(run_local, f"systemctl {action} {svc_name}")
        return ActionResponse(success=True, message=f"Service {service} {action}ed successfully.")
    except Exception as e:
        return ActionResponse(success=False, message=f"Failed: {str(e)}")

@app.post("/api/rcon/send", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def send_rcon_command(req: CommandRequest):
    def sync_send():
        try:
            response = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, req.command)
            return ActionResponse(success=True, message=response)
        except Exception as e:
            return ActionResponse(success=False, message=str(e))
    return await run_in_threadpool(sync_send)

@app.post("/api/players/action", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def player_action(req: PlayerActionRequest, role: str = Depends(verify_role("MODERATOR"))):
    action_map = {"kick": f"kick {req.player} Dashboard Management", "ban": f"ban {req.player} Banned via Dashboard", "op": f"op {req.player}", "deop": f"deop {req.player}"}
    if req.action not in action_map:
        raise HTTPException(status_code=400, detail="Invalid action.")
    def sync_action():
        try:
            log_audit("PLAYER_ACTION", req.player, f"Action: {req.action}", role)
            response = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, action_map[req.action])
            return ActionResponse(success=True, message=response)
        except Exception as e:
            return ActionResponse(success=False, message=str(e))
    return await run_in_threadpool(sync_action)

@app.post("/api/lp/user/{user}/group/{action}/{group}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def lp_group_action(user: str, action: str, group: str, role: str = Depends(verify_role("MODERATOR"))):
    cmd_action = "add" if action == "add" else "remove"
    cmd = f"lp user {user} parent {cmd_action} {group}"
    def sync_lp():
        try:
            log_audit("LP_GROUP", user, f"Action: {action} {group}", role)
            response = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, cmd)
            return ActionResponse(success=True, message=response)
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    return await run_in_threadpool(sync_lp)

@app.get("/api/lp/groups", dependencies=[Depends(verify_api_key)])
async def list_lp_groups():
    def sync_list():
        try:
            response = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, "lp listgroups")
            lines = response.split("\n")
            groups = []
            for line in lines:
                line = re.sub(r'§[0-9a-fk-or]', '', line).strip()
                if line.startswith("-") and "-" in line:
                    parts = line.split("-")
                    if len(parts) >= 2:
                        groups.append(parts[1].strip())
            return {"groups": groups}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    return await run_in_threadpool(sync_list)

@app.get("/api/lp/group/{group}/permissions", dependencies=[Depends(verify_api_key)])
async def list_group_permissions(group: str):
    def sync_perms():
        try:
            response = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, f"lp group {group} permission list")
            perms = [line.strip() for line in response.split("\n") if line.strip() and not line.startswith("Group")]
            return {"group": group, "permissions": perms}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    return await run_in_threadpool(sync_perms)

@app.post("/api/lp/group/{group}/permission/{action}/{perm}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def lp_group_perm_action(group: str, action: str, perm: str, role: str = Depends(verify_role("MODERATOR"))):
    val = "true" if action == "set_true" else "false"
    cmd = f"lp group {group} permission set {perm} {val}"
    def sync_perm():
        try:
            log_audit("LP_PERM", group, f"Action: {action} {perm}", role)
            response = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, cmd)
            return ActionResponse(success=True, message=response)
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    return await run_in_threadpool(sync_perm)

@app.post("/api/lp/user/{user}/permission/{action}/{perm}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def lp_perm_action(user: str, action: str, perm: str, role: str = Depends(verify_role("MODERATOR"))):
    val = "true" if action == "set_true" else "false"
    cmd = f"lp user {user} permission set {perm} {val}"
    def sync_perm():
        try:
            log_audit("LP_USER_PERM", user, f"Action: {action} {perm}", role)
            response = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, cmd)
            return ActionResponse(success=True, message=response)
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    return await run_in_threadpool(sync_perm)

@app.get("/api/ops", dependencies=[Depends(verify_api_key)])
async def list_ops():
    def sync_ops():
        try:
            ops_path = "/opt/minecraft/ops.json"
            if not os.path.exists(ops_path):
                return {"ops": []}
            with open(ops_path, "r") as f:
                data = json.load(f)
            ops = [op['name'] for op in data]
            return {"ops": ops}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    return await run_in_threadpool(sync_ops)

@app.post("/api/ops/{action}/{user}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def op_action(action: str, user: str, role: str = Depends(verify_role("MODERATOR"))):
    if action not in ["op", "deop"]:
        raise HTTPException(status_code=400, detail="Invalid action. Use op or deop.")
    cmd = f"{action} {user}"
    def sync_op():
        try:
            log_audit("OP_ACTION", user, f"Action: {action}", role)
            response = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, cmd)
            return ActionResponse(success=True, message=response)
        except Exception as e:
            return ActionResponse(success=False, message=str(e))
    return await run_in_threadpool(sync_op)

@app.get("/api/config/{service}", dependencies=[Depends(verify_api_key)])
async def get_config(service: str):
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    path = SERVICES_MAP[service]["config"]
    def sync_config():
        result = run_local(f"cat {path}")
        if result.returncode != 0:
            raise HTTPException(status_code=500, detail=f"Could not read config: {result.stderr}")
        return {"content": result.stdout}
    return await run_in_threadpool(sync_config)

@app.post("/api/config/{service}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def save_config(service: str, req: ConfigRequest, role: str = Depends(verify_role("ADMIN"))):
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    path = SERVICES_MAP[service]["config"]
    def sync_save():
        escaped_content = req.content.replace("'", "'\\''")
        cmd = f"printf '%s' '{escaped_content}' > {path}"
        try:
            log_audit("CONFIG_SAVE", service, "Updated raw config", role)
            result = run_local(cmd)
            if result.returncode != 0:
                return ActionResponse(success=False, message=f"Failed to save config: {result.stderr}")
            svc_name = SERVICES_MAP[service]["systemd"]
            if svc_name:
                run_local(f"systemctl restart {svc_name}")
            elif service == "geyser":
                run_local("systemctl restart velocity")
            return ActionResponse(success=True, message=f"Configuration for {service} updated and service restarted.")
        except Exception as e:
            return ActionResponse(success=False, message=str(e))
    return await run_in_threadpool(sync_save)

@app.get("/api/logs/{service}", dependencies=[Depends(verify_api_key)])
async def get_logs(service: str):
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    path = SERVICES_MAP[service]["logs"]
    def sync_logs():
        if service == "geyser":
            if path:
                result = run_local(f"grep -i 'Geyser' {path} | tail -n 100")
                if result.returncode != 0:
                    return {"logs": "No Geyser logs found in Velocity log."}
                return {"logs": result.stdout}
            return {"logs": "Geyser log path not configured."}
        if service == "velocity":
            if path:
                result = run_local(f"grep -v -i 'Geyser' {path} | tail -n 100")
                if result.returncode != 0:
                    return {"logs": "No Velocity logs found (excluding Geyser)."}
                return {"logs": result.stdout}
            return {"logs": "Velocity log path not configured."}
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
    return await run_in_threadpool(sync_logs)

@app.get("/api/worlds", dependencies=[Depends(verify_api_key)])
async def list_worlds():
    def sync_worlds():
        world_root = "/opt/minecraft/world"
        try:
            main_size = run_local(f"du -sh {world_root}").stdout.strip().split('\t')[0]
            worlds = [{"name": "world", "size": main_size}]
            return {"worlds": worlds}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error listing worlds: {str(e)}")
    return await run_in_threadpool(sync_worlds)

@app.post("/api/worlds/{action}/{world}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def world_action(action: str, world: str, role: str = Depends(verify_role("ADMIN"))):
    def sync_action():
        if world == "world":
            world_path = "/opt/minecraft/world"
            tar_context = "/opt/minecraft"
            tar_target = "world"
        else:
            world_path = f"/opt/minecraft/world/{world}"
            tar_context = "/opt/minecraft/world"
            tar_target = world
        try:
            log_audit("WORLD_ACTION", world, f"Action: {action}", role)
            if action == "delete" or action == "reset":
                if world == "world":
                    return ActionResponse(success=False, message="Cannot delete the primary world directory.")
                result = run_local(f"rm -rf {world_path}")
                if result.returncode != 0:
                    return ActionResponse(success=False, message=f"Failed to {action} world: {result.stderr}")
                return ActionResponse(success=True, message=f"World {world} {action}ed successfully.")
            elif action == "backup":
                timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
                backup_path = f"/opt/minecraft/backups/{world}_{timestamp}.tar.gz"
                run_local(f"mkdir -p /opt/minecraft/backups")
                result = run_local(f"tar -czf {backup_path} -C {tar_context} {tar_target}")
                if result.returncode != 0:
                    return ActionResponse(success=False, message=f"Backup failed: {result.stderr}")
                return ActionResponse(success=True, message=f"Backup created at {backup_path}")
            raise HTTPException(status_code=400, detail="Invalid action. Use delete, reset, or backup.")
        except Exception as e:
            return ActionResponse(success=False, message=str(e))
    return await run_in_threadpool(sync_action)

@app.get("/api/backups", dependencies=[Depends(verify_api_key)])
async def list_backups():
    def sync_backups():
        backup_path = "/opt/minecraft/backups"
        try:
            result = run_local(f"ls -lh {backup_path}")
            lines = result.stdout.strip().split('\n') if result.stdout.strip() else []
            backups = []
            for line in lines:
                parts = line.split()
                if len(parts) >= 9:
                    backups.append({"name": parts[-1], "size": parts[4], "date": f"{parts[5]} {parts[6]} {parts[7]}"})
            return {"backups": backups}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error listing backups: {str(e)}")
    return await run_in_threadpool(sync_backups)

@app.post("/api/backups/restore/{backup_name}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def restore_backup(backup_name: str, role: str = Depends(verify_role("ADMIN"))):
    def sync_restore():
        backup_path = f"/opt/minecraft/backups/{backup_name}"
        if not os.path.exists(backup_path):
            raise HTTPException(status_code=404, detail="Backup not found.")
        try:
            log_audit("BACKUP_RESTORE", backup_name, "Restored backup", role)
            result = run_local(f"tar -xzf {backup_path} -C /opt/minecraft/world")
            if result.returncode != 0:
                return ActionResponse(success=False, message=f"Restore failed: {result.stderr}")
            return ActionResponse(success=True, message=f"Backup {backup_name} restored successfully.")
        except Exception as e:
            return ActionResponse(success=False, message=str(e))
    return await run_in_threadpool(sync_restore)

@app.get("/api/worlds/export/{world}", dependencies=[Depends(verify_api_key)])
async def export_world(world: str):
    def sync_export():
        if world == "world":
            world_path = "/opt/minecraft/world"
            tar_context = "/opt/minecraft"
            tar_target = "world"
        else:
            world_path = f"/opt/minecraft/world/{world}"
            tar_context = "/opt/minecraft/world"
            tar_target = world
        if not os.path.exists(world_path):
            raise HTTPException(status_code=404, detail="World not found.")
        export_filename = f"{world}_export.tar.gz"
        export_path = f"/tmp/{export_filename}"
        result = run_local(f"tar -czf {export_path} -C {tar_context} {tar_target}")
        if result.returncode != 0:
            raise HTTPException(status_code=500, detail=f"Export failed: {result.stderr}")
        return FileResponse(export_path, filename=export_filename, media_type="application/gzip")
    return await run_in_threadpool(sync_export)

@app.post("/api/worlds/upload", dependencies=[Depends(verify_api_key)])
async def upload_world(file: UploadFile = File(...), role: str = Depends(verify_role("ADMIN"))):
    def sync_upload():
        try:
            temp_path = f"/tmp/{file.filename}"
            with open(temp_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            log_audit("WORLD_UPLOAD", file.filename, "Uploaded world", role)
            result = run_local(f"tar -xzf {temp_path} -C /opt/minecraft/world")
            if result.returncode != 0:
                return ActionResponse(success=False, message=f"Upload failed: {result.stderr}")
            os.remove(temp_path)
            return ActionResponse(success=True, message=f"World {file.filename} uploaded successfully.")
        except Exception as e:
            return ActionResponse(success=False, message=f"Unexpected error: {str(e)}")
    return await run_in_threadpool(sync_upload)

@app.get("/api/plugins", dependencies=[Depends(verify_api_key)])
async def list_plugins():
    def sync_plugins():
        plugin_path = "/opt/minecraft/plugins"
        try:
            files = os.listdir(plugin_path)
            plugins = []
            for f in files:
                if f.endswith('.jar'):
                    full_path = os.path.join(plugin_path, f)
                    size_bytes = os.path.getsize(full_path)
                    size_str = "0B"
                    for unit in ['B', 'KB', 'MB', 'GB']:
                        if size_bytes < 1024:
                            size_str = f"{size_bytes:.1f}{unit}"
                            break
                        size_bytes /= 1024
                    plugins.append({"name": f, "size": size_str})
            return {"plugins": plugins}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error listing plugins: {str(e)}")
    return await run_in_threadpool(sync_plugins)

@app.post("/api/plugins/{action}/{plugin}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def plugin_action(action: str, plugin: str, role: str = Depends(verify_role("ADMIN"))):
    def sync_plugin_act():
        plugin_path = f"/opt/minecraft/plugins/{plugin}"
        if action == "delete":
            try:
                log_audit("PLUGIN_ACTION", plugin, f"Action: {action}", role)
                result = run_local(f"rm {plugin_path}")
                if result.returncode != 0:
                    return ActionResponse(success=False, message=f"Failed to delete plugin: {result.stderr}")
                return ActionResponse(success=True, message=f"Plugin {plugin} removed successfully.")
            except Exception as e:
                return ActionResponse(success=False, message=str(e))
        raise HTTPException(status_code=400, detail="Invalid action. Use delete.")
    return await run_in_threadpool(sync_plugin_act)

@app.get("/api/plugins/export/{plugin}", dependencies=[Depends(verify_api_key)])
async def export_plugin(plugin: str):
    def sync_export_pl():
        plugin_path = f"/opt/minecraft/plugins/{plugin}"
        if not os.path.exists(plugin_path):
            raise HTTPException(status_code=404, detail="Plugin not found.")
        return FileResponse(plugin_path, filename=plugin, media_type="application/java-archive")
    return await run_in_threadpool(sync_export_pl)

@app.post("/api/plugins/upload", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def upload_plugin(file: UploadFile = File(...), role: str = Depends(verify_role("ADMIN"))):
    def sync_upload_pl():
        if not file.filename.endswith(".jar"):
            return ActionResponse(success=False, message="Only .jar files are allowed.")
        try:
            dest_path = f"/opt/minecraft/plugins/{file.filename}"
            with open(dest_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            log_audit("PLUGIN_UPLOAD", file.filename, "Uploaded plugin", role)
            return ActionResponse(success=True, message=f"Plugin {file.filename} uploaded successfully.")
        except Exception as e:
            return ActionResponse(success=False, message=f"Unexpected error: {str(e)}")
    return await run_in_threadpool(sync_upload_pl)

@app.get("/api/config/structured/{service}", dependencies=[Depends(verify_api_key)])
async def get_structured_config(service: str):
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    path = SERVICES_MAP[service]["config"]
    def sync_struct():
        try:
            with open(path, "r") as f:
                lines = f.readlines()
            config_dict = {}
            for line in lines:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                if "=" in line:
                    key, val = line.split("=", 1)
                    config_dict[key.strip()] = val.strip()
            return config_dict
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error parsing config: {str(e)}")
    return await run_in_threadpool(sync_struct)

@app.post("/api/config/structured/{service}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def save_structured_config(service: str, updates: Dict[str, str], role: str = Depends(verify_role("ADMIN"))):
    if service not in SERVICES_MAP:
        raise HTTPException(status_code=400, detail="Service not found.")
    path = SERVICES_MAP[service]["config"]
    def sync_save_struct():
        try:
            with open(path, "r") as f:
                lines = f.readlines()
            new_lines = []
            updated_keys = set()
            for line in lines:
                stripped = line.strip()
                if "=" in stripped and not stripped.startswith("#"):
                    key = stripped.split("=", 1)[0].strip()
                    if key in updates:
                        new_lines.append(f"{key}={updates[key]}\n")
                        updated_keys.add(key)
                        continue
                new_lines.append(line)
            for key, val in updates.items():
                if key not in updated_keys:
                    new_lines.append(f"{key}={val}\n")
            with open(path, "w") as f:
                f.writelines(new_lines)
            log_audit("CONFIG_SAVE", service, "Updated structured config", role)
            svc_name = SERVICES_MAP[service]["systemd"]
            if svc_name:
                run_local(f"systemctl restart {svc_name}")
            elif service == "geyser":
                run_local("systemctl restart velocity")
            return ActionResponse(success=True, message=f"Structured config for {service} updated and restarted.")
        except Exception as e:
            return ActionResponse(success=False, message=f"Failed to update structured config: {str(e)}")
    return await run_in_threadpool(sync_save_struct)

@app.get("/api/audit", dependencies=[Depends(verify_api_key)])
async def get_audit_logs():
    def sync_audit():
        try:
            if not os.path.exists(AUDIT_LOG_PATH):
                return {"logs": []}
            with open(AUDIT_LOG_PATH, "r") as f:
                lines = f.readlines()
            return {"logs": [line.strip() for line in lines[-100:]]}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    return await run_in_threadpool(sync_audit)

@app.post("/api/ops/{action}/{user}", response_model=ActionResponse, dependencies=[Depends(verify_api_key)])
async def op_action(action: str, user: str, role: str = Depends(verify_role("MODERATOR"))):
    if action not in ["op", "deop"]:
        raise HTTPException(status_code=400, detail="Invalid action. Use op or deop.")
    cmd = f"{action} {user}"
    def sync_op():
        try:
            log_audit("OP_ACTION", user, f"Action: {action}", role)
            response = send_rcon_raw(RCON_HOST, RCON_PASSWORD, RCON_PORT, cmd)
            return ActionResponse(success=True, message=response)
        except Exception as e:
            return ActionResponse(success=False, message=str(e))
    return await run_in_threadpool(sync_op)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
