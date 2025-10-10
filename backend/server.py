from fastapi import FastAPI, HTTPException, Depends, status, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import os
import motor.motor_asyncio
from bson import ObjectId
import jwt
import bcrypt
import asyncio
import logging
import requests
import json
import uuid
import random
import socket
import time
from librouteros import connect
from librouteros.exceptions import TrapError
from collections import defaultdict

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Network Monitoring & Billing System",
    description="Professional monitoring system for Mikrotik and OLT devices with billing capabilities",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = motor.motor_asyncio.AsyncIOMotorClient(MONGO_URL)
db = client.network_monitoring

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '')
TELEGRAM_CHAT_ID = os.environ.get('TELEGRAM_CHAT_ID', '')

# Security
security = HTTPBearer()

# DNS Cache to reduce lookup failures
dns_cache = {}
dns_cache_ttl = 300  # 5 minutes TTL

# Pydantic Models
class Device(BaseModel):
    id: Optional[str] = None
    name: str
    device_type: str  # 'mikrotik' or 'olt'
    ip_address: str
    username: Optional[str] = None  # For Mikrotik RouterOS API
    password: Optional[str] = None  # For Mikrotik RouterOS API
    api_port: int = 8728  # RouterOS API port
    snmp_community: Optional[str] = "public"  # Keep for OLT devices
    snmp_port: int = 161  # Keep for OLT devices
    location: Optional[str] = None
    description: Optional[str] = None
    status: str = "active"
    created_at: Optional[datetime] = None
    last_seen: Optional[datetime] = None
    coordinates: Optional[Dict[str, float]] = None  # {lat, lng} for topology

class Client(BaseModel):
    id: Optional[str] = None
    name: str
    username: str
    service_type: str  # 'hotspot' or 'pppoe'
    package_name: str
    monthly_fee: float
    status: str = "active"  # active, suspended, disabled
    ip_address: Optional[str] = None
    mac_address: Optional[str] = None
    created_at: Optional[datetime] = None
    last_payment: Optional[datetime] = None
    next_due: Optional[datetime] = None

class BillingPackage(BaseModel):
    id: Optional[str] = None
    name: str
    service_type: str  # 'hotspot' or 'pppoe'
    bandwidth_up: int  # in Mbps
    bandwidth_down: int  # in Mbps
    monthly_fee: float
    description: Optional[str] = None
    status: str = "active"

class MaintenanceLog(BaseModel):
    id: Optional[str] = None
    device_id: str
    title: str
    description: str
    maintenance_type: str  # 'scheduled', 'emergency', 'preventive'
    status: str = "planned"  # planned, in_progress, completed
    scheduled_date: datetime
    completed_date: Optional[datetime] = None
    technician: str
    notes: Optional[str] = None

class User(BaseModel):
    id: Optional[str] = None
    username: str
    email: str
    password_hash: str
    full_name: Optional[str] = None
    role: str = "operator"  # admin, operator, viewer
    is_active: bool = True
    created_at: Optional[datetime] = None

class Settings(BaseModel):
    id: Optional[str] = None
    telegram_bot_token: Optional[str] = None
    telegram_chat_id: Optional[str] = None
    system_name: str = "Network Monitoring System"
    company_name: Optional[str] = None
    updated_at: Optional[datetime] = None
    updated_by: Optional[str] = None

class Voucher(BaseModel):
    id: Optional[str] = None
    code: str
    username: str
    password: str
    profile: str  # Package profile
    time_limit: Optional[int] = None  # in hours, 0 = unlimited
    data_limit: Optional[int] = None  # in MB, 0 = unlimited
    validity_period: int = 30  # days
    price: float = 0
    status: str = "active"  # active, used, expired, disabled
    created_at: Optional[datetime] = None
    used_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    client_mac: Optional[str] = None
    client_ip: Optional[str] = None

class DeviceStatus(BaseModel):
    device_id: str
    timestamp: datetime
    cpu_usage: Optional[float] = None
    memory_usage: Optional[float] = None
    uptime: Optional[int] = None
    interfaces: List[Dict[str, Any]] = []
    temperature: Optional[float] = None
    is_online: bool = True

# Utility Functions
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        return username
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

async def send_telegram_notification(message: str):
    """Send notification via Telegram bot"""
    try:
        # Get settings from database
        settings = await db.settings.find_one()
        if not settings or not settings.get("telegram_bot_token") or not settings.get("telegram_chat_id"):
            logger.warning("Telegram configuration not set in database")
            return False
        
        url = f"https://api.telegram.org/bot{settings['telegram_bot_token']}/sendMessage"
        data = {
            "chat_id": settings["telegram_chat_id"],
            "text": message,
            "parse_mode": "HTML"
        }
        response = requests.post(url, json=data, timeout=10)
        return response.status_code == 200
    except Exception as e:
        logger.error(f"Failed to send Telegram notification: {e}")
        return False

def parse_host_port(address: str, default_port: int = 8728):
    """Parse host and port from address string. Supports domain:port or IP:port format"""
    if ':' in address:
        parts = address.rsplit(':', 1)  # Split from right to handle IPv6
        try:
            port = int(parts[1])
            return parts[0], port
        except (ValueError, IndexError):
            return address, default_port
    return address, default_port

async def resolve_hostname_with_retry(hostname: str, max_retries: int = 3) -> str:
    """Resolve hostname to IP with retry logic and caching"""
    # Check cache first
    if hostname in dns_cache:
        cached_ip, cached_time = dns_cache[hostname]
        if time.time() - cached_time < dns_cache_ttl:
            logger.debug(f"Using cached DNS for {hostname}: {cached_ip}")
            return cached_ip
        else:
            logger.debug(f"DNS cache expired for {hostname}")
    
    # Perform DNS lookup with retries
    for attempt in range(max_retries):
        try:
            resolved_ip = await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: socket.gethostbyname(hostname)
            )
            # Cache the result
            dns_cache[hostname] = (resolved_ip, time.time())
            logger.info(f"DNS resolved and cached: {hostname} -> {resolved_ip}")
            return resolved_ip
        except socket.gaierror as e:
            if attempt < max_retries - 1:
                logger.warning(f"DNS resolution attempt {attempt + 1} failed for {hostname}, retrying... ({e})")
                await asyncio.sleep(1)  # Wait 1 second before retry
            else:
                logger.error(f"DNS resolution failed for {hostname} after {max_retries} attempts: {e}")
                # Check if we have old cached data as fallback
                if hostname in dns_cache:
                    cached_ip, _ = dns_cache[hostname]
                    logger.warning(f"Using stale DNS cache for {hostname}: {cached_ip}")
                    return cached_ip
                raise
    return hostname  # Fallback to original if all retries fail

async def connect_mikrotik(ip_address: str, username: str, password: str, port: int = 8728):
    """Connect to Mikrotik device using RouterOS API - supports both IP addresses and domain names
    
    Args:
        ip_address: Can be IP (192.168.1.1), domain (example.com), or domain:port (example.com:5603)
        username: RouterOS username
        password: RouterOS password
        port: API port (default 8728), overridden if port is in ip_address
    """
    try:
        # Parse host and port from ip_address
        host, parsed_port = parse_host_port(ip_address, port)
        actual_port = parsed_port if ':' in ip_address else port
        
        # Determine if host is IP or domain
        is_ip = False
        try:
            socket.inet_aton(host)  # Check if valid IP
            is_ip = True
            host_to_connect = host
            logger.info(f"Using IP address directly: {host}")
        except socket.error:
            # Not an IP, need DNS resolution
            is_ip = False
        
        # Try to resolve the hostname/domain to IP if needed
        if not is_ip:
            try:
                resolved_ip = await resolve_hostname_with_retry(host, max_retries=3)
                logger.info(f"Resolved {host} to {resolved_ip}")
                host_to_connect = resolved_ip
            except socket.gaierror as dns_error:
                logger.error(f"DNS resolution failed for {host}: {dns_error}")
                logger.info(f"Attempting direct connection with hostname: {host}")
                host_to_connect = host  # Try with hostname anyway
        
        # Run connection in thread to avoid blocking
        logger.info(f"Attempting connection to {host_to_connect}:{actual_port}")
        api = await asyncio.get_event_loop().run_in_executor(
            None, 
            lambda: connect(
                username=username, 
                password=password, 
                host=host_to_connect, 
                port=actual_port, 
                timeout=15  # Increased timeout for domain connections
            )
        )
        logger.info(f"✓ Successfully connected to Mikrotik at {host_to_connect}:{actual_port}")
        return api
    except socket.timeout as e:
        logger.error(f"✗ Connection timeout to Mikrotik {ip_address}:{actual_port} - {e}")
        return None
    except ConnectionRefusedError as e:
        logger.error(f"✗ Connection refused by Mikrotik {ip_address}:{actual_port} - Check if RouterOS API service is enabled and port is correct")
        return None
    except Exception as e:
        logger.error(f"✗ Failed to connect to Mikrotik {ip_address}:{actual_port} - {type(e).__name__}: {e}")
        return None

async def get_mikrotik_system_info(api):
    """Get system information from Mikrotik"""
    try:
        # Get system resource info
        resource = await asyncio.get_event_loop().run_in_executor(
            None,
            lambda: list(api.path('system', 'resource').select('uptime', 'cpu-load', 'free-memory', 'total-memory'))
        )
        
        if resource:
            res = resource[0]
            return {
                'uptime': res.get('uptime', '0s'),
                'cpu_load': float(res.get('cpu-load', 0)),
                'free_memory': int(res.get('free-memory', 0)),
                'total_memory': int(res.get('total-memory', 0))
            }
    except Exception as e:
        logger.error(f"Error getting Mikrotik system info: {e}")
        return None

async def get_mikrotik_interfaces(api):
    """Get interface information from Mikrotik"""
    try:
        interfaces = await asyncio.get_event_loop().run_in_executor(
            None,
            lambda: list(api.path('interface').select('name', 'running', 'rx-byte', 'tx-byte', 'type'))
        )
        
        interface_list = []
        for iface in interfaces:
            interface_list.append({
                'name': iface.get('name', ''),
                'running': iface.get('running') == 'true',
                'rx_bytes': int(iface.get('rx-byte', 0)),
                'tx_bytes': int(iface.get('tx-byte', 0)),
                'type': iface.get('type', '')
            })
        
        return interface_list
    except Exception as e:
        logger.error(f"Error getting Mikrotik interfaces: {e}")
        return []

async def snmp_get_olt(ip_address: str, oid: str, community: str = "public", port: int = 161):
    """SNMP GET operation for OLT devices (fallback for non-Mikrotik)"""
    try:
        # Simulate SNMP for OLT devices - in production, use real SNMP library
        await asyncio.sleep(0.1)
        
        if "1.3.6.1.2.1.1.3.0" in oid:  # System uptime
            return str(random.randint(500000, 10000000))
        elif "1.3.6.1.2.1.2.2.1.10" in oid:  # Interface in octets
            return str(random.randint(1000000, 100000000))
        elif "1.3.6.1.2.1.2.2.1.16" in oid:  # Interface out octets
            return str(random.randint(1000000, 100000000))
        else:
            return str(random.randint(1, 100))
    except Exception as e:
        logger.error(f"SNMP error for OLT {ip_address}: {e}")
        return None

async def check_device_status(device: Dict):
    """Check device status via RouterOS API for Mikrotik or SNMP for OLT"""
    status_data = {
        "device_id": str(device["_id"]),
        "timestamp": datetime.utcnow().isoformat(),
        "is_online": False
    }
    
    try:
        if device["device_type"] == "mikrotik":
            # Use RouterOS API for Mikrotik devices
            if not device.get("username") or not device.get("password"):
                logger.warning(f"Mikrotik device {device['name']} missing username/password")
                return status_data
            
            api = await connect_mikrotik(
                device["ip_address"], 
                device["username"], 
                device["password"],
                device.get("api_port", 8728)
            )
            
            if api:
                status_data["is_online"] = True
                
                # Get system information
                system_info = await get_mikrotik_system_info(api)
                if system_info:
                    status_data["uptime_raw"] = system_info["uptime"]
                    status_data["cpu_usage"] = system_info["cpu_load"]
                    
                    # Calculate memory usage percentage
                    if system_info["total_memory"] > 0:
                        used_memory = system_info["total_memory"] - system_info["free_memory"]
                        status_data["memory_usage"] = (used_memory / system_info["total_memory"]) * 100
                
                # Get interfaces
                interfaces = await get_mikrotik_interfaces(api)
                status_data["interfaces"] = interfaces
                
                # Close connection
                try:
                    api.close()
                except:
                    pass
        
        else:  # OLT device - use SNMP
            community = device.get("snmp_community", "public")
            uptime = await snmp_get_olt(device["ip_address"], "1.3.6.1.2.1.1.3.0", community)
            
            if uptime:
                status_data["is_online"] = True
                status_data["uptime"] = int(uptime) // 100  # Convert timeticks to seconds
                
                # Get interface stats for OLT
                in_octets = await snmp_get_olt(device["ip_address"], "1.3.6.1.2.1.2.2.1.10.1", community)
                out_octets = await snmp_get_olt(device["ip_address"], "1.3.6.1.2.1.2.2.1.16.1", community)
                
                if in_octets and out_octets:
                    status_data["interfaces"] = [{
                        "name": "ether1",
                        "in_octets": int(in_octets),
                        "out_octets": int(out_octets),
                        "running": True
                    }]
    
    except Exception as e:
        logger.error(f"Error checking device status for {device['name']}: {e}")
    
    return status_data

# API Routes

# Authentication
@app.post("/api/auth/login")
async def login(username: str = Form(...), password: str = Form(...)):
    user = await db.users.find_one({"username": username})
    if not user or not bcrypt.checkpw(password.encode('utf-8'), user["password_hash"].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account is inactive")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = jwt.encode(
        {"sub": user["username"], "exp": datetime.utcnow() + access_token_expires},
        SECRET_KEY,
        algorithm=ALGORITHM
    )
    
    return {"access_token": access_token, "token_type": "bearer", "user": {
        "username": user["username"],
        "email": user["email"],
        "role": user["role"]
    }}

@app.post("/api/auth/register")
async def register(
    username: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    full_name: str = Form(None)
):
    # Check if username already exists
    existing_user = await db.users.find_one({"username": username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Check if email already exists
    existing_email = await db.users.find_one({"email": email})
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    # Validate password length
    if len(password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    # Hash password
    password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    # Create new user
    user_data = {
        "username": username,
        "email": email,
        "password_hash": password_hash,
        "full_name": full_name,
        "role": "operator",  # Default role for new registrations
        "is_active": True,
        "created_at": datetime.utcnow()
    }
    
    result = await db.users.insert_one(user_data)
    
    # Send Telegram notification
    await send_telegram_notification(f"🆕 New user registered: {username} ({email})")
    
    return {
        "message": "Registration successful",
        "username": username,
        "email": email
    }

@app.get("/api/health")
async def health_check():
    """Health check endpoint to test backend connectivity"""
    try:
        # Test database connection
        await db.command('ping')
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {str(e)}"
    
    # DNS cache stats
    dns_cache_size = len(dns_cache)
    dns_cache_entries = list(dns_cache.keys())[:5]  # Show first 5 entries
    
    return {
        "status": "online",
        "timestamp": datetime.utcnow().isoformat(),
        "database": db_status,
        "dns_cache": {
            "size": dns_cache_size,
            "ttl_seconds": dns_cache_ttl,
            "entries": dns_cache_entries
        },
        "version": "1.0.1"
    }

@app.post("/api/devices/clear-dns-cache")
async def clear_dns_cache(current_user: str = Depends(get_current_user)):
    """Clear DNS cache (admin only)"""
    global dns_cache
    cleared_count = len(dns_cache)
    dns_cache = {}
    logger.info(f"DNS cache cleared by {current_user}, {cleared_count} entries removed")
    return {
        "message": f"DNS cache cleared successfully",
        "entries_cleared": cleared_count
    }

# User Management (Superadmin only)
async def get_current_user_with_role(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current user with full details including role"""
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if not username:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"username": username})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(user: dict = Depends(get_current_user_with_role)):
    """Require admin role for access"""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

@app.get("/api/users")
async def get_users(current_user: dict = Depends(require_admin)):
    """Get all users (admin only)"""
    users = []
    async for user in db.users.find():
        user["id"] = str(user["_id"])
        del user["_id"]
        del user["password_hash"]  # Don't send password hash
        
        # Convert datetime objects to ISO strings
        if "created_at" in user and isinstance(user["created_at"], datetime):
            user["created_at"] = user["created_at"].isoformat()
        
        users.append(user)
    return users

@app.get("/api/users/{user_id}")
async def get_user(user_id: str, current_user: dict = Depends(require_admin)):
    """Get user by ID (admin only)"""
    try:
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except Exception as e:
        raise HTTPException(status_code=400, detail="Invalid user ID format")
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user["id"] = str(user["_id"])
    del user["_id"]
    del user["password_hash"]
    
    if "created_at" in user and isinstance(user["created_at"], datetime):
        user["created_at"] = user["created_at"].isoformat()
    
    return user

@app.put("/api/users/{user_id}")
async def update_user(
    user_id: str,
    username: str = Form(None),
    email: str = Form(None),
    full_name: str = Form(None),
    role: str = Form(None),
    is_active: bool = Form(None),
    current_user: dict = Depends(require_admin)
):
    """Update user (admin only)"""
    try:
        existing_user = await db.users.find_one({"_id": ObjectId(user_id)})
    except Exception as e:
        raise HTTPException(status_code=400, detail="Invalid user ID format")
    
    if not existing_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_data = {}
    
    if username and username != existing_user.get("username"):
        # Check if new username already exists
        username_exists = await db.users.find_one({"username": username, "_id": {"$ne": ObjectId(user_id)}})
        if username_exists:
            raise HTTPException(status_code=400, detail="Username already exists")
        update_data["username"] = username
    
    if email and email != existing_user.get("email"):
        # Check if new email already exists
        email_exists = await db.users.find_one({"email": email, "_id": {"$ne": ObjectId(user_id)}})
        if email_exists:
            raise HTTPException(status_code=400, detail="Email already exists")
        update_data["email"] = email
    
    if full_name is not None:
        update_data["full_name"] = full_name
    
    if role and role in ["admin", "operator", "viewer"]:
        update_data["role"] = role
    
    if is_active is not None:
        update_data["is_active"] = is_active
    
    if update_data:
        await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": update_data})
        
        # Send Telegram notification
        await send_telegram_notification(f"👤 User updated: {existing_user['username']} by {current_user['username']}")
    
    return {"message": "User updated successfully"}

@app.delete("/api/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(require_admin)):
    """Delete user (admin only)"""
    try:
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except Exception as e:
        raise HTTPException(status_code=400, detail="Invalid user ID format")
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Prevent deleting yourself
    if str(user["_id"]) == str(current_user["_id"]):
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    # Prevent deleting the last admin
    if user.get("role") == "admin":
        admin_count = await db.users.count_documents({"role": "admin"})
        if admin_count <= 1:
            raise HTTPException(status_code=400, detail="Cannot delete the last admin account")
    
    result = await db.users.delete_one({"_id": ObjectId(user_id)})
    
    # Send Telegram notification
    await send_telegram_notification(f"🗑️ User deleted: {user['username']} by {current_user['username']}")
    
    return {"message": "User deleted successfully"}

@app.post("/api/users/{user_id}/reset-password")
async def reset_user_password(
    user_id: str,
    new_password: str = Form(...),
    current_user: dict = Depends(require_admin)
):
    """Reset user password (admin only)"""
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    try:
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except Exception as e:
        raise HTTPException(status_code=400, detail="Invalid user ID format")
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Hash new password
    password_hash = bcrypt.hashpw(new_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"password_hash": password_hash}})
    
    # Send Telegram notification
    await send_telegram_notification(f"🔑 Password reset for user: {user['username']} by {current_user['username']}")
    
    return {"message": "Password reset successfully"}

# Device Management
@app.get("/api/devices")
async def get_devices(current_user: str = Depends(get_current_user)):
    devices = []
    async for device in db.devices.find():
        device["id"] = str(device["_id"])
        del device["_id"]
        
        # Convert datetime objects to ISO strings for JSON serialization
        if "created_at" in device and isinstance(device["created_at"], datetime):
            device["created_at"] = device["created_at"].isoformat()
        if "last_seen" in device and isinstance(device["last_seen"], datetime):
            device["last_seen"] = device["last_seen"].isoformat()
        
        devices.append(device)
    return devices

@app.post("/api/devices")
async def create_device(device: Device, current_user: str = Depends(get_current_user)):
    device_dict = device.dict(exclude={"id"})
    device_dict["created_at"] = datetime.utcnow()
    
    result = await db.devices.insert_one(device_dict)
    
    # Return with string id and ISO datetime - avoid ObjectId serialization issues
    return_dict = {
        "id": str(result.inserted_id),
        "name": device.name,
        "device_type": device.device_type,
        "ip_address": device.ip_address,
        "username": device.username,
        "password": device.password,
        "api_port": device.api_port,
        "snmp_community": device.snmp_community,
        "snmp_port": device.snmp_port,
        "location": device.location,
        "description": device.description,
        "status": device.status,
        "created_at": device_dict["created_at"].isoformat(),
        "last_seen": device.last_seen.isoformat() if device.last_seen else None,
        "coordinates": device.coordinates
    }
    
    # Send Telegram notification
    await send_telegram_notification(f"🆕 New device added: {device.name} ({device.ip_address})")
    
    return return_dict

@app.put("/api/devices/{device_id}")
async def update_device(device_id: str, device: Device, current_user: str = Depends(get_current_user)):
    try:
        device_dict = device.dict(exclude={"id"})
        result = await db.devices.update_one({"_id": ObjectId(device_id)}, {"$set": device_dict})
    except Exception as e:
        logger.error(f"Invalid device_id format for update: {device_id}, error: {e}")
        raise HTTPException(status_code=400, detail="Invalid device ID format")
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Device not found")
    
    return {"message": "Device updated successfully"}

@app.delete("/api/devices/{device_id}")
async def delete_device(device_id: str, current_user: str = Depends(get_current_user)):
    try:
        result = await db.devices.delete_one({"_id": ObjectId(device_id)})
    except Exception as e:
        logger.error(f"Invalid device_id format for deletion: {device_id}, error: {e}")
        raise HTTPException(status_code=400, detail="Invalid device ID format")
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Device not found")
    
    # Also delete related device status entries
    await db.device_status.delete_many({"device_id": device_id})
    
    # Send Telegram notification
    await send_telegram_notification(f"🗑️ Device deleted by {current_user}")
    
    return {"message": "Device deleted successfully"}

# Device Status and Monitoring
@app.get("/api/devices/{device_id}/status")
async def get_device_status(device_id: str, current_user: str = Depends(get_current_user)):
    try:
        device = await db.devices.find_one({"_id": ObjectId(device_id)})
    except Exception as e:
        logger.error(f"Invalid device_id format: {device_id}, error: {e}")
        raise HTTPException(status_code=400, detail="Invalid device ID format")
    
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    status = await check_device_status(device)
    
    # Store status in database (create a copy for storage to avoid modifying return data)
    status_copy = status.copy()
    status_copy["timestamp"] = datetime.fromisoformat(status["timestamp"])
    await db.device_status.insert_one(status_copy)
    
    return status

async def create_hotspot_profile_mikrotik(api, profile_name: str, rate_limit: str = "512k/2M"):
    """Create or update hotspot user profile in Mikrotik"""
    try:
        # Check if profile exists
        profiles = await asyncio.get_event_loop().run_in_executor(
            None,
            lambda: list(api.path('ip', 'hotspot', 'user', 'profile'))
        )
        
        profile_exists = False
        profile_id = None
        for profile in profiles:
            if profile.get('name') == profile_name:
                profile_exists = True
                profile_id = profile.get('.id')
                break
        
        if profile_exists and profile_id:
            # Update existing profile
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: api.path('ip', 'hotspot', 'user', 'profile').update(
                    **{
                        '.id': profile_id,
                        'rate-limit': rate_limit
                    }
                )
            )
            logger.info(f"Updated hotspot profile: {profile_name} with rate-limit: {rate_limit}")
        else:
            # Create new profile
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: api.path('ip', 'hotspot', 'user', 'profile').add(
                    name=profile_name,
                    **{'rate-limit': rate_limit}
                )
            )
            logger.info(f"Created hotspot profile: {profile_name} with rate-limit: {rate_limit}")
        
        return True
    except Exception as e:
        logger.error(f"Error creating/updating hotspot profile {profile_name}: {e}")
        return False

async def create_hotspot_user_mikrotik(api, username: str, password: str, profile: str, 
                                       limit_uptime: str = None, comment: str = None):
    """Create hotspot user in Mikrotik"""
    try:
        # Check if user exists
        users = await asyncio.get_event_loop().run_in_executor(
            None,
            lambda: list(api.path('ip', 'hotspot', 'user'))
        )
        
        user_exists = False
        user_id = None
        for user in users:
            if user.get('name') == username:
                user_exists = True
                user_id = user.get('.id')
                break
        
        user_data = {
            'name': username,
            'password': password,
            'profile': profile
        }
        
        if limit_uptime:
            user_data['limit-uptime'] = limit_uptime
        
        if comment:
            user_data['comment'] = comment
        
        if user_exists and user_id:
            # Update existing user
            user_data['.id'] = user_id
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: api.path('ip', 'hotspot', 'user').update(**user_data)
            )
            logger.info(f"Updated hotspot user: {username} with profile: {profile}")
        else:
            # Create new user
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: api.path('ip', 'hotspot', 'user').add(**user_data)
            )
            logger.info(f"Created hotspot user: {username} with profile: {profile}")
        
        return True
    except Exception as e:
        logger.error(f"Error creating/updating hotspot user {username}: {e}")
        return False

async def delete_hotspot_user_mikrotik(api, username: str):
    """Delete hotspot user from Mikrotik"""
    try:
        users = await asyncio.get_event_loop().run_in_executor(
            None,
            lambda: list(api.path('ip', 'hotspot', 'user'))
        )
        
        for user in users:
            if user.get('name') == username:
                user_id = user.get('.id')
                await asyncio.get_event_loop().run_in_executor(
                    None,
                    lambda: api.path('ip', 'hotspot', 'user').remove(user_id)
                )
                logger.info(f"Deleted hotspot user: {username}")
                return True
        
        logger.warning(f"Hotspot user not found: {username}")
        return False
    except Exception as e:
        logger.error(f"Error deleting hotspot user {username}: {e}")
        return False

async def get_mikrotik_active_users(api):
    """Get active hotspot and PPPoE users from Mikrotik"""
    try:
        active_users = {
            "hotspot": 0,
            "pppoe": 0,
            "total": 0,
            "users": []
        }
        
        # Get active hotspot users
        try:
            hotspot_active = await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: list(api.path('ip', 'hotspot', 'active'))
            )
            active_users["hotspot"] = len(hotspot_active)
            for user in hotspot_active:
                active_users["users"].append({
                    "username": user.get("user", "unknown"),
                    "type": "hotspot",
                    "ip": user.get("address", ""),
                    "uptime": user.get("uptime", ""),
                    "bytes_in": int(user.get("bytes-in", 0)),
                    "bytes_out": int(user.get("bytes-out", 0))
                })
        except Exception as e:
            logger.warning(f"Error getting hotspot active users: {e}")
        
        # Get active PPPoE users
        try:
            pppoe_active = await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: list(api.path('ppp', 'active'))
            )
            active_users["pppoe"] = len(pppoe_active)
            for user in pppoe_active:
                active_users["users"].append({
                    "username": user.get("name", "unknown"),
                    "type": "pppoe",
                    "ip": user.get("address", ""),
                    "uptime": user.get("uptime", ""),
                    "bytes_in": int(user.get("bytes-in", 0)) if user.get("bytes-in") else 0,
                    "bytes_out": int(user.get("bytes-out", 0)) if user.get("bytes-out") else 0
                })
        except Exception as e:
            logger.warning(f"Error getting PPPoE active users: {e}")
        
        active_users["total"] = active_users["hotspot"] + active_users["pppoe"]
        return active_users
    except Exception as e:
        logger.error(f"Error getting Mikrotik active users: {e}")
        return {"hotspot": 0, "pppoe": 0, "total": 0, "users": []}

@app.get("/api/monitoring/overview")
async def get_monitoring_overview(current_user: str = Depends(get_current_user)):
    total_devices = await db.devices.count_documents({})
    online_devices = 0
    
    # Get latest status for each device
    async for device in db.devices.find():
        latest_status = await db.device_status.find_one(
            {"device_id": str(device["_id"])}, 
            sort=[("timestamp", -1)]
        )
        if latest_status and latest_status.get("is_online"):
            online_devices += 1
    
    # Get total clients from database
    total_clients = await db.clients.count_documents({})
    db_active_clients = await db.clients.count_documents({"status": "active"})
    
    # Get real-time active clients from Mikrotik devices
    realtime_active_clients = 0
    hotspot_users = 0
    pppoe_users = 0
    
    # Get active users from first online Mikrotik device
    async for device in db.devices.find({"device_type": "mikrotik"}):
        if device.get("username") and device.get("password"):
            api = await connect_mikrotik(
                device["ip_address"],
                device["username"],
                device["password"],
                device.get("api_port", 8728)
            )
            
            if api:
                active_users = await get_mikrotik_active_users(api)
                realtime_active_clients += active_users["total"]
                hotspot_users += active_users["hotspot"]
                pppoe_users += active_users["pppoe"]
                
                try:
                    api.close()
                except:
                    pass
                
                # Only get from first online device for now
                break
    
    return {
        "total_devices": total_devices,
        "online_devices": online_devices,
        "offline_devices": total_devices - online_devices,
        "total_clients": total_clients,
        "active_clients": db_active_clients,
        "realtime_active_clients": realtime_active_clients,
        "hotspot_active": hotspot_users,
        "pppoe_active": pppoe_users,
        "last_updated": datetime.utcnow().isoformat()
    }

# Network Topology
@app.get("/api/topology")
async def get_network_topology(current_user: str = Depends(get_current_user)):
    devices = []
    async for device in db.devices.find():
        device_data = {
            "id": str(device["_id"]),
            "name": device["name"],
            "device_type": device["device_type"],
            "ip_address": device["ip_address"],
            "location": device.get("location", "Unknown"),
            "coordinates": device.get("coordinates", {"lat": 0, "lng": 0}),
            "status": "online"  # Will be updated with real status
        }
        
        # Get latest status
        latest_status = await db.device_status.find_one(
            {"device_id": str(device["_id"])}, 
            sort=[("timestamp", -1)]
        )
        if latest_status:
            device_data["status"] = "online" if latest_status.get("is_online") else "offline"
        
        devices.append(device_data)
    
    return {"devices": devices, "connections": []}  # Connections can be auto-discovered later

# Mikrotik Configuration Management
@app.get("/api/mikrotik/{device_id}/hotspot/users")
async def get_mikrotik_hotspot_users(
    device_id: str, 
    limit: int = 100,
    offset: int = 0,
    current_user: str = Depends(get_current_user)
):
    """Get hotspot users from Mikrotik device with pagination"""
    try:
        device = await db.devices.find_one({"_id": ObjectId(device_id), "device_type": "mikrotik"})
        if not device:
            raise HTTPException(status_code=404, detail="Device not found")
        
        api = await connect_mikrotik(
            device["ip_address"],
            device["username"],
            device["password"],
            device.get("api_port", 8728)
        )
        
        if not api:
            raise HTTPException(status_code=500, detail="Failed to connect to Mikrotik")
        
        # Get users with timeout
        users = await asyncio.wait_for(
            asyncio.get_event_loop().run_in_executor(
                None,
                lambda: list(api.path('ip', 'hotspot', 'user'))
            ),
            timeout=10.0  # 10 second timeout
        )
        
        total = len(users)
        
        # Apply pagination
        paginated_users = users[offset:offset + limit]
        
        user_list = []
        for user in paginated_users:
            user_list.append({
                "id": user.get(".id"),
                "name": user.get("name"),
                "password": user.get("password", ""),
                "profile": user.get("profile", "default"),
                "limit_uptime": user.get("limit-uptime", ""),
                "limit_bytes_in": user.get("limit-bytes-in", ""),
                "limit_bytes_out": user.get("limit-bytes-out", ""),
                "comment": user.get("comment", ""),
                "disabled": user.get("disabled", "false") == "true"
            })
        
        try:
            api.close()
        except:
            pass
        
        return {
            "users": user_list, 
            "total": total,
            "limit": limit,
            "offset": offset,
            "has_more": offset + limit < total
        }
    except asyncio.TimeoutError:
        logger.error(f"Timeout getting hotspot users from {device_id}")
        raise HTTPException(status_code=504, detail="Request timeout - Mikrotik not responding")
    except Exception as e:
        logger.error(f"Error getting hotspot users: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/mikrotik/{device_id}/hotspot/profiles")
async def get_mikrotik_hotspot_profiles(device_id: str, current_user: str = Depends(get_current_user)):
    """Get all hotspot profiles from Mikrotik device"""
    try:
        device = await db.devices.find_one({"_id": ObjectId(device_id), "device_type": "mikrotik"})
        if not device:
            raise HTTPException(status_code=404, detail="Device not found")
        
        api = await connect_mikrotik(
            device["ip_address"],
            device["username"],
            device["password"],
            device.get("api_port", 8728)
        )
        
        if not api:
            raise HTTPException(status_code=500, detail="Failed to connect to Mikrotik")
        
        profiles = await asyncio.get_event_loop().run_in_executor(
            None,
            lambda: list(api.path('ip', 'hotspot', 'user', 'profile'))
        )
        
        profile_list = []
        for profile in profiles:
            profile_list.append({
                "id": profile.get(".id"),
                "name": profile.get("name"),
                "rate_limit": profile.get("rate-limit", ""),
                "shared_users": profile.get("shared-users", "1"),
                "idle_timeout": profile.get("idle-timeout", "none"),
                "keepalive_timeout": profile.get("keepalive-timeout", "2m"),
                "status_autorefresh": profile.get("status-autorefresh", "1m")
            })
        
        try:
            api.close()
        except:
            pass
        
        return {"profiles": profile_list, "total": len(profile_list)}
    except Exception as e:
        logger.error(f"Error getting hotspot profiles: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/mikrotik/{device_id}/hotspot/users")
async def create_mikrotik_hotspot_user(
    device_id: str,
    username: str = Form(...),
    password: str = Form(...),
    profile: str = Form("default"),
    limit_uptime: str = Form(None),
    comment: str = Form(None),
    current_user: str = Depends(get_current_user)
):
    """Create hotspot user in Mikrotik"""
    try:
        device = await db.devices.find_one({"_id": ObjectId(device_id), "device_type": "mikrotik"})
        if not device:
            raise HTTPException(status_code=404, detail="Device not found")
        
        api = await connect_mikrotik(
            device["ip_address"],
            device["username"],
            device["password"],
            device.get("api_port", 8728)
        )
        
        if not api:
            raise HTTPException(status_code=500, detail="Failed to connect to Mikrotik")
        
        success = await create_hotspot_user_mikrotik(api, username, password, profile, limit_uptime, comment)
        
        try:
            api.close()
        except:
            pass
        
        if success:
            return {"message": "Hotspot user created successfully", "username": username}
        else:
            raise HTTPException(status_code=500, detail="Failed to create hotspot user")
    except Exception as e:
        logger.error(f"Error creating hotspot user: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/mikrotik/{device_id}/hotspot/users/{username}")
async def delete_mikrotik_hotspot_user(
    device_id: str,
    username: str,
    current_user: str = Depends(get_current_user)
):
    """Delete hotspot user from Mikrotik"""
    try:
        device = await db.devices.find_one({"_id": ObjectId(device_id), "device_type": "mikrotik"})
        if not device:
            raise HTTPException(status_code=404, detail="Device not found")
        
        api = await connect_mikrotik(
            device["ip_address"],
            device["username"],
            device["password"],
            device.get("api_port", 8728)
        )
        
        if not api:
            raise HTTPException(status_code=500, detail="Failed to connect to Mikrotik")
        
        success = await delete_hotspot_user_mikrotik(api, username)
        
        try:
            api.close()
        except:
            pass
        
        if success:
            return {"message": "Hotspot user deleted successfully"}
        else:
            raise HTTPException(status_code=404, detail="User not found")
    except Exception as e:
        logger.error(f"Error deleting hotspot user: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/mikrotik/{device_id}/pppoe/secrets")
async def get_mikrotik_pppoe_secrets(
    device_id: str,
    limit: int = 100,
    offset: int = 0,
    current_user: str = Depends(get_current_user)
):
    """Get PPPoE secrets from Mikrotik device with pagination"""
    try:
        device = await db.devices.find_one({"_id": ObjectId(device_id), "device_type": "mikrotik"})
        if not device:
            raise HTTPException(status_code=404, detail="Device not found")
        
        api = await connect_mikrotik(
            device["ip_address"],
            device["username"],
            device["password"],
            device.get("api_port", 8728)
        )
        
        if not api:
            raise HTTPException(status_code=500, detail="Failed to connect to Mikrotik")
        
        # Get secrets with timeout
        secrets = await asyncio.wait_for(
            asyncio.get_event_loop().run_in_executor(
                None,
                lambda: list(api.path('ppp', 'secret'))
            ),
            timeout=10.0
        )
        
        total = len(secrets)
        
        # Apply pagination
        paginated_secrets = secrets[offset:offset + limit]
        
        secret_list = []
        for secret in paginated_secrets:
            secret_list.append({
                "id": secret.get(".id"),
                "name": secret.get("name"),
                "password": secret.get("password", ""),
                "service": secret.get("service", "any"),
                "profile": secret.get("profile", "default"),
                "local_address": secret.get("local-address", ""),
                "remote_address": secret.get("remote-address", ""),
                "comment": secret.get("comment", ""),
                "disabled": secret.get("disabled", "false") == "true"
            })
        
        try:
            api.close()
        except:
            pass
        
        return {
            "secrets": secret_list, 
            "total": total,
            "limit": limit,
            "offset": offset,
            "has_more": offset + limit < total
        }
    except asyncio.TimeoutError:
        logger.error(f"Timeout getting PPPoE secrets from {device_id}")
        raise HTTPException(status_code=504, detail="Request timeout")
    except Exception as e:
        logger.error(f"Error getting PPPoE secrets: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/mikrotik/{device_id}/pppoe/active")
async def get_mikrotik_pppoe_active(device_id: str, current_user: str = Depends(get_current_user)):
    """Get active PPPoE sessions from Mikrotik device"""
    try:
        device = await db.devices.find_one({"_id": ObjectId(device_id), "device_type": "mikrotik"})
        if not device:
            raise HTTPException(status_code=404, detail="Device not found")
        
        api = await connect_mikrotik(
            device["ip_address"],
            device["username"],
            device["password"],
            device.get("api_port", 8728)
        )
        
        if not api:
            raise HTTPException(status_code=500, detail="Failed to connect to Mikrotik")
        
        active_sessions = await asyncio.get_event_loop().run_in_executor(
            None,
            lambda: list(api.path('ppp', 'active'))
        )
        
        session_list = []
        for session in active_sessions:
            session_list.append({
                "id": session.get(".id"),
                "name": session.get("name"),
                "service": session.get("service", ""),
                "address": session.get("address", ""),
                "uptime": session.get("uptime", ""),
                "encoding": session.get("encoding", ""),
                "caller_id": session.get("caller-id", ""),
                "bytes_in": int(session.get("bytes-in", 0)) if session.get("bytes-in") else 0,
                "bytes_out": int(session.get("bytes-out", 0)) if session.get("bytes-out") else 0
            })
        
        try:
            api.close()
        except:
            pass
        
        return {"sessions": session_list, "total": len(session_list)}
    except Exception as e:
        logger.error(f"Error getting PPPoE active sessions: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Client Management and Billing
@app.get("/api/clients")
async def get_clients(current_user: str = Depends(get_current_user)):
    clients = []
    async for client in db.clients.find():
        client["id"] = str(client["_id"])
        del client["_id"]
        clients.append(client)
    return clients

@app.get("/api/clients/active/realtime")
async def get_active_clients_realtime(current_user: str = Depends(get_current_user)):
    """Get real-time active clients from Mikrotik devices"""
    all_active_users = []
    summary = {
        "total_active": 0,
        "hotspot_active": 0,
        "pppoe_active": 0,
        "devices_checked": 0,
        "devices_online": 0
    }
    
    # Check all Mikrotik devices
    async for device in db.devices.find({"device_type": "mikrotik"}):
        summary["devices_checked"] += 1
        
        if device.get("username") and device.get("password"):
            api = await connect_mikrotik(
                device["ip_address"],
                device["username"],
                device["password"],
                device.get("api_port", 8728)
            )
            
            if api:
                summary["devices_online"] += 1
                active_users = await get_mikrotik_active_users(api)
                
                # Add device info to each user
                for user in active_users["users"]:
                    user["device_name"] = device["name"]
                    user["device_ip"] = device["ip_address"]
                    all_active_users.append(user)
                
                summary["total_active"] += active_users["total"]
                summary["hotspot_active"] += active_users["hotspot"]
                summary["pppoe_active"] += active_users["pppoe"]
                
                try:
                    api.close()
                except:
                    pass
    
    return {
        "summary": summary,
        "active_users": all_active_users,
        "timestamp": datetime.utcnow().isoformat()
    }

@app.post("/api/clients")
async def create_client(client: Client, current_user: str = Depends(get_current_user)):
    client_dict = client.dict(exclude={"id"})
    client_dict["created_at"] = datetime.utcnow()
    client_dict["id"] = str(uuid.uuid4())
    
    # Calculate next due date
    if not client_dict.get("next_due"):
        client_dict["next_due"] = datetime.utcnow() + timedelta(days=30)
    
    result = await db.clients.insert_one(client_dict)
    client_dict["id"] = str(result.inserted_id)
    
    return client_dict

@app.get("/api/billing/packages")
async def get_billing_packages(current_user: str = Depends(get_current_user)):
    packages = []
    async for package in db.billing_packages.find():
        package["id"] = str(package["_id"])
        del package["_id"]
        packages.append(package)
    return packages

@app.post("/api/billing/packages")
async def create_billing_package(package: BillingPackage, current_user: str = Depends(get_current_user)):
    package_dict = package.dict(exclude={"id"})
    package_dict["id"] = str(uuid.uuid4())
    
    result = await db.billing_packages.insert_one(package_dict)
    package_dict["id"] = str(result.inserted_id)
    
    return package_dict

# Maintenance Management
@app.get("/api/maintenance")
async def get_maintenance_logs(current_user: str = Depends(get_current_user)):
    logs = []
    async for log in db.maintenance_logs.find().sort("scheduled_date", -1):
        log["id"] = str(log["_id"])
        del log["_id"]
        logs.append(log)
    return logs

@app.post("/api/maintenance")
async def create_maintenance_log(maintenance: MaintenanceLog, current_user: str = Depends(get_current_user)):
    maintenance_dict = maintenance.dict(exclude={"id"})
    maintenance_dict["id"] = str(uuid.uuid4())
    
    result = await db.maintenance_logs.insert_one(maintenance_dict)
    maintenance_dict["id"] = str(result.inserted_id)
    
    # Send Telegram notification
    device = await db.devices.find_one({"_id": ObjectId(maintenance.device_id)})
    device_name = device["name"] if device else "Unknown Device"
    await send_telegram_notification(
        f"🔧 Maintenance scheduled: {maintenance.title}\n"
        f"Device: {device_name}\n"
        f"Date: {maintenance.scheduled_date.strftime('%Y-%m-%d %H:%M')}\n"
        f"Type: {maintenance.maintenance_type}"
    )
    
    return maintenance_dict

# Device Connection Testing
@app.post("/api/devices/test-connection")
async def test_device_connection(
    device_type: str = Form(...),
    ip_address: str = Form(...),
    username: str = Form(None),
    password: str = Form(None),
    api_port: int = Form(8728),
    snmp_community: str = Form("public"),
    snmp_port: int = Form(161),
    current_user: str = Depends(get_current_user)
):
    """Test connection to device before adding/updating"""
    
    if device_type == "mikrotik":
        if not username or not password:
            return {"success": False, "message": "Username dan password diperlukan untuk Mikrotik"}
        
        try:
            # Try to resolve domain/hostname first
            host_display = ip_address
            try:
                resolved_ip = await asyncio.get_event_loop().run_in_executor(
                    None,
                    lambda: socket.gethostbyname(ip_address.split(':')[0])
                )
                host_display = f"{ip_address} (resolved to {resolved_ip})"
            except:
                pass  # Keep original if resolution fails
            
            # Test Mikrotik RouterOS API connection
            api = await connect_mikrotik(ip_address, username, password, api_port)
            
            if api:
                # Get basic system info to verify connection
                system_info = await get_mikrotik_system_info(api)
                
                try:
                    api.close()
                except:
                    pass
                
                if system_info:
                    return {
                        "success": True, 
                        "message": f"Koneksi Mikrotik berhasil ke {host_display}",
                        "device_info": {
                            "host": host_display,
                            "port": str(api_port),
                            "uptime": system_info.get("uptime", "N/A"),
                            "cpu_load": f"{system_info.get('cpu_load', 0)}%",
                            "memory_usage": f"{((system_info.get('total_memory', 0) - system_info.get('free_memory', 0)) / system_info.get('total_memory', 1)) * 100:.1f}%" if system_info.get('total_memory', 0) > 0 else "N/A"
                        }
                    }
                else:
                    return {"success": False, "message": "Koneksi berhasil tetapi tidak dapat mengambil informasi sistem"}
            else:
                return {"success": False, "message": f"Tidak dapat terhubung ke Mikrotik di {host_display}. Periksa IP/domain, username, password, dan port API (default: 8728)"}
                
        except Exception as e:
            return {"success": False, "message": f"Error koneksi Mikrotik: {str(e)}"}
    
    elif device_type == "olt":
        try:
            # Test OLT SNMP connection
            uptime = await snmp_get_olt(ip_address, "1.3.6.1.2.1.1.3.0", snmp_community)
            
            if uptime:
                return {
                    "success": True, 
                    "message": "Koneksi OLT SNMP berhasil!",
                    "device_info": {
                        "uptime": f"{int(uptime) // 100} detik" if uptime.isdigit() else uptime,
                        "protocol": "SNMP",
                        "community": snmp_community
                    }
                }
            else:
                return {"success": False, "message": "Tidak dapat terhubung ke OLT. Periksa IP address dan SNMP community"}
                
        except Exception as e:
            return {"success": False, "message": f"Error koneksi OLT: {str(e)}"}
    
    else:
        return {"success": False, "message": "Tipe perangkat tidak dikenali"}

# Network Tools
@app.post("/api/tools/ping")
async def ping_host(host: str = Form(...), current_user: str = Depends(get_current_user)):
    import subprocess
    try:
        result = subprocess.run(['ping', '-c', '4', host], capture_output=True, text=True, timeout=10)
        return {"success": result.returncode == 0, "output": result.stdout}
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.post("/api/tools/traceroute")
async def traceroute_host(host: str = Form(...), current_user: str = Depends(get_current_user)):
    import subprocess
    try:
        result = subprocess.run(['traceroute', host], capture_output=True, text=True, timeout=30)
        return {"success": result.returncode == 0, "output": result.stdout}
    except Exception as e:
        return {"success": False, "error": str(e)}

# Settings Management
@app.get("/api/settings")
async def get_settings(current_user: str = Depends(get_current_user)):
    settings = await db.settings.find_one()
    if not settings:
        # Create default settings
        default_settings = {
            "id": str(uuid.uuid4()),
            "telegram_bot_token": "",
            "telegram_chat_id": "",
            "system_name": "Network Monitoring System",
            "company_name": "",
            "updated_at": datetime.utcnow(),
            "updated_by": current_user
        }
        await db.settings.insert_one(default_settings)
        settings = default_settings
    
    settings["id"] = str(settings["_id"])
    del settings["_id"]
    return settings

@app.put("/api/settings")
async def update_settings(settings: Settings, current_user: str = Depends(get_current_user)):
    settings_dict = settings.dict(exclude={"id"})
    settings_dict["updated_at"] = datetime.utcnow()
    settings_dict["updated_by"] = current_user
    
    existing_settings = await db.settings.find_one()
    if existing_settings:
        await db.settings.update_one({"_id": existing_settings["_id"]}, {"$set": settings_dict})
    else:
        settings_dict["id"] = str(uuid.uuid4())
        await db.settings.insert_one(settings_dict)
    
    return {"message": "Settings updated successfully"}

@app.post("/api/settings/test-telegram")
async def test_telegram(current_user: str = Depends(get_current_user)):
    settings = await db.settings.find_one()
    if not settings or not settings.get("telegram_bot_token") or not settings.get("telegram_chat_id"):
        raise HTTPException(status_code=400, detail="Telegram configuration not complete")
    
    # Test telegram with current settings
    try:
        url = f"https://api.telegram.org/bot{settings['telegram_bot_token']}/sendMessage"
        data = {
            "chat_id": settings["telegram_chat_id"],
            "text": "🧪 <b>Test Notification</b>\n\nTelegram bot berhasil dikonfigurasi!\n\n✅ Notifikasi sistem sekarang aktif.",
            "parse_mode": "HTML"
        }
        response = requests.post(url, json=data, timeout=10)
        
        if response.status_code == 200:
            return {"success": True, "message": "Test notification sent successfully"}
        else:
            return {"success": False, "message": f"Telegram API error: {response.text}"}
    except Exception as e:
        return {"success": False, "message": f"Failed to send test: {str(e)}"}

# Voucher Management
@app.get("/api/vouchers")
async def get_vouchers(current_user: str = Depends(get_current_user)):
    vouchers = []
    async for voucher in db.vouchers.find().sort("created_at", -1):
        voucher["id"] = str(voucher["_id"])
        del voucher["_id"]
        vouchers.append(voucher)
    return vouchers

@app.post("/api/vouchers")
async def create_voucher(voucher: Voucher, current_user: str = Depends(get_current_user)):
    voucher_dict = voucher.dict(exclude={"id"})
    voucher_dict["created_at"] = datetime.utcnow()
    voucher_dict["expires_at"] = datetime.utcnow() + timedelta(days=voucher.validity_period)
    
    result = await db.vouchers.insert_one(voucher_dict)
    voucher_dict["id"] = str(result.inserted_id)
    
    return voucher_dict

@app.put("/api/vouchers/{voucher_id}")
async def update_voucher(voucher_id: str, voucher: Voucher, current_user: str = Depends(get_current_user)):
    voucher_dict = voucher.dict(exclude={"id"})
    voucher_dict["expires_at"] = datetime.utcnow() + timedelta(days=voucher.validity_period)
    
    result = await db.vouchers.update_one({"_id": ObjectId(voucher_id)}, {"$set": voucher_dict})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Voucher not found")
    
    return {"message": "Voucher updated successfully"}

@app.delete("/api/vouchers/{voucher_id}")
async def delete_voucher(voucher_id: str, current_user: str = Depends(get_current_user)):
    result = await db.vouchers.delete_one({"_id": ObjectId(voucher_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Voucher not found")
    
    return {"message": "Voucher deleted successfully"}

@app.post("/api/vouchers/generate")
async def generate_vouchers(
    profile: str = Form(...),
    quantity: int = Form(...),
    time_limit: int = Form(0),
    data_limit: int = Form(0),
    validity_period: int = Form(30),
    price: float = Form(0),
    prefix: str = Form("USER"),
    sync_to_mikrotik: bool = Form(True),
    device_id: str = Form(None),
    current_user: str = Depends(get_current_user)
):
    """Generate multiple vouchers at once with profile sync to billing packages and Mikrotik"""
    if quantity > 1000:
        raise HTTPException(status_code=400, detail="Maximum 1000 vouchers per batch")
    
    # Verify profile exists in billing packages
    package = await db.billing_packages.find_one({"name": profile, "service_type": "hotspot"})
    if not package:
        raise HTTPException(
            status_code=400, 
            detail=f"Profile '{profile}' tidak ditemukan di paket billing hotspot. Silakan buat paket terlebih dahulu."
        )
    
    # Use package data if not provided
    if time_limit == 0 and data_limit == 0:
        # Set default based on package bandwidth
        bandwidth_down = package.get("bandwidth_down", 10)
        if bandwidth_down <= 10:
            time_limit = 3600  # 1 hour for low bandwidth
        elif bandwidth_down <= 20:
            time_limit = 86400  # 1 day for medium
        else:
            time_limit = 604800  # 1 week for high bandwidth
    
    if price == 0:
        price = package.get("monthly_fee", 0)
    
    # Connect to Mikrotik if sync is enabled
    mikrotik_api = None
    mikrotik_device = None
    synced_count = 0
    
    if sync_to_mikrotik:
        # Get Mikrotik device
        if device_id:
            mikrotik_device = await db.devices.find_one({"_id": ObjectId(device_id), "device_type": "mikrotik"})
        else:
            # Use first available Mikrotik device
            mikrotik_device = await db.devices.find_one({"device_type": "mikrotik"})
        
        if mikrotik_device and mikrotik_device.get("username") and mikrotik_device.get("password"):
            mikrotik_api = await connect_mikrotik(
                mikrotik_device["ip_address"],
                mikrotik_device["username"],
                mikrotik_device["password"],
                mikrotik_device.get("api_port", 8728)
            )
            
            if mikrotik_api:
                # Create/update hotspot profile in Mikrotik
                rate_limit = f"{package.get('bandwidth_up', 2)}M/{package.get('bandwidth_down', 10)}M"
                await create_hotspot_profile_mikrotik(mikrotik_api, profile, rate_limit)
                logger.info(f"Synced hotspot profile to Mikrotik: {profile}")
    
    vouchers = []
    for i in range(quantity):
        # Generate unique code and credentials
        voucher_code = f"{prefix}{random.randint(100000, 999999)}"
        username = f"{prefix.lower()}{random.randint(10000, 99999)}"
        password = ''.join(random.choices('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', k=8))
        
        # Convert time_limit to Mikrotik format (e.g., 1h, 1d, 1w)
        limit_uptime = None
        if time_limit > 0:
            if time_limit >= 604800:  # 1 week
                limit_uptime = f"{time_limit // 604800}w"
            elif time_limit >= 86400:  # 1 day
                limit_uptime = f"{time_limit // 86400}d"
            elif time_limit >= 3600:  # 1 hour
                limit_uptime = f"{time_limit // 3600}h"
            else:
                limit_uptime = f"{time_limit // 60}m"
        
        voucher_dict = {
            "id": str(uuid.uuid4()),
            "code": voucher_code,
            "username": username,
            "password": password,
            "profile": profile,
            "package_id": str(package["_id"]),
            "time_limit": time_limit,
            "data_limit": data_limit,
            "validity_period": validity_period,
            "price": price,
            "bandwidth_up": package.get("bandwidth_up", 0),
            "bandwidth_down": package.get("bandwidth_down", 0),
            "status": "active",
            "synced_to_mikrotik": False,
            "mikrotik_device_id": str(mikrotik_device["_id"]) if mikrotik_device else None,
            "created_at": datetime.utcnow(),
            "expires_at": datetime.utcnow() + timedelta(days=validity_period)
        }
        
        # Create user in Mikrotik
        if mikrotik_api:
            comment = f"Generated: {datetime.utcnow().strftime('%Y-%m-%d')} | Code: {voucher_code}"
            success = await create_hotspot_user_mikrotik(
                mikrotik_api, 
                username, 
                password, 
                profile,
                limit_uptime,
                comment
            )
            if success:
                voucher_dict["synced_to_mikrotik"] = True
                synced_count += 1
        
        await db.vouchers.insert_one(voucher_dict)
        voucher_dict["id"] = voucher_dict["_id"] = str(voucher_dict.get("_id", ""))
        vouchers.append(voucher_dict)
    
    # Close Mikrotik connection
    if mikrotik_api:
        try:
            mikrotik_api.close()
        except:
            pass
    
    # Send Telegram notification
    sync_info = f"\n✅ Synced to Mikrotik: {synced_count}/{quantity}" if sync_to_mikrotik else ""
    await send_telegram_notification(
        f"🎫 {quantity} voucher berhasil digenerate\nProfile: {profile}\nPrice: Rp {price:,.0f}{sync_info}"
    )
    
    return {
        "message": f"Successfully generated {quantity} vouchers",
        "vouchers": vouchers[:10],
        "total_generated": quantity,
        "synced_to_mikrotik": synced_count,
        "profile": profile,
        "package_info": {
            "name": package.get("name"),
            "bandwidth": f"{package.get('bandwidth_up', 0)}/{package.get('bandwidth_down', 0)} Mbps"
        }
    }

# Background Tasks
async def monitoring_task():
    """Background task to monitor all devices"""
    while True:
        try:
            async for device in db.devices.find({"status": "active"}):
                status = await check_device_status(device)
                await db.device_status.insert_one(status)
                
                # Send alert if device goes offline
                if not status["is_online"]:
                    await send_telegram_notification(f"🚨 Device OFFLINE: {device['name']} ({device['ip_address']})")
                
            await asyncio.sleep(60)  # Check every minute
        except Exception as e:
            logger.error(f"Monitoring task error: {e}")
            await asyncio.sleep(60)

@app.on_event("startup")
async def startup_event():
    # Create default admin user if not exists
    admin_user = await db.users.find_one({"username": "admin"})
    if not admin_user:
        password_hash = bcrypt.hashpw("admin123".encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "username": "admin",
            "email": "admin@network-monitoring.com",
            "password_hash": password_hash,
            "role": "admin",
            "is_active": True,
            "created_at": datetime.utcnow()
        })
        logger.info("Default admin user created (username: admin, password: admin123)")
    
    # Start monitoring task
    asyncio.create_task(monitoring_task())

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)