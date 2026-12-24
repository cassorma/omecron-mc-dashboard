import subprocess
import psutil
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional
from mcrcon import MCRcon

app = FastAPI(title="Omecron MC Dashboard API")

# Configuration
RCON_PASSWORD = "r7TpK9TV9OjL4N0d09OZDWC1"
RCON_HOST = "127.0.0.1"
RCON_PORT = 25575

# Enable CORS for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, this will be restricted to the specific dashboard domain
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

def get_service_status(service_name: str) -> ServiceStatus:
    try:
        # Check if systemd service is active
        result = subprocess.run(
            ["systemctl", "is-active", service_name],
            capture_output=True,
            text=True
        )
        status = "online" if result.stdout.strip() == "active" else "offline"
        
        # Get PID if online
        pid = None
        if status == "online":
            pid_result = subprocess.run(
                ["systemctl", "show", service_name, "--property=MainPID"],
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
    # Define the services we want to track
    target_services = ["velocity.service", "geyser.service", "minecraft.service"]
    
    services_info = [get_service_status(s) for s in target_services]
    
    # System metrics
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
    
    # Basic security: only allow our specific services
    allowed_services = ["velocity.service", "geyser.service", "minecraft.service"]
    if service not in allowed_services:
        raise HTTPException(status_code=400, detail="Unauthorized service target.")

    try:
        subprocess.run(["systemctl", action, service], check=True)
        return ActionResponse(success=True, message=f"Service {service} {action}ed successfully.")
    except subprocess.CalledProcessError as e:
        return ActionResponse(success=False, message=f"Failed to {action} {service}: {str(e)}")

@app.post("/api/rcon/send", response_model=ActionResponse)
async def send_rcon_command(req: CommandRequest):
    try:
        with MCRcon(RCON_HOST, RCON_PORT, RCON_PASSWORD) as mcr:
            response = mcr.command(req.command)
            return ActionResponse(success=True, message=response)
    except Exception as e:
        return ActionResponse(success=False, message=f"RCON Error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
