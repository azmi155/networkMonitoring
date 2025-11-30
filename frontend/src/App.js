import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';

// Components
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import DeviceManagement from './components/DeviceManagement';
import NetworkTopology from './components/NetworkTopology';
import ClientManagement from './components/ClientManagement';
import BillingManagement from './components/BillingManagement';
import InvoiceManagement from './components/InvoiceManagement';
import MaintenanceManagement from './components/MaintenanceManagement';
import NetworkTools from './components/NetworkTools';
import Settings from './components/Settings';
import VoucherManagement from './components/VoucherManagement';
import UserManagement from './components/UserManagement';
import MikrotikConfig from './components/MikrotikConfig';
import Sidebar from './components/Sidebar';
import Header from './components/Header';

// API Configuration
const API_BASE_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Axios configuration
axios.defaults.baseURL = API_BASE_URL;
axios.defaults.timeout = 10000;
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  console.log(`Making request to: ${config.baseURL}${config.url}`);
  return config;
});

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      setIsAuthenticated(true);
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  const handleLogin = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setIsAuthenticated(true);
    setUser(userData);
    toast.success('Login berhasil!');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
    toast.success('Logout berhasil!');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="App">
      <Toaster position="top-right" />
      <Router>
        {!isAuthenticated ? (
          <Routes>
            <Route path="/login" element={<Login onLogin={handleLogin} />} />
            <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
        ) : (
          <div className="flex h-screen bg-gray-100">
            {/* Sidebar */}
            <Sidebar isOpen={sidebarOpen} />
            
            {/* Main Content */}
            <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'}`}>
              {/* Header */}
              <Header 
                user={user} 
                onLogout={handleLogout} 
                onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
              />
              
              {/* Main Content Area */}
              <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-6">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/devices" element={<DeviceManagement />} />
                  <Route path="/topology" element={<NetworkTopology />} />
                  <Route path="/clients" element={<ClientManagement />} />
                  <Route path="/billing" element={<BillingManagement />} />
                  <Route path="/invoices" element={<InvoiceManagement />} />
                  <Route path="/vouchers" element={<VoucherManagement />} />
                  <Route path="/maintenance" element={<MaintenanceManagement />} />
                  <Route path="/tools" element={<NetworkTools />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/users" element={<UserManagement />} />
                  <Route path="/mikrotik-config" element={<MikrotikConfig />} />
                  <Route path="*" element={<Navigate to="/" />} />
                </Routes>
              </main>
            </div>
          </div>
        )}
      </Router>
    </div>
  );
}

export default App;