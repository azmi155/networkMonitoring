#!/usr/bin/env python3
"""
Backend API Testing for Network Monitoring System
Tests all backend APIs according to the review request phases
"""

import requests
import json
import os
from datetime import datetime

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://netmon-pro.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"

class NetworkMonitoringTester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        self.user_token = None
        self.created_user_id = None
        self.created_device_id = None
        self.test_results = []
        
    def log_result(self, test_name, success, message, details=None):
        """Log test result"""
        result = {
            'test': test_name,
            'success': success,
            'message': message,
            'timestamp': datetime.now().isoformat(),
            'details': details or {}
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def test_health_check(self):
        """Test GET /api/health"""
        try:
            response = self.session.get(f"{API_BASE}/health", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                expected_keys = ['status', 'timestamp', 'database', 'version']
                missing_keys = [key for key in expected_keys if key not in data]
                
                if missing_keys:
                    self.log_result("Health Check", False, f"Missing keys: {missing_keys}", data)
                else:
                    self.log_result("Health Check", True, "Backend is healthy", data)
            else:
                self.log_result("Health Check", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("Health Check", False, f"Connection error: {str(e)}")
    
    def test_user_registration(self):
        """Test POST /api/auth/register"""
        try:
            data = {
                'username': 'backendtest',
                'email': 'backendtest@test.com',
                'password': 'test123456',
                'full_name': 'Backend Test User'
            }
            
            response = self.session.post(f"{API_BASE}/auth/register", data=data, timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                if result.get('username') == 'backendtest':
                    self.log_result("User Registration", True, "User registered successfully", result)
                else:
                    self.log_result("User Registration", False, "Unexpected response format", result)
            elif response.status_code == 400 and "already exists" in response.text:
                self.log_result("User Registration", True, "User already exists (expected)", response.json())
            else:
                self.log_result("User Registration", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("User Registration", False, f"Request error: {str(e)}")
    
    def test_user_login(self):
        """Test POST /api/auth/login"""
        try:
            data = {
                'username': 'backendtest',
                'password': 'test123456'
            }
            
            response = self.session.post(f"{API_BASE}/auth/login", data=data, timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                if 'access_token' in result and 'user' in result:
                    self.user_token = result['access_token']
                    self.log_result("User Login", True, "Login successful", {
                        'user': result['user'],
                        'token_type': result.get('token_type')
                    })
                else:
                    self.log_result("User Login", False, "Missing token or user info", result)
            else:
                self.log_result("User Login", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("User Login", False, f"Request error: {str(e)}")
    
    def test_admin_login(self):
        """Test admin login"""
        try:
            data = {
                'username': 'admin',
                'password': 'admin123'
            }
            
            response = self.session.post(f"{API_BASE}/auth/login", data=data, timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                if 'access_token' in result:
                    self.admin_token = result['access_token']
                    self.log_result("Admin Login", True, "Admin login successful", {
                        'user': result.get('user'),
                        'role': result.get('user', {}).get('role')
                    })
                else:
                    self.log_result("Admin Login", False, "Missing access token", result)
            else:
                self.log_result("Admin Login", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("Admin Login", False, f"Request error: {str(e)}")
    
    def test_get_devices(self):
        """Test GET /api/devices"""
        if not self.user_token:
            self.log_result("Get Devices", False, "No user token available")
            return
            
        try:
            headers = {'Authorization': f'Bearer {self.user_token}'}
            response = self.session.get(f"{API_BASE}/devices", headers=headers, timeout=10)
            
            if response.status_code == 200:
                devices = response.json()
                if isinstance(devices, list):
                    self.log_result("Get Devices", True, f"Retrieved {len(devices)} devices", {
                        'count': len(devices),
                        'sample': devices[:2] if devices else []
                    })
                else:
                    self.log_result("Get Devices", False, "Response is not a list", devices)
            else:
                self.log_result("Get Devices", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("Get Devices", False, f"Request error: {str(e)}")
    
    def test_create_device(self):
        """Create a test device for deletion testing"""
        if not self.user_token:
            self.log_result("Create Test Device", False, "No user token available")
            return
            
        try:
            headers = {'Authorization': f'Bearer {self.user_token}', 'Content-Type': 'application/json'}
            device_data = {
                "name": "Test Device for Deletion",
                "device_type": "mikrotik",
                "ip_address": "192.168.1.100",
                "username": "testuser",
                "password": "testpass",
                "location": "Test Location",
                "description": "Device created for testing deletion"
            }
            
            response = self.session.post(f"{API_BASE}/devices", 
                                       headers=headers, 
                                       json=device_data, 
                                       timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                if 'id' in result:
                    self.created_device_id = result['id']
                    self.log_result("Create Test Device", True, "Device created successfully", {
                        'device_id': result['id'],
                        'name': result.get('name')
                    })
                else:
                    self.log_result("Create Test Device", False, "No device ID in response", result)
            else:
                self.log_result("Create Test Device", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("Create Test Device", False, f"Request error: {str(e)}")
    
    def test_delete_device(self):
        """Test DELETE /api/devices/{device_id}"""
        if not self.user_token:
            self.log_result("Delete Device", False, "No user token available")
            return
            
        if not self.created_device_id:
            self.log_result("Delete Device", False, "No device ID available for deletion")
            return
            
        try:
            headers = {'Authorization': f'Bearer {self.user_token}'}
            response = self.session.delete(f"{API_BASE}/devices/{self.created_device_id}", 
                                         headers=headers, 
                                         timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                self.log_result("Delete Device", True, "Device deleted successfully", result)
            else:
                self.log_result("Delete Device", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("Delete Device", False, f"Request error: {str(e)}")
    
    def test_device_status(self):
        """Test GET /api/devices/{device_id}/status"""
        if not self.user_token:
            self.log_result("Device Status", False, "No user token available")
            return
            
        # First get available devices
        try:
            headers = {'Authorization': f'Bearer {self.user_token}'}
            devices_response = self.session.get(f"{API_BASE}/devices", headers=headers, timeout=10)
            
            if devices_response.status_code == 200:
                devices = devices_response.json()
                if devices and len(devices) > 0:
                    device_id = devices[0]['id']
                    
                    # Test device status
                    status_response = self.session.get(f"{API_BASE}/devices/{device_id}/status", 
                                                     headers=headers, 
                                                     timeout=15)
                    
                    if status_response.status_code == 200:
                        status = status_response.json()
                        expected_keys = ['device_id', 'timestamp', 'is_online']
                        missing_keys = [key for key in expected_keys if key not in status]
                        
                        if missing_keys:
                            self.log_result("Device Status", False, f"Missing keys: {missing_keys}", status)
                        else:
                            self.log_result("Device Status", True, "Device status retrieved", {
                                'device_id': status.get('device_id'),
                                'is_online': status.get('is_online'),
                                'has_interfaces': 'interfaces' in status
                            })
                    else:
                        self.log_result("Device Status", False, f"HTTP {status_response.status_code}", status_response.text)
                else:
                    self.log_result("Device Status", False, "No devices available for status check")
            else:
                self.log_result("Device Status", False, f"Failed to get devices: HTTP {devices_response.status_code}")
                
        except Exception as e:
            self.log_result("Device Status", False, f"Request error: {str(e)}")
    
    def test_get_users_admin(self):
        """Test GET /api/users (admin only)"""
        if not self.admin_token:
            self.log_result("Get Users (Admin)", False, "No admin token available")
            return
            
        try:
            headers = {'Authorization': f'Bearer {self.admin_token}'}
            response = self.session.get(f"{API_BASE}/users", headers=headers, timeout=10)
            
            if response.status_code == 200:
                users = response.json()
                if isinstance(users, list):
                    # Find the created user
                    created_user = next((u for u in users if u.get('username') == 'backendtest'), None)
                    if created_user:
                        self.created_user_id = created_user.get('id')
                    
                    self.log_result("Get Users (Admin)", True, f"Retrieved {len(users)} users", {
                        'count': len(users),
                        'found_test_user': created_user is not None,
                        'sample_usernames': [u.get('username') for u in users[:3]]
                    })
                else:
                    self.log_result("Get Users (Admin)", False, "Response is not a list", users)
            else:
                self.log_result("Get Users (Admin)", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("Get Users (Admin)", False, f"Request error: {str(e)}")
    
    def test_update_user_admin(self):
        """Test PUT /api/users/{user_id} (admin only)"""
        if not self.admin_token:
            self.log_result("Update User (Admin)", False, "No admin token available")
            return
            
        if not self.created_user_id:
            self.log_result("Update User (Admin)", False, "No user ID available for update")
            return
            
        try:
            headers = {'Authorization': f'Bearer {self.admin_token}'}
            data = {
                'full_name': 'Updated Backend Test User',
                'role': 'viewer'
            }
            
            response = self.session.put(f"{API_BASE}/users/{self.created_user_id}", 
                                      headers=headers, 
                                      data=data, 
                                      timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                self.log_result("Update User (Admin)", True, "User updated successfully", result)
            else:
                self.log_result("Update User (Admin)", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("Update User (Admin)", False, f"Request error: {str(e)}")
    
    def test_reset_password_admin(self):
        """Test POST /api/users/{user_id}/reset-password (admin only)"""
        if not self.admin_token:
            self.log_result("Reset Password (Admin)", False, "No admin token available")
            return
            
        if not self.created_user_id:
            self.log_result("Reset Password (Admin)", False, "No user ID available for password reset")
            return
            
        try:
            headers = {'Authorization': f'Bearer {self.admin_token}'}
            data = {
                'new_password': 'newpassword123'
            }
            
            response = self.session.post(f"{API_BASE}/users/{self.created_user_id}/reset-password", 
                                       headers=headers, 
                                       data=data, 
                                       timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                self.log_result("Reset Password (Admin)", True, "Password reset successfully", result)
            else:
                self.log_result("Reset Password (Admin)", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("Reset Password (Admin)", False, f"Request error: {str(e)}")
    
    def test_delete_user_admin(self):
        """Test DELETE /api/users/{user_id} (admin only)"""
        if not self.admin_token:
            self.log_result("Delete User (Admin)", False, "No admin token available")
            return
            
        if not self.created_user_id:
            self.log_result("Delete User (Admin)", False, "No user ID available for deletion")
            return
            
        try:
            headers = {'Authorization': f'Bearer {self.admin_token}'}
            response = self.session.delete(f"{API_BASE}/users/{self.created_user_id}", 
                                         headers=headers, 
                                         timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                self.log_result("Delete User (Admin)", True, "User deleted successfully", result)
            else:
                self.log_result("Delete User (Admin)", False, f"HTTP {response.status_code}", response.text)
                
        except Exception as e:
            self.log_result("Delete User (Admin)", False, f"Request error: {str(e)}")
    
    def test_unauthorized_access(self):
        """Test that admin endpoints require proper authorization"""
        try:
            # Test without token
            response = self.session.get(f"{API_BASE}/users", timeout=10)
            
            if response.status_code == 401:
                self.log_result("Unauthorized Access Test", True, "Properly rejected unauthorized request")
            else:
                self.log_result("Unauthorized Access Test", False, f"Expected 401, got {response.status_code}")
                
        except Exception as e:
            self.log_result("Unauthorized Access Test", False, f"Request error: {str(e)}")
    
    def run_all_tests(self):
        """Run all tests in the specified phases"""
        print(f"\n🚀 Starting Network Monitoring System Backend Tests")
        print(f"Backend URL: {API_BASE}")
        print("=" * 60)
        
        # Phase 1: Basic connectivity and health
        print("\n📋 Phase 1: Basic Connectivity")
        self.test_health_check()
        
        # Phase 2: Authentication & Registration
        print("\n🔐 Phase 2: Authentication & Registration")
        self.test_user_registration()
        self.test_user_login()
        self.test_admin_login()
        
        # Phase 3: Device Management (requires authentication)
        print("\n🖥️  Phase 3: Device Management")
        self.test_get_devices()
        self.test_create_device()
        self.test_delete_device()
        self.test_device_status()
        
        # Phase 4: User Management (admin only)
        print("\n👥 Phase 4: User Management (Admin Only)")
        self.test_unauthorized_access()
        self.test_get_users_admin()
        self.test_update_user_admin()
        self.test_reset_password_admin()
        self.test_delete_user_admin()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result['success'])
        failed = len(self.test_results) - passed
        
        print(f"Total Tests: {len(self.test_results)}")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"Success Rate: {(passed/len(self.test_results)*100):.1f}%")
        
        if failed > 0:
            print(f"\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"   • {result['test']}: {result['message']}")
        
        return self.test_results

if __name__ == "__main__":
    tester = NetworkMonitoringTester()
    results = tester.run_all_tests()