import subprocess
import psutil
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List

app = FastAPI(title="Omecron MC Dashboard API")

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
    pid: int = None

class SystemHealth(BaseModel):
    cpu_usage: float
    ram_usage: float
    ram_total: int
    ram_used: int

class DashboardStatus(BaseModel):
    services: List[ServiceStatus]
    system: SystemHealth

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

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
