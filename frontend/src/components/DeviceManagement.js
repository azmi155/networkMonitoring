import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Router, 
  Monitor, 
  Wifi,
  WifiOff,
  Activity,
  Eye,
  RefreshCw,
  MapPin,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';

function DeviceManagement() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [deviceStatuses, setDeviceStatuses] = useState({});
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionTestResult, setConnectionTestResult] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [formData, setFormData] = useState({
    name: '',
    device_type: 'mikrotik',
    ip_address: '',
    username: '',
    password: '',
    api_port: 8728,
    snmp_community: 'public',
    snmp_port: 161,
    location: '',
    description: '',
    coordinates: { lat: '', lng: '' }
  });

  useEffect(() => {
    fetchDevices();
  }, []);

  // Auto-refresh device status every 30 seconds
  useEffect(() => {
    let interval;
    if (autoRefresh) {
      interval = setInterval(() => {
        devices.forEach(device => {
          fetchDeviceStatus(device.id);
        });
        setLastRefresh(new Date());
      }, 30000); // 30 seconds
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [devices, autoRefresh]);

  const fetchDevices = async () => {
    try {
      const response = await axios.get('/api/devices');
      setDevices(response.data);
      
      // Fetch status for each device
      response.data.forEach(device => {
        fetchDeviceStatus(device.id);
      });
    } catch (error) {
      toast.error('Gagal mengambil data perangkat');
    } finally {
      setLoading(false);
    }
  };

  const fetchDeviceStatus = async (deviceId) => {
    try {
      const response = await axios.get(`/api/devices/${deviceId}/status`);
      setDeviceStatuses(prev => ({
        ...prev,
        [deviceId]: response.data
      }));
    } catch (error) {
      console.error(`Error fetching status for device ${deviceId}:`, error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const deviceData = {
        ...formData,
        coordinates: formData.coordinates.lat && formData.coordinates.lng ? 
          { lat: parseFloat(formData.coordinates.lat), lng: parseFloat(formData.coordinates.lng) } : 
          null
      };

      if (editingDevice) {
        await axios.put(`/api/devices/${editingDevice.id}`, deviceData);
        toast.success('Perangkat berhasil diperbarui!');
      } else {
        await axios.post('/api/devices', deviceData);
        toast.success('Perangkat berhasil ditambahkan!');
      }
      
      setShowModal(false);
      setEditingDevice(null);
      resetForm();
      fetchDevices();
    } catch (error) {
      toast.error('Gagal menyimpan perangkat');
    }
  };

  const handleEdit = (device) => {
    setEditingDevice(device);
    setFormData({
      name: device.name,
      device_type: device.device_type,
      ip_address: device.ip_address,
      username: device.username || '',
      password: device.password || '',
      api_port: device.api_port || 8728,
      snmp_community: device.snmp_community || 'public',
      snmp_port: device.snmp_port || 161,
      location: device.location || '',
      description: device.description || '',
      coordinates: device.coordinates || { lat: '', lng: '' }
    });
    setShowModal(true);
  };

  const handleDelete = async (deviceId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus perangkat ini?')) {
      try {
        await axios.delete(`/api/devices/${deviceId}`);
        toast.success('Perangkat berhasil dihapus!');
        fetchDevices();
      } catch (error) {
        toast.error('Gagal menghapus perangkat');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      device_type: 'mikrotik',
      ip_address: '',
      username: '',
      password: '',
      api_port: 8728,
      snmp_community: 'public',
      snmp_port: 161,
      location: '',
      description: '',
      coordinates: { lat: '', lng: '' }
    });
    setConnectionTestResult(null);
  };

  const handleTestConnection = async () => {
    if (!formData.ip_address) {
      toast.error('Masukkan IP Address terlebih dahulu');
      return;
    }

    if (formData.device_type === 'mikrotik' && (!formData.username || !formData.password)) {
      toast.error('Username dan password diperlukan untuk test koneksi Mikrotik');
      return;
    }

    setTestingConnection(true);
    setConnectionTestResult(null);

    try {
      const testData = new FormData();
      testData.append('device_type', formData.device_type);
      testData.append('ip_address', formData.ip_address);
      
      if (formData.device_type === 'mikrotik') {
        testData.append('username', formData.username);
        testData.append('password', formData.password);
        testData.append('api_port', formData.api_port.toString());
      } else {
        testData.append('snmp_community', formData.snmp_community);
        testData.append('snmp_port', formData.snmp_port.toString());
      }

      const response = await axios.post('/api/devices/test-connection', testData);
      
      setConnectionTestResult(response.data);
      
      if (response.data.success) {
        toast.success('Test koneksi berhasil!');
      } else {
        toast.error('Test koneksi gagal: ' + response.data.message);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error saat test koneksi';
      toast.error(errorMsg);
      setConnectionTestResult({ success: false, message: errorMsg });
    } finally {
      setTestingConnection(false);
    }
  };

  const getDeviceIcon = (deviceType) => {
    return deviceType === 'mikrotik' ? Router : Monitor;
  };

  const getStatusIcon = (status) => {
    return status?.is_online ? (
      <Wifi className="h-5 w-5 text-green-500" />
    ) : (
      <WifiOff className="h-5 w-5 text-red-500" />
    );
  };

  const formatUptime = (seconds, uptimeRaw) => {
    // Handle Mikrotik uptime format (e.g., "1w2d3h4m5s")
    if (uptimeRaw && typeof uptimeRaw === 'string') {
      return uptimeRaw;
    }
    
    if (!seconds) return 'N/A';
    
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    return `${days}d ${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="device-management">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manajemen Perangkat</h1>
          <p className="text-gray-600 mt-2">Kelola perangkat Mikrotik dan OLT Anda</p>
          <div className="flex items-center space-x-4 mt-2">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
              <span className="text-sm text-gray-500">
                Auto-refresh: {autoRefresh ? 'ON' : 'OFF'}
              </span>
            </div>
            <span className="text-sm text-gray-500">
              Last update: {lastRefresh.toLocaleTimeString()}
            </span>
          </div>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
              autoRefresh 
                ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Activity className="h-4 w-4" />
            <span>{autoRefresh ? 'Auto-refresh ON' : 'Auto-refresh OFF'}</span>
          </button>
          <button
            onClick={() => {
              resetForm();
              setEditingDevice(null);
              setShowModal(true);
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            data-testid="add-device-button"
          >
            <Plus className="h-5 w-5" />
            <span>Tambah Perangkat</span>
          </button>
        </div>
      </div>

      {/* Device Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {devices.map((device) => {
          const DeviceIcon = getDeviceIcon(device.device_type);
          const status = deviceStatuses[device.id];
          
          return (
            <div key={device.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
              {/* Device Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className={`p-3 rounded-full ${
                    device.device_type === 'mikrotik' ? 'bg-blue-100' : 'bg-green-100'
                  }`}>
                    <DeviceIcon className={`h-6 w-6 ${
                      device.device_type === 'mikrotik' ? 'text-blue-600' : 'text-green-600'
                    }`} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{device.name}</h3>
                    <p className="text-sm text-gray-500 capitalize">{device.device_type}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  {getStatusIcon(status)}
                  <span className={`text-sm font-medium ${
                    status?.is_online ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {status?.is_online ? 'Online' : 'Offline'}
                  </span>
                </div>
              </div>

              {/* Device Info */}
              <div className="space-y-3 mb-4">
                <div className="flex items-center space-x-2">
                  <Activity className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-600">IP: {device.ip_address}</span>
                </div>
                
                {device.location && (
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{device.location}</span>
                  </div>
                )}

                {status && (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-gray-50 p-2 rounded">
                      <span className="text-gray-500">Uptime</span>
                      <p className="font-medium">{formatUptime(status.uptime, status.uptime_raw)}</p>
                    </div>
                    <div className="bg-gray-50 p-2 rounded">
                      <span className="text-gray-500">CPU</span>
                      <p className="font-medium">{status.cpu_usage ? `${Math.round(status.cpu_usage)}%` : 'N/A'}</p>
                    </div>
                    {status.memory_usage && (
                      <div className="bg-gray-50 p-2 rounded col-span-2">
                        <span className="text-gray-500">Memory</span>
                        <p className="font-medium">{Math.round(status.memory_usage)}%</p>
                      </div>
                    )}
                    {device.device_type === 'mikrotik' && (
                      <div className="bg-blue-50 p-2 rounded col-span-2 border border-blue-200">
                        <span className="text-blue-600 text-xs">RouterOS API</span>
                        <p className="font-medium text-blue-800">Port {device.api_port || 8728}</p>
                      </div>
                    )}
                    {device.device_type === 'olt' && (
                      <div className="bg-green-50 p-2 rounded col-span-2 border border-green-200">
                        <span className="text-green-600 text-xs">SNMP</span>
                        <p className="font-medium text-green-800">{device.snmp_community || 'public'}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex space-x-2">
                <button
                  onClick={() => fetchDeviceStatus(device.id)}
                  className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center space-x-1 text-sm"
                  data-testid={`refresh-status-${device.id}`}
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Refresh</span>
                </button>
                
                <button
                  onClick={() => handleEdit(device)}
                  className="bg-blue-100 text-blue-700 px-3 py-2 rounded-lg hover:bg-blue-200 transition-colors"
                  data-testid={`edit-device-${device.id}`}
                >
                  <Edit className="h-4 w-4" />
                </button>
                
                <button
                  onClick={() => handleDelete(device.id)}
                  className="bg-red-100 text-red-700 px-3 py-2 rounded-lg hover:bg-red-200 transition-colors"
                  data-testid={`delete-device-${device.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {devices.length === 0 && (
        <div className="text-center py-12">
          <Router className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">Belum ada perangkat</p>
          <p className="text-gray-400 mb-6">Mulai dengan menambahkan perangkat Mikrotik atau OLT</p>
          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Tambah Perangkat Pertama
          </button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full max-h-screen overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">
                {editingDevice ? 'Edit Perangkat' : 'Tambah Perangkat'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nama Perangkat *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Router-01"
                    data-testid="device-name-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipe Perangkat *
                  </label>
                  <select
                    value={formData.device_type}
                    onChange={(e) => setFormData({...formData, device_type: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    data-testid="device-type-select"
                  >
                    <option value="mikrotik">Mikrotik</option>
                    <option value="olt">OLT</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    IP Address / Domain *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.ip_address}
                    onChange={(e) => setFormData({...formData, ip_address: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="192.168.1.1 atau domain.com:5603"
                    data-testid="ip-address-input"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Masukkan IP address atau domain. Untuk port custom, gunakan format: domain.com:port
                  </p>
                </div>

                {/* Connection Settings - Dynamic based on device type */}
                {formData.device_type === 'mikrotik' ? (
                  <div className="space-y-4">
                    <h4 className="text-md font-medium text-gray-900 border-b pb-2">Mikrotik RouterOS API Connection</h4>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Username *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.username}
                          onChange={(e) => setFormData({...formData, username: e.target.value})}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="admin"
                          data-testid="mikrotik-username-input"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Password *
                        </label>
                        <input
                          type="password"
                          required
                          value={formData.password}
                          onChange={(e) => setFormData({...formData, password: e.target.value})}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="password"
                          data-testid="mikrotik-password-input"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        API Port
                      </label>
                      <input
                        type="number"
                        value={formData.api_port}
                        onChange={(e) => setFormData({...formData, api_port: parseInt(e.target.value)})}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="8728"
                      />
                      <p className="text-xs text-gray-500 mt-1">Default RouterOS API port: 8728</p>
                    </div>

                    {/* Test Connection Button */}
                    <div className="col-span-2">
                      <button
                        type="button"
                        onClick={handleTestConnection}
                        disabled={testingConnection}
                        className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
                        data-testid="test-connection-button"
                      >
                        {testingConnection ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            <span>Testing...</span>
                          </>
                        ) : (
                          <>
                            <Activity className="h-4 w-4" />
                            <span>Test Connection</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <h4 className="text-md font-medium text-gray-900 border-b pb-2">OLT SNMP Connection</h4>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          SNMP Community
                        </label>
                        <input
                          type="text"
                          value={formData.snmp_community}
                          onChange={(e) => setFormData({...formData, snmp_community: e.target.value})}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="public"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          SNMP Port
                        </label>
                        <input
                          type="number"
                          value={formData.snmp_port}
                          onChange={(e) => setFormData({...formData, snmp_port: parseInt(e.target.value)})}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="161"
                        />
                      </div>
                    </div>

                    {/* Test Connection Button for OLT */}
                    <div className="col-span-2">
                      <button
                        type="button"
                        onClick={handleTestConnection}
                        disabled={testingConnection}
                        className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
                        data-testid="test-connection-button"
                      >
                        {testingConnection ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            <span>Testing...</span>
                          </>
                        ) : (
                          <>
                            <Activity className="h-4 w-4" />
                            <span>Test Connection</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Connection Test Result */}
                {connectionTestResult && (
                  <div className={`p-4 rounded-lg border ${
                    connectionTestResult.success 
                      ? 'bg-green-50 border-green-200' 
                      : 'bg-red-50 border-red-200'
                  }`}>
                    <div className="flex items-center space-x-2 mb-2">
                      {connectionTestResult.success ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                      )}
                      <span className={`font-medium ${
                        connectionTestResult.success ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {connectionTestResult.success ? 'Connection Successful' : 'Connection Failed'}
                      </span>
                    </div>
                    
                    <p className={`text-sm ${
                      connectionTestResult.success ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {connectionTestResult.message}
                    </p>
                    
                    {connectionTestResult.success && connectionTestResult.device_info && (
                      <div className="mt-3 space-y-1">
                        {Object.entries(connectionTestResult.device_info).map(([key, value]) => (
                          <div key={key} className="flex justify-between text-xs">
                            <span className="text-green-600 capitalize">{key.replace('_', ' ')}:</span>
                            <span className="text-green-800 font-medium">{value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lokasi
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Gedung A, Lantai 1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.coordinates.lat}
                      onChange={(e) => setFormData({
                        ...formData, 
                        coordinates: {...formData.coordinates, lat: e.target.value}
                      })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="-6.2088"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.coordinates.lng}
                      onChange={(e) => setFormData({
                        ...formData, 
                        coordinates: {...formData.coordinates, lng: e.target.value}
                      })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="106.8456"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Deskripsi
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Deskripsi perangkat..."
                  />
                </div>

                <div className="flex space-x-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    data-testid="save-device-button"
                  >
                    {editingDevice ? 'Perbarui' : 'Simpan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DeviceManagement;