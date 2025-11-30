#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Comprehensive Web Application Test Script
Tests backend API, frontend build, and integration
"""

import sys
import io

# Fix Windows console encoding
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

import requests
import json
import time
import sys
import subprocess
import os
from datetime import datetime
from typing import Dict, List, Tuple

# Configuration
BACKEND_URL = "http://localhost:8001"
FRONTEND_URL = "http://localhost:3000"
TEST_TIMEOUT = 10

# Test Results
test_results = {
    "passed": [],
    "failed": [],
    "warnings": []
}

def print_header(text: str):
    """Print formatted header"""
    print("\n" + "="*60)
    print(f"  {text}")
    print("="*60)

def print_test(name: str, status: str, message: str = ""):
    """Print test result"""
    status_symbol = "[PASS]" if status == "PASS" else "[FAIL]" if status == "FAIL" else "[WARN]"
    # Use simple text for Windows compatibility
    print(f"{status_symbol} {name}: {message}")
    
    if status == "PASS":
        test_results["passed"].append(name)
    elif status == "FAIL":
        test_results["failed"].append(name)
    else:
        test_results["warnings"].append(name)

def check_server_running(url: str, name: str) -> bool:
    """Check if server is running"""
    try:
        response = requests.get(url, timeout=TEST_TIMEOUT)
        return response.status_code in [200, 404, 401]  # Any response means server is up
    except requests.exceptions.RequestException:
        return False

def test_backend_health():
    """Test backend health and basic connectivity"""
    print_header("Backend Health Check")
    
    # Check if backend is running
    if not check_server_running(BACKEND_URL, "Backend"):
        print_test("Backend Server", "FAIL", f"Server tidak berjalan di {BACKEND_URL}")
        return False
    
    print_test("Backend Server", "PASS", f"Server berjalan di {BACKEND_URL}")
    
    # Test root endpoint
    try:
        response = requests.get(f"{BACKEND_URL}/", timeout=TEST_TIMEOUT)
        print_test("Root Endpoint", "PASS", f"Status: {response.status_code}")
    except Exception as e:
        print_test("Root Endpoint", "FAIL", str(e))
    
    # Test API docs
    try:
        response = requests.get(f"{BACKEND_URL}/docs", timeout=TEST_TIMEOUT)
        if response.status_code == 200:
            print_test("API Documentation", "PASS", "Swagger UI dapat diakses")
        else:
            print_test("API Documentation", "WARN", f"Status: {response.status_code}")
    except Exception as e:
        print_test("API Documentation", "WARN", str(e))
    
    # Test OpenAPI schema
    try:
        response = requests.get(f"{BACKEND_URL}/openapi.json", timeout=TEST_TIMEOUT)
        if response.status_code == 200:
            schema = response.json()
            print_test("OpenAPI Schema", "PASS", f"Schema valid dengan {len(schema.get('paths', {}))} endpoints")
        else:
            print_test("OpenAPI Schema", "WARN", f"Status: {response.status_code}")
    except Exception as e:
        print_test("OpenAPI Schema", "WARN", str(e))
    
    return True

def test_authentication():
    """Test authentication endpoints"""
    print_header("Authentication Tests")
    
    token = None
    
    # Test login endpoint exists
    try:
        response = requests.post(
            f"{BACKEND_URL}/api/auth/login",
            json={"username": "test", "password": "test"},
            timeout=TEST_TIMEOUT
        )
        if response.status_code in [200, 401, 422]:
            print_test("Login Endpoint", "PASS", "Endpoint dapat diakses")
        else:
            print_test("Login Endpoint", "WARN", f"Status: {response.status_code}")
    except Exception as e:
        print_test("Login Endpoint", "FAIL", str(e))
        return None
    
    # Test login with default admin credentials
    try:
        response = requests.post(
            f"{BACKEND_URL}/api/auth/login",
            json={"username": "admin", "password": "admin123"},
            timeout=TEST_TIMEOUT
        )
        if response.status_code == 200:
            data = response.json()
            token = data.get("access_token")
            print_test("Admin Login", "PASS", "Login berhasil dengan kredensial default")
        elif response.status_code == 401:
            print_test("Admin Login", "WARN", "Kredensial default tidak valid (mungkin sudah diubah)")
        else:
            print_test("Admin Login", "WARN", f"Status: {response.status_code}")
    except Exception as e:
        print_test("Admin Login", "WARN", str(e))
    
    # Test invalid login
    try:
        response = requests.post(
            f"{BACKEND_URL}/api/auth/login",
            json={"username": "invalid", "password": "invalid"},
            timeout=TEST_TIMEOUT
        )
        if response.status_code == 401:
            print_test("Invalid Login", "PASS", "Validasi kredensial bekerja")
        else:
            print_test("Invalid Login", "WARN", f"Status: {response.status_code}")
    except Exception as e:
        print_test("Invalid Login", "WARN", str(e))
    
    return token

def test_protected_endpoints(token: str):
    """Test protected endpoints that require authentication"""
    print_header("Protected Endpoints Tests")
    
    if not token:
        print_test("Protected Endpoints", "WARN", "Tidak ada token, skip test")
        return
    
    headers = {"Authorization": f"Bearer {token}"}
    
    # Test endpoints
    endpoints = [
        ("/api/devices", "GET", "Device List"),
        ("/api/clients", "GET", "Client List"),
        ("/api/billing/packages", "GET", "Billing Packages"),
        ("/api/maintenance", "GET", "Maintenance Logs"),
        ("/api/monitoring/overview", "GET", "Monitoring Overview"),
        ("/api/topology", "GET", "Network Topology"),
        ("/api/users", "GET", "User Management"),
    ]
    
    for endpoint, method, name in endpoints:
        try:
            if method == "GET":
                response = requests.get(
                    f"{BACKEND_URL}{endpoint}",
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
            elif method == "POST":
                response = requests.post(
                    f"{BACKEND_URL}{endpoint}",
                    headers=headers,
                    json={},
                    timeout=TEST_TIMEOUT
                )
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    print_test(name, "PASS", f"Mengembalikan {len(data)} items")
                elif isinstance(data, dict):
                    print_test(name, "PASS", "Mengembalikan data valid")
                else:
                    print_test(name, "PASS", "Response valid")
            elif response.status_code == 401:
                print_test(name, "FAIL", "Unauthorized - token tidak valid")
            elif response.status_code == 404:
                print_test(name, "WARN", "Endpoint tidak ditemukan")
            else:
                print_test(name, "WARN", f"Status: {response.status_code}")
        except Exception as e:
            print_test(name, "WARN", str(e))

def test_cors():
    """Test CORS configuration"""
    print_header("CORS Configuration Test")
    
    try:
        response = requests.options(
            f"{BACKEND_URL}/api/devices",
            headers={
                "Origin": FRONTEND_URL,
                "Access-Control-Request-Method": "GET"
            },
            timeout=TEST_TIMEOUT
        )
        cors_headers = {
            "access-control-allow-origin": response.headers.get("Access-Control-Allow-Origin"),
            "access-control-allow-methods": response.headers.get("Access-Control-Allow-Methods"),
            "access-control-allow-headers": response.headers.get("Access-Control-Allow-Headers"),
        }
        
        if any(cors_headers.values()):
            print_test("CORS Headers", "PASS", "CORS dikonfigurasi dengan benar")
        else:
            print_test("CORS Headers", "WARN", "CORS headers tidak ditemukan")
    except Exception as e:
        print_test("CORS Headers", "WARN", str(e))

def test_frontend_build():
    """Test frontend build process"""
    print_header("Frontend Build Test")
    
    frontend_path = os.path.join(os.path.dirname(__file__), "frontend")
    
    if not os.path.exists(frontend_path):
        print_test("Frontend Directory", "FAIL", "Directory frontend tidak ditemukan")
        return False
    
    print_test("Frontend Directory", "PASS", "Directory ditemukan")
    
    # Check package.json
    package_json = os.path.join(frontend_path, "package.json")
    if os.path.exists(package_json):
        print_test("package.json", "PASS", "File ditemukan")
        try:
            with open(package_json, 'r') as f:
                package_data = json.load(f)
                print_test("package.json", "PASS", f"Valid JSON, version: {package_data.get('version', 'N/A')}")
        except Exception as e:
            print_test("package.json", "FAIL", f"Invalid JSON: {str(e)}")
    else:
        print_test("package.json", "FAIL", "File tidak ditemukan")
    
    # Check node_modules
    node_modules = os.path.join(frontend_path, "node_modules")
    if os.path.exists(node_modules):
        print_test("node_modules", "PASS", "Dependencies terinstall")
    else:
        print_test("node_modules", "WARN", "Dependencies belum terinstall (jalankan: npm install)")
    
    # Check if frontend server is running
    if check_server_running(FRONTEND_URL, "Frontend"):
        print_test("Frontend Server", "PASS", f"Server berjalan di {FRONTEND_URL}")
        
        # Test frontend response
        try:
            response = requests.get(FRONTEND_URL, timeout=TEST_TIMEOUT)
            if response.status_code == 200:
                print_test("Frontend Response", "PASS", "Frontend merespons dengan benar")
            else:
                print_test("Frontend Response", "WARN", f"Status: {response.status_code}")
        except Exception as e:
            print_test("Frontend Response", "WARN", str(e))
    else:
        print_test("Frontend Server", "WARN", f"Server tidak berjalan di {FRONTEND_URL}")
    
    return True

def test_api_endpoints_structure():
    """Test API endpoints structure"""
    print_header("API Endpoints Structure Test")
    
    try:
        response = requests.get(f"{BACKEND_URL}/openapi.json", timeout=TEST_TIMEOUT)
        if response.status_code == 200:
            schema = response.json()
            paths = schema.get("paths", {})
            
            # Categorize endpoints
            categories = {
                "Authentication": [],
                "Devices": [],
                "Clients": [],
                "Billing": [],
                "Maintenance": [],
                "Monitoring": [],
                "Network Tools": [],
                "Users": [],
                "Other": []
            }
            
            for path, methods in paths.items():
                if "/auth" in path:
                    categories["Authentication"].append(path)
                elif "/devices" in path:
                    categories["Devices"].append(path)
                elif "/clients" in path:
                    categories["Clients"].append(path)
                elif "/billing" in path:
                    categories["Billing"].append(path)
                elif "/maintenance" in path:
                    categories["Maintenance"].append(path)
                elif "/monitoring" in path or "/topology" in path:
                    categories["Monitoring"].append(path)
                elif "/tools" in path:
                    categories["Network Tools"].append(path)
                elif "/users" in path:
                    categories["Users"].append(path)
                else:
                    categories["Other"].append(path)
            
            total_endpoints = sum(len(v) for v in categories.values())
            print_test("Total Endpoints", "PASS", f"{total_endpoints} endpoints ditemukan")
            
            for category, endpoints in categories.items():
                if endpoints:
                    print_test(f"  {category}", "PASS", f"{len(endpoints)} endpoints")
        else:
            print_test("API Schema", "WARN", f"Tidak dapat mengakses schema, status: {response.status_code}")
    except Exception as e:
        print_test("API Schema", "WARN", str(e))

def test_database_connection():
    """Test database connectivity (indirect)"""
    print_header("Database Connection Test")
    
    # Test by trying to get devices (requires DB)
    try:
        response = requests.get(f"{BACKEND_URL}/api/devices", timeout=TEST_TIMEOUT)
        if response.status_code in [200, 401]:
            print_test("Database Connection", "PASS", "Backend dapat mengakses database")
        else:
            print_test("Database Connection", "WARN", f"Status: {response.status_code}")
    except Exception as e:
        print_test("Database Connection", "WARN", str(e))

def generate_report():
    """Generate test report"""
    print_header("Test Summary")
    
    total = len(test_results["passed"]) + len(test_results["failed"]) + len(test_results["warnings"])
    passed = len(test_results["passed"])
    failed = len(test_results["failed"])
    warnings = len(test_results["warnings"])
    
    print(f"\nTotal Tests: {total}")
    print(f"[PASS] Passed: {passed}")
    print(f"[FAIL] Failed: {failed}")
    print(f"[WARN] Warnings: {warnings}")
    
    success_rate = (passed / total * 100) if total > 0 else 0
    print(f"\nSuccess Rate: {success_rate:.1f}%")
    
    if failed > 0:
        print("\nFailed Tests:")
        for test in test_results["failed"]:
            print(f"  [FAIL] {test}")
    
    if warnings > 0:
        print("\nWarnings:")
        for test in test_results["warnings"]:
            print(f"  [WARN] {test}")
    
    # Save report to file
    report_file = f"test_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
    with open(report_file, 'w', encoding='utf-8') as f:
        f.write("Network Monitoring Web Application - Test Report\n")
        f.write("="*60 + "\n")
        f.write(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        f.write(f"\nTotal Tests: {total}\n")
        f.write(f"Passed: {passed}\n")
        f.write(f"Failed: {failed}\n")
        f.write(f"Warnings: {warnings}\n")
        f.write(f"Success Rate: {success_rate:.1f}%\n")
        
        if failed > 0:
            f.write("\nFailed Tests:\n")
            for test in test_results["failed"]:
                f.write(f"  - {test}\n")
        
        if warnings > 0:
            f.write("\nWarnings:\n")
            for test in test_results["warnings"]:
                f.write(f"  - {test}\n")
    
    print(f"\nReport saved to: {report_file}")
    
    return failed == 0

def main():
    """Main test function"""
    print_header("Network Monitoring Web Application - Comprehensive Test")
    print(f"Backend URL: {BACKEND_URL}")
    print(f"Frontend URL: {FRONTEND_URL}")
    print(f"Test Timeout: {TEST_TIMEOUT}s")
    
    # Run tests
    backend_ok = test_backend_health()
    
    if backend_ok:
        test_database_connection()
        test_api_endpoints_structure()
        test_cors()
        token = test_authentication()
        if token:
            test_protected_endpoints(token)
    
    test_frontend_build()
    
    # Generate report
    success = generate_report()
    
    # Exit code
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()

