import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Monitor, Shield, Wifi } from 'lucide-react';

function Login({ onLogin }) {
  const [credentials, setCredentials] = useState({
    username: 'admin',
    password: 'admin123'
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log('Attempting login with:', credentials.username);
      console.log('API URL:', process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001');
      
      const params = new URLSearchParams();
      params.append('username', credentials.username);
      params.append('password', credentials.password);

      console.log('Sending request to /api/auth/login');
      const response = await axios.post('/api/auth/login', params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });
      
      console.log('Login response:', response.data);
      onLogin(response.data.access_token, response.data.user);
      
    } catch (error) {
      console.error('Login error:', error);
      console.error('Error response:', error.response);
      
      if (error.response) {
        toast.error(`Login gagal: ${error.response.data.detail || 'Server error'}`);
      } else if (error.request) {
        toast.error('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
      } else {
        toast.error('Login gagal! Periksa username dan password Anda.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900">
      <div className="max-w-md w-full space-y-8 p-8">
        {/* Logo and Header */}
        <div className="text-center">
          <div className="flex justify-center items-center space-x-2 mb-6">
            <div className="bg-white p-3 rounded-full">
              <Monitor className="h-8 w-8 text-blue-600" />
            </div>
            <div className="bg-white p-3 rounded-full">
              <Wifi className="h-8 w-8 text-green-600" />
            </div>
            <div className="bg-white p-3 rounded-full">
              <Shield className="h-8 w-8 text-purple-600" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">
            Network Monitoring System
          </h2>
          <p className="text-blue-200 text-lg">
            Sistem Monitoring Jaringan Mikrotik & OLT
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-xl shadow-2xl p-8">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={credentials.username}
                onChange={handleInputChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Masukkan username"
                data-testid="username-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={credentials.password}
                onChange={handleInputChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Masukkan password"
                data-testid="password-input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition duration-200"
              data-testid="login-button"
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Memproses...
                </div>
              ) : (
                'Masuk'
              )}
            </button>
          </form>

          {/* Default Credentials Info */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800 font-medium">Kredensial Default:</p>
            <p className="text-sm text-blue-600">Username: admin</p>
            <p className="text-sm text-blue-600">Password: admin123</p>
            <button
              type="button"
              onClick={() => setCredentials({ username: 'admin', password: 'admin123' })}
              className="mt-2 w-full bg-blue-100 text-blue-700 px-3 py-2 rounded-lg hover:bg-blue-200 transition-colors text-sm"
            >
              Auto Fill Credentials
            </button>
          </div>
        </div>

        {/* Features */}
        <div className="text-center text-white space-y-2">
          <p className="text-lg font-semibold">Fitur Sistem:</p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="bg-white/10 backdrop-blur rounded-lg p-3">
              <p>📊 Monitoring Real-time</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-lg p-3">
              <p>🌐 Topologi Jaringan</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-lg p-3">
              <p>💰 Sistem Billing</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-lg p-3">
              <p>🔧 Maintenance Tracking</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;