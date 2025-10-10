import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Monitor, Shield, Wifi, UserPlus, Activity, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

function Login({ onLogin }) {
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [credentials, setCredentials] = useState({
    username: 'admin',
    password: 'admin123'
  });
  const [registerData, setRegisterData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    full_name: ''
  });
  const [loading, setLoading] = useState(false);
  const [testingBackend, setTestingBackend] = useState(false);
  const [backendStatus, setBackendStatus] = useState(null);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const params = new URLSearchParams();
      params.append('username', credentials.username);
      params.append('password', credentials.password);

      const response = await axios.post('/api/auth/login', params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });
      
      onLogin(response.data.access_token, response.data.user);
      toast.success('Login berhasil!');
      
    } catch (error) {      
      if (error.response) {
        const errorCode = error.response.status;
        const errorMsg = error.response.data.detail || 'Server error';
        toast.error(`Login gagal [${errorCode}]: ${errorMsg}`);
      } else if (error.request) {
        toast.error('Tidak dapat terhubung ke server. Periksa koneksi Anda. [Error: Network]');
      } else {
        toast.error('Login gagal! Periksa username dan password Anda.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    
    // Validate passwords match
    if (registerData.password !== registerData.confirmPassword) {
      toast.error('Password tidak cocok!');
      return;
    }

    // Validate password length
    if (registerData.password.length < 6) {
      toast.error('Password minimal 6 karakter!');
      return;
    }

    setLoading(true);

    try {
      const params = new URLSearchParams();
      params.append('username', registerData.username);
      params.append('email', registerData.email);
      params.append('password', registerData.password);
      if (registerData.full_name) {
        params.append('full_name', registerData.full_name);
      }

      const response = await axios.post('/api/auth/register', params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });
      
      toast.success('Registrasi berhasil! Silakan login.');
      
      // Switch to login mode and pre-fill username
      setMode('login');
      setCredentials({
        username: registerData.username,
        password: ''
      });
      
      // Reset register form
      setRegisterData({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        full_name: ''
      });
      
    } catch (error) {      
      if (error.response) {
        const errorCode = error.response.status;
        const errorMsg = error.response.data.detail || 'Server error';
        toast.error(`Registrasi gagal [${errorCode}]: ${errorMsg}`);
      } else if (error.request) {
        toast.error('Tidak dapat terhubung ke server. [Error: Network]');
      } else {
        toast.error('Registrasi gagal!');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTestBackend = async () => {
    setTestingBackend(true);
    setBackendStatus(null);

    try {
      const startTime = Date.now();
      const response = await axios.get('/api/health', {
        timeout: 5000
      });
      const responseTime = Date.now() - startTime;
      
      setBackendStatus({
        success: true,
        status: response.data.status,
        database: response.data.database,
        version: response.data.version,
        responseTime: responseTime,
        statusCode: response.status
      });
      
      toast.success(`Backend terhubung! Response time: ${responseTime}ms`);
      
    } catch (error) {
      let errorDetails = {
        success: false,
        message: 'Connection failed',
        statusCode: null
      };

      if (error.response) {
        // Server responded with error status
        errorDetails.statusCode = error.response.status;
        errorDetails.message = `Server error: ${error.response.status}`;
        errorDetails.detail = error.response.data?.detail || error.response.statusText;
      } else if (error.request) {
        // Request was made but no response
        errorDetails.statusCode = 'NETWORK_ERROR';
        errorDetails.message = 'Tidak dapat terhubung ke server';
        errorDetails.detail = error.code || 'Network timeout or server offline';
      } else {
        // Something else happened
        errorDetails.message = error.message;
      }

      setBackendStatus(errorDetails);
      toast.error(`Backend test gagal: ${errorDetails.message}`);
    } finally {
      setTestingBackend(false);
    }
  };

  const handleLoginInputChange = (e) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value
    });
  };

  const handleRegisterInputChange = (e) => {
    setRegisterData({
      ...registerData,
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

        {/* Mode Toggle */}
        <div className="flex bg-white/10 backdrop-blur rounded-lg p-1">
          <button
            onClick={() => setMode('login')}
            className={`flex-1 py-2 px-4 rounded-md transition-all ${
              mode === 'login'
                ? 'bg-white text-blue-900 font-semibold'
                : 'text-white hover:bg-white/10'
            }`}
          >
            Login
          </button>
          <button
            onClick={() => setMode('register')}
            className={`flex-1 py-2 px-4 rounded-md transition-all flex items-center justify-center space-x-1 ${
              mode === 'register'
                ? 'bg-white text-blue-900 font-semibold'
                : 'text-white hover:bg-white/10'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>Registrasi</span>
          </button>
        </div>

        {/* Login Form */}
        {mode === 'login' && (
          <div className="bg-white rounded-xl shadow-2xl p-8">
            <form className="space-y-6" onSubmit={handleLoginSubmit}>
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
                  onChange={handleLoginInputChange}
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
                  onChange={handleLoginInputChange}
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

            {/* Test Backend Server Button */}
            <div className="mt-4">
              <button
                type="button"
                onClick={handleTestBackend}
                disabled={testingBackend}
                className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
                data-testid="test-backend-button"
              >
                {testingBackend ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Testing...</span>
                  </>
                ) : (
                  <>
                    <Activity className="h-4 w-4" />
                    <span>Test Backend Server</span>
                  </>
                )}
              </button>
            </div>

            {/* Backend Status Display */}
            {backendStatus && (
              <div className={`mt-4 p-4 rounded-lg border ${
                backendStatus.success 
                  ? 'bg-green-50 border-green-200' 
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-center space-x-2 mb-2">
                  {backendStatus.success ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600" />
                  )}
                  <span className={`font-medium ${
                    backendStatus.success ? 'text-green-800' : 'text-red-800'
                  }`}>
                    {backendStatus.success ? 'Backend Online' : 'Backend Error'}
                  </span>
                </div>
                
                {backendStatus.success ? (
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-green-600">Status:</span>
                      <span className="text-green-800 font-medium">{backendStatus.status}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-green-600">Database:</span>
                      <span className="text-green-800 font-medium">{backendStatus.database}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-green-600">Response Time:</span>
                      <span className="text-green-800 font-medium">{backendStatus.responseTime}ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-green-600">Status Code:</span>
                      <span className="text-green-800 font-medium">{backendStatus.statusCode}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1 text-sm">
                    <div className="flex items-start space-x-2">
                      <AlertCircle className="h-4 w-4 text-red-600 mt-0.5" />
                      <div className="flex-1">
                        <div className="text-red-700 font-medium">{backendStatus.message}</div>
                        {backendStatus.statusCode && (
                          <div className="text-red-600 mt-1">
                            Error Code: {backendStatus.statusCode}
                          </div>
                        )}
                        {backendStatus.detail && (
                          <div className="text-red-600 mt-1 text-xs">
                            {backendStatus.detail}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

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
        )}

        {/* Register Form */}
        {mode === 'register' && (
          <div className="bg-white rounded-xl shadow-2xl p-8">
            <form className="space-y-4" onSubmit={handleRegisterSubmit}>
              <div>
                <label htmlFor="reg-username" className="block text-sm font-medium text-gray-700">
                  Username *
                </label>
                <input
                  id="reg-username"
                  name="username"
                  type="text"
                  required
                  value={registerData.username}
                  onChange={handleRegisterInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Pilih username"
                  data-testid="register-username-input"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-gray-700">
                  Email *
                </label>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  required
                  value={registerData.email}
                  onChange={handleRegisterInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="email@example.com"
                  data-testid="register-email-input"
                />
              </div>

              <div>
                <label htmlFor="reg-full-name" className="block text-sm font-medium text-gray-700">
                  Nama Lengkap (Opsional)
                </label>
                <input
                  id="reg-full-name"
                  name="full_name"
                  type="text"
                  value={registerData.full_name}
                  onChange={handleRegisterInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Nama lengkap Anda"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-gray-700">
                  Password * (min. 6 karakter)
                </label>
                <input
                  id="reg-password"
                  name="password"
                  type="password"
                  required
                  value={registerData.password}
                  onChange={handleRegisterInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Password minimal 6 karakter"
                  data-testid="register-password-input"
                />
              </div>

              <div>
                <label htmlFor="reg-confirm-password" className="block text-sm font-medium text-gray-700">
                  Konfirmasi Password *
                </label>
                <input
                  id="reg-confirm-password"
                  name="confirmPassword"
                  type="password"
                  required
                  value={registerData.confirmPassword}
                  onChange={handleRegisterInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Ulangi password"
                  data-testid="register-confirm-password-input"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition duration-200"
                data-testid="register-button"
              >
                {loading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Memproses...
                  </div>
                ) : (
                  'Daftar Akun'
                )}
              </button>
            </form>

            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-700">
                Akun baru akan memiliki role 'operator' secara default. Untuk upgrade ke admin, hubungi superadmin.
              </p>
            </div>
          </div>
        )}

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
