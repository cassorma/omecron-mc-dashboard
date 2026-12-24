import subprocess
import psutil
import struct
import socket
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional

app = FastAPI(title="Omecron MC Dashboard API")

# Configuration
RCON_PASSWORD = "r7TpK9TV9OjL4N0d09OZDWC1"
RCON_HOST = "10.20.209.113"
RCON_PORT = 25575

# Enable CORS for the React frontend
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
                
                # Authentication packet
                # [Length: 4 bytes] [AuthID: 2 bytes] [Password: N bytes] [0x00] [0x00]
                auth_packet = struct.pack('>I H', 2, 1) + self.password.encode('utf-8') + b'\x00\x00'
                s.sendall(auth_packet)
                
                # Read response
                response = self._read_packet(s)
                if response[0] != 2:
                    return f"Authentication failed: {response[1]}"
                
                # Command packet
                # [Length: 4 bytes] [RequestID: 2 bytes] [Command: N bytes] [0x00]
                cmd_packet = struct.pack('>I H', len(cmd) + 2, 1) + cmd.encode('utf-8') + b'\x00'
                s.sendall(cmd_packet)
                
                # Read response
                response = self._read_packet(s)
                return response[1]
        except Exception as e:
            return f"Connection Error: {str(e)}"

    def _read_packet(self, s):
        # [Length: 4 bytes] [RequestID: 2 bytes] [Payload: N bytes]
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

def get_service_status(service_name: str) -> ServiceStatus:
    try:
        # Since we are running the API on the host, we must use ssh to check systemctl on the container
        result = subprocess.run(
            ["ssh", "-i", "/home/ezra/.ssh/id_rsa_minecraft", "-o", "StrictHostKeyChecking=no", "root@10.20.209.113", "systemctl", "is-active", service_name],
            capture_output=True,
            text=True
        )
        status = "online" if result.stdout.strip() == "active" else "offline"
        
        pid = None
        if status == "online":
            pid_result = subprocess.run(
                ["ssh", "-i", "/home/ezra/.ssh/id_rsa_minecraft", "-o", "StrictHostKeyChecking=no", "root@10.20.209.113", "systemctl", "show", service_name, "--property=MainPID"],
                capture_output=True,
                text=True
            )
            pid_str = pid_result.stdout.strip().split("=")[-1]
            pid = int(pid_str) if pid_str and pid_str != "0" else None
            
        return ServiceStatus(name=service_name, status=status, pid=pid)
    except Exception as e:
        return ServiceStatus(name=service_name, status=f"error: {str(e)}")

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "Omecron MC Dashboard API is running"}

@app.get("/api/status", response_model=DashboardStatus)
async def get_dashboard_status():
    target_services = ["velocity.service", "geyser.service", "minecraft.service"]
    services_info = [get_service_status(s) for s in target_services]
    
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
        raise HTTPException(status_code=400, detail="Invalid action. Use start, stop, or restart.")
    
    allowed_services = ["velocity.service", "geyser.service", "minecraft.service"]
    if service not in allowed_services:
        raise HTTPException(status_code=400, detail="Unauthorized service target.")

    try:
        subprocess.run(["ssh", "-i", "/home/ezra/.ssh/id_rsa_minecraft", "-o", "StrictHostKeyChecking=no", "root@10.20.209.113", "systemctl", action, service], check=True)
        return ActionResponse(success=True, message=f"Service {service} {action}ed successfully.")
    except subprocess.CalledProcessError as e:
        return ActionResponse(success=False, message=f"Failed to {action} {service}: {str(e)}")

@app.post("/api/rcon/send", response_model=ActionResponse)
async def send_rcon_command(req: CommandRequest):
    client = RCONClient(RCON_HOST, RCON_PORT, RCON_PASSWORD)
    response = client.send_command(req.command)
    
    if "Connection Error" in response or "Authentication failed" in response:
        return ActionResponse(success=False, message=response)
    return ActionResponse(success=True, message=response)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
