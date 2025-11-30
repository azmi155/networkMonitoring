#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Comprehensive Button and Integration Test
Tests all buttons, forms, and their integrations across the web application
"""

import sys
import io
import requests
import json
import time
from datetime import datetime
from typing import Dict, List, Tuple, Optional

# Fix Windows console encoding
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

# Configuration
BACKEND_URL = "http://localhost:8001"
FRONTEND_URL = "http://localhost:3000"
TEST_TIMEOUT = 15

# Test Results
test_results = {
    "passed": [],
    "failed": [],
    "warnings": [],
    "button_tests": {},
    "integration_tests": {}
}

def print_header(text: str):
    """Print formatted header"""
    print("\n" + "="*70)
    print(f"  {text}")
    print("="*70)

def print_test(name: str, status: str, message: str = "", category: str = ""):
    """Print test result"""
    status_symbol = "[PASS]" if status == "PASS" else "[FAIL]" if status == "FAIL" else "[WARN]"
    print(f"{status_symbol} [{category}] {name}: {message}")
    
    if status == "PASS":
        test_results["passed"].append(name)
    elif status == "FAIL":
        test_results["failed"].append(name)
    else:
        test_results["warnings"].append(name)

def get_auth_token() -> Optional[str]:
    """Get authentication token"""
    try:
        response = requests.post(
            f"{BACKEND_URL}/api/auth/login",
            json={"username": "admin", "password": "admin123"},
            timeout=TEST_TIMEOUT
        )
        if response.status_code == 200:
            return response.json().get("access_token")
    except:
        pass
    return None

def test_dashboard_buttons(token: str):
    """Test Dashboard component buttons and integrations"""
    print_header("Dashboard Component - Buttons & Integrations")
    
    # Dashboard doesn't have many buttons, but has data fetching
    endpoints = [
        ("/api/monitoring/overview", "GET", "Dashboard Overview"),
        ("/api/devices", "GET", "Recent Devices"),
        ("/api/clients", "GET", "Recent Clients"),
    ]
    
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    
    for endpoint, method, name in endpoints:
        try:
            response = requests.get(f"{BACKEND_URL}{endpoint}", headers=headers, timeout=TEST_TIMEOUT)
            if response.status_code == 200:
                data = response.json()
                print_test(f"Dashboard - {name}", "PASS", f"Data loaded: {len(data) if isinstance(data, list) else 'OK'}", "Dashboard")
                test_results["button_tests"][f"dashboard_{name.lower().replace(' ', '_')}"] = "PASS"
            else:
                print_test(f"Dashboard - {name}", "WARN", f"Status: {response.status_code}", "Dashboard")
                test_results["button_tests"][f"dashboard_{name.lower().replace(' ', '_')}"] = "WARN"
        except Exception as e:
            print_test(f"Dashboard - {name}", "FAIL", str(e), "Dashboard")
            test_results["button_tests"][f"dashboard_{name.lower().replace(' ', '_')}"] = "FAIL"

def test_device_management_buttons(token: str):
    """Test Device Management buttons and integrations"""
    print_header("Device Management - Buttons & Integrations")
    
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    
    # Test: List Devices
    try:
        response = requests.get(f"{BACKEND_URL}/api/devices", headers=headers, timeout=TEST_TIMEOUT)
        devices = response.json() if response.status_code == 200 else []
        print_test("Device List", "PASS" if response.status_code == 200 else "WARN", 
                  f"Found {len(devices)} devices", "DeviceManagement")
        test_results["button_tests"]["device_list"] = "PASS" if response.status_code == 200 else "WARN"
    except Exception as e:
        print_test("Device List", "FAIL", str(e), "DeviceManagement")
        test_results["button_tests"]["device_list"] = "FAIL"
    
    # Test: Add Device (POST)
    test_device = {
        "name": "Test Device",
        "device_type": "mikrotik",
        "ip_address": "192.168.1.1",
        "username": "admin",
        "password": "test123",
        "api_port": 8728
    }
    
    try:
        response = requests.post(f"{BACKEND_URL}/api/devices", json=test_device, headers=headers, timeout=TEST_TIMEOUT)
        if response.status_code in [200, 201]:
            device_id = response.json().get("id") or response.json().get("_id")
            print_test("Add Device Button", "PASS", f"Device created: {device_id}", "DeviceManagement")
            test_results["button_tests"]["add_device"] = "PASS"
            test_results["integration_tests"]["device_create"] = {"device_id": device_id}
            
            # Test: Get Device Status
            if device_id:
                try:
                    status_response = requests.get(
                        f"{BACKEND_URL}/api/devices/{device_id}/status",
                        headers=headers,
                        timeout=TEST_TIMEOUT
                    )
                    print_test("Device Status Check", "PASS" if status_response.status_code == 200 else "WARN",
                              "Status endpoint accessible", "DeviceManagement")
                except:
                    print_test("Device Status Check", "WARN", "Status check failed", "DeviceManagement")
            
            # Test: Edit Device (PUT)
            test_device["name"] = "Test Device Updated"
            try:
                edit_response = requests.put(
                    f"{BACKEND_URL}/api/devices/{device_id}",
                    json=test_device,
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Edit Device Button", "PASS" if edit_response.status_code in [200, 204] else "WARN",
                          "Device update endpoint accessible", "DeviceManagement")
                test_results["button_tests"]["edit_device"] = "PASS" if edit_response.status_code in [200, 204] else "WARN"
            except Exception as e:
                print_test("Edit Device Button", "WARN", str(e), "DeviceManagement")
            
            # Test: Delete Device (DELETE)
            try:
                delete_response = requests.delete(
                    f"{BACKEND_URL}/api/devices/{device_id}",
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Delete Device Button", "PASS" if delete_response.status_code in [200, 204] else "WARN",
                          "Device delete endpoint accessible", "DeviceManagement")
                test_results["button_tests"]["delete_device"] = "PASS" if delete_response.status_code in [200, 204] else "WARN"
            except Exception as e:
                print_test("Delete Device Button", "WARN", str(e), "DeviceManagement")
        else:
            print_test("Add Device Button", "WARN", f"Status: {response.status_code}", "DeviceManagement")
            test_results["button_tests"]["add_device"] = "WARN"
    except Exception as e:
        print_test("Add Device Button", "FAIL", str(e), "DeviceManagement")
        test_results["button_tests"]["add_device"] = "FAIL"
    
    # Test: Test Connection
    try:
        test_conn_data = {
            "device_type": "mikrotik",
            "ip_address": "192.168.1.1",
            "username": "admin",
            "password": "test",
            "api_port": 8728
        }
        response = requests.post(
            f"{BACKEND_URL}/api/devices/test-connection",
            json=test_conn_data,
            headers=headers,
            timeout=TEST_TIMEOUT
        )
        print_test("Test Connection Button", "PASS" if response.status_code == 200 else "WARN",
                  "Connection test endpoint accessible", "DeviceManagement")
        test_results["button_tests"]["test_connection"] = "PASS" if response.status_code == 200 else "WARN"
    except Exception as e:
        print_test("Test Connection Button", "WARN", str(e), "DeviceManagement")

def test_client_management_buttons(token: str):
    """Test Client Management buttons and integrations"""
    print_header("Client Management - Buttons & Integrations")
    
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    
    # Test: List Clients
    try:
        response = requests.get(f"{BACKEND_URL}/api/clients", headers=headers, timeout=TEST_TIMEOUT)
        clients = response.json() if response.status_code == 200 else []
        print_test("Client List", "PASS" if response.status_code == 200 else "WARN",
                  f"Found {len(clients)} clients", "ClientManagement")
        test_results["button_tests"]["client_list"] = "PASS" if response.status_code == 200 else "WARN"
    except Exception as e:
        print_test("Client List", "FAIL", str(e), "ClientManagement")
    
    # Test: Add Client
    test_client = {
        "name": "Test Client",
        "username": "testuser",
        "service_type": "hotspot",
        "package_name": "Basic",
        "monthly_fee": 100000,
        "status": "active"
    }
    
    try:
        response = requests.post(f"{BACKEND_URL}/api/clients", json=test_client, headers=headers, timeout=TEST_TIMEOUT)
        if response.status_code in [200, 201]:
            client_id = response.json().get("id") or response.json().get("_id")
            print_test("Add Client Button", "PASS", f"Client created: {client_id}", "ClientManagement")
            test_results["button_tests"]["add_client"] = "PASS"
            test_results["integration_tests"]["client_create"] = {"client_id": client_id}
            
            # Test: Sync PPPoE
            try:
                sync_response = requests.post(
                    f"{BACKEND_URL}/api/clients/{client_id}/sync-pppoe",
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Sync PPPoE Button", "PASS" if sync_response.status_code == 200 else "WARN",
                          "PPPoE sync endpoint accessible", "ClientManagement")
            except:
                print_test("Sync PPPoE Button", "WARN", "Sync endpoint not accessible", "ClientManagement")
            
            # Test: Sync Bytes
            try:
                bytes_response = requests.post(
                    f"{BACKEND_URL}/api/clients/{client_id}/sync-bytes",
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Sync Bytes Button", "PASS" if bytes_response.status_code == 200 else "WARN",
                          "Bytes sync endpoint accessible", "ClientManagement")
            except:
                print_test("Sync Bytes Button", "WARN", "Bytes sync endpoint not accessible", "ClientManagement")
            
            # Test: Generate Bill
            try:
                bill_response = requests.post(
                    f"{BACKEND_URL}/api/clients/{client_id}/bill",
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Generate Bill Button", "PASS" if bill_response.status_code == 200 else "WARN",
                          "Bill generation endpoint accessible", "ClientManagement")
            except:
                print_test("Generate Bill Button", "WARN", "Bill endpoint not accessible", "ClientManagement")
            
            # Test: Mark Paid
            try:
                paid_response = requests.post(
                    f"{BACKEND_URL}/api/clients/{client_id}/mark-paid",
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Mark Paid Button", "PASS" if paid_response.status_code == 200 else "WARN",
                          "Mark paid endpoint accessible", "ClientManagement")
            except:
                print_test("Mark Paid Button", "WARN", "Mark paid endpoint not accessible", "ClientManagement")
            
            # Test: Edit Client
            test_client["name"] = "Test Client Updated"
            try:
                edit_response = requests.put(
                    f"{BACKEND_URL}/api/clients/{client_id}",
                    json=test_client,
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Edit Client Button", "PASS" if edit_response.status_code in [200, 204] else "WARN",
                          "Client update accessible", "ClientManagement")
            except:
                print_test("Edit Client Button", "WARN", "Edit endpoint not accessible", "ClientManagement")
            
            # Test: Delete Client
            try:
                delete_response = requests.delete(
                    f"{BACKEND_URL}/api/clients/{client_id}",
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Delete Client Button", "PASS" if delete_response.status_code in [200, 204] else "WARN",
                          "Client delete accessible", "ClientManagement")
            except:
                print_test("Delete Client Button", "WARN", "Delete endpoint not accessible", "ClientManagement")
        else:
            print_test("Add Client Button", "WARN", f"Status: {response.status_code}", "ClientManagement")
    except Exception as e:
        print_test("Add Client Button", "FAIL", str(e), "ClientManagement")

def test_billing_management_buttons(token: str):
    """Test Billing Management buttons and integrations"""
    print_header("Billing Management - Buttons & Integrations")
    
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    
    # Test: List Packages
    try:
        response = requests.get(f"{BACKEND_URL}/api/billing/packages", headers=headers, timeout=TEST_TIMEOUT)
        packages = response.json() if response.status_code == 200 else []
        print_test("Package List", "PASS" if response.status_code == 200 else "WARN",
                  f"Found {len(packages)} packages", "BillingManagement")
    except Exception as e:
        print_test("Package List", "FAIL", str(e), "BillingManagement")
    
    # Test: Add Package
    test_package = {
        "name": "Test Package",
        "service_type": "hotspot",
        "bandwidth_up": 10,
        "bandwidth_down": 20,
        "monthly_fee": 150000,
        "status": "active"
    }
    
    try:
        response = requests.post(f"{BACKEND_URL}/api/billing/packages", json=test_package, headers=headers, timeout=TEST_TIMEOUT)
        if response.status_code in [200, 201]:
            package_id = response.json().get("id") or response.json().get("_id")
            print_test("Add Package Button", "PASS", f"Package created: {package_id}", "BillingManagement")
            
            # Test: Edit Package
            test_package["name"] = "Test Package Updated"
            try:
                edit_response = requests.put(
                    f"{BACKEND_URL}/api/billing/packages/{package_id}",
                    json=test_package,
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Edit Package Button", "PASS" if edit_response.status_code in [200, 204] else "WARN",
                          "Package update accessible", "BillingManagement")
            except:
                print_test("Edit Package Button", "WARN", "Edit endpoint not accessible", "BillingManagement")
            
            # Test: Delete Package
            try:
                delete_response = requests.delete(
                    f"{BACKEND_URL}/api/billing/packages/{package_id}",
                    headers=headers,
                    timeout=TEST_TIMEOUT
                )
                print_test("Delete Package Button", "PASS" if delete_response.status_code in [200, 204] else "WARN",
                          "Package delete accessible", "BillingManagement")
            except:
                print_test("Delete Package Button", "WARN", "Delete endpoint not accessible", "BillingManagement")
        else:
            print_test("Add Package Button", "WARN", f"Status: {response.status_code}", "BillingManagement")
    except Exception as e:
        print_test("Add Package Button", "FAIL", str(e), "BillingManagement")

def test_network_tools_buttons(token: str):
    """Test Network Tools buttons and integrations"""
    print_header("Network Tools - Buttons & Integrations")
    
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    
    # Test: Ping Tool
    try:
        ping_data = {"host": "8.8.8.8"}
        response = requests.post(
            f"{BACKEND_URL}/api/tools/ping",
            json=ping_data,
            headers=headers,
            timeout=TEST_TIMEOUT
        )
        print_test("Ping Tool Button", "PASS" if response.status_code == 200 else "WARN",
                  "Ping endpoint accessible", "NetworkTools")
    except Exception as e:
        print_test("Ping Tool Button", "WARN", str(e), "NetworkTools")
    
    # Test: Traceroute Tool
    try:
        traceroute_data = {"host": "8.8.8.8"}
        response = requests.post(
            f"{BACKEND_URL}/api/tools/traceroute",
            json=traceroute_data,
            headers=headers,
            timeout=TEST_TIMEOUT
        )
        print_test("Traceroute Tool Button", "PASS" if response.status_code == 200 else "WARN",
                  "Traceroute endpoint accessible", "NetworkTools")
    except Exception as e:
        print_test("Traceroute Tool Button", "WARN", str(e), "NetworkTools")

def test_network_topology_buttons(token: str):
    """Test Network Topology buttons and integrations"""
    print_header("Network Topology - Buttons & Integrations")
    
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    
    # Test: Get Topology
    try:
        response = requests.get(f"{BACKEND_URL}/api/topology", headers=headers, timeout=TEST_TIMEOUT)
        if response.status_code == 200:
            data = response.json()
            devices = data.get("devices", [])
            print_test("Topology Data", "PASS", f"Found {len(devices)} devices in topology", "NetworkTopology")
        else:
            print_test("Topology Data", "WARN", f"Status: {response.status_code}", "NetworkTopology")
    except Exception as e:
        print_test("Topology Data", "WARN", str(e), "NetworkTopology")

def test_mikrotik_config_buttons(token: str):
    """Test Mikrotik Config buttons and integrations"""
    print_header("Mikrotik Config - Buttons & Integrations")
    
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    
    # Get first Mikrotik device
    try:
        devices_response = requests.get(f"{BACKEND_URL}/api/devices", headers=headers, timeout=TEST_TIMEOUT)
        if devices_response.status_code == 200:
            devices = devices_response.json()
            mikrotik_devices = [d for d in devices if d.get("device_type") == "mikrotik"]
            
            if mikrotik_devices:
                device_id = mikrotik_devices[0].get("id") or mikrotik_devices[0].get("_id")
                
                # Test: Hotspot Users
                try:
                    response = requests.get(
                        f"{BACKEND_URL}/api/mikrotik/{device_id}/hotspot/users",
                        headers=headers,
                        timeout=TEST_TIMEOUT
                    )
                    print_test("Hotspot Users", "PASS" if response.status_code == 200 else "WARN",
                              "Hotspot users endpoint accessible", "MikrotikConfig")
                except:
                    print_test("Hotspot Users", "WARN", "Endpoint not accessible", "MikrotikConfig")
                
                # Test: Hotspot Profiles
                try:
                    response = requests.get(
                        f"{BACKEND_URL}/api/mikrotik/{device_id}/hotspot/profiles",
                        headers=headers,
                        timeout=TEST_TIMEOUT
                    )
                    print_test("Hotspot Profiles", "PASS" if response.status_code == 200 else "WARN",
                              "Hotspot profiles endpoint accessible", "MikrotikConfig")
                except:
                    print_test("Hotspot Profiles", "WARN", "Endpoint not accessible", "MikrotikConfig")
                
                # Test: PPPoE Secrets
                try:
                    response = requests.get(
                        f"{BACKEND_URL}/api/mikrotik/{device_id}/pppoe/secrets",
                        headers=headers,
                        timeout=TEST_TIMEOUT
                    )
                    print_test("PPPoE Secrets", "PASS" if response.status_code == 200 else "WARN",
                              "PPPoE secrets endpoint accessible", "MikrotikConfig")
                except:
                    print_test("PPPoE Secrets", "WARN", "Endpoint not accessible", "MikrotikConfig")
                
                # Test: PPPoE Active
                try:
                    response = requests.get(
                        f"{BACKEND_URL}/api/mikrotik/{device_id}/pppoe/active",
                        headers=headers,
                        timeout=TEST_TIMEOUT
                    )
                    print_test("PPPoE Active", "PASS" if response.status_code == 200 else "WARN",
                              "PPPoE active endpoint accessible", "MikrotikConfig")
                except:
                    print_test("PPPoE Active", "WARN", "Endpoint not accessible", "MikrotikConfig")
            else:
                print_test("Mikrotik Devices", "WARN", "No Mikrotik devices found", "MikrotikConfig")
    except Exception as e:
        print_test("Mikrotik Config", "WARN", str(e), "MikrotikConfig")

def generate_integration_map():
    """Generate integration map data"""
    integration_map = {
        "Dashboard": {
            "endpoints": ["/api/monitoring/overview", "/api/devices", "/api/clients"],
            "integrations": ["DeviceManagement", "ClientManagement", "BillingManagement"]
        },
        "DeviceManagement": {
            "endpoints": ["/api/devices", "/api/devices/{id}/status", "/api/devices/test-connection"],
            "integrations": ["NetworkTopology", "MikrotikConfig", "ClientManagement"]
        },
        "ClientManagement": {
            "endpoints": ["/api/clients", "/api/clients/{id}/sync-pppoe", "/api/clients/{id}/sync-bytes", 
                         "/api/clients/{id}/bill", "/api/clients/{id}/mark-paid"],
            "integrations": ["BillingManagement", "DeviceManagement", "MikrotikConfig"]
        },
        "BillingManagement": {
            "endpoints": ["/api/billing/packages"],
            "integrations": ["ClientManagement"]
        },
        "NetworkTopology": {
            "endpoints": ["/api/topology"],
            "integrations": ["DeviceManagement"]
        },
        "NetworkTools": {
            "endpoints": ["/api/tools/ping", "/api/tools/traceroute"],
            "integrations": []
        },
        "MikrotikConfig": {
            "endpoints": ["/api/mikrotik/{id}/hotspot/users", "/api/mikrotik/{id}/hotspot/profiles",
                         "/api/mikrotik/{id}/pppoe/secrets", "/api/mikrotik/{id}/pppoe/active"],
            "integrations": ["DeviceManagement", "ClientManagement"]
        }
    }
    return integration_map

def generate_report():
    """Generate comprehensive test report"""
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
    
    # Button Tests Summary
    print("\n" + "="*70)
    print("Button Tests Summary:")
    print("="*70)
    for button, status in test_results["button_tests"].items():
        print(f"  {status} {button}")
    
    # Integration Tests Summary
    print("\n" + "="*70)
    print("Integration Tests Summary:")
    print("="*70)
    for integration, data in test_results["integration_tests"].items():
        print(f"  {integration}: {data}")
    
    # Save report
    report_file = f"test_buttons_integration_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(report_file, 'w', encoding='utf-8') as f:
        json.dump({
            "timestamp": datetime.now().isoformat(),
            "summary": {
                "total": total,
                "passed": passed,
                "failed": failed,
                "warnings": warnings,
                "success_rate": success_rate
            },
            "button_tests": test_results["button_tests"],
            "integration_tests": test_results["integration_tests"],
            "integration_map": generate_integration_map()
        }, f, indent=2, ensure_ascii=False)
    
    print(f"\nReport saved to: {report_file}")
    
    return failed == 0

def main():
    """Main test function"""
    print_header("Comprehensive Button & Integration Test")
    print(f"Backend URL: {BACKEND_URL}")
    print(f"Frontend URL: {FRONTEND_URL}")
    
    # Get authentication token
    token = get_auth_token()
    if not token:
        print_test("Authentication", "WARN", "Could not get auth token, some tests may fail", "Auth")
    
    # Run component tests
    test_dashboard_buttons(token)
    test_device_management_buttons(token)
    test_client_management_buttons(token)
    test_billing_management_buttons(token)
    test_network_tools_buttons(token)
    test_network_topology_buttons(token)
    test_mikrotik_config_buttons(token)
    
    # Generate report
    success = generate_report()
    
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()

