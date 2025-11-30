import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Router, Users, Wifi, Activity, Trash2, Plus, Edit, RefreshCw, Settings, Network } from 'lucide-react';

function MikrotikConfig() {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [activeTab, setActiveTab] = useState('hotspot-users');
  const [loading, setLoading] = useState(false);
  
  // Hotspot Users State
  const [hotspotUsers, setHotspotUsers] = useState([]);
  const [hotspotProfiles, setHotspotProfiles] = useState([]);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [userForm, setUserForm] = useState({
    username: '',
    password: '',
    profile: 'default',
    limit_uptime: '',
    comment: ''
  });
  
  // PPPoE State
  const [pppoeSecrets, setPppoeSecrets] = useState([]);
  const [pppoeActive, setPppoeActive] = useState([]);
  
  // Pagination State
  const [pagination, setPagination] = useState({
    hotspotUsers: { limit: 50, offset: 0, total: 0, hasMore: false },
    pppoeSecrets: { limit: 50, offset: 0, total: 0, hasMore: false }
  });
  
  // Cache untuk prevent multiple fetches
  const [dataCache, setDataCache] = useState({
    lastFetch: {},
    cacheDuration: 30000 // 30 seconds
  });

  useEffect(() => {
    fetchDevices();
  }, []);

  useEffect(() => {
    if (selectedDevice) {
      refreshData();
    }
  }, [selectedDevice, activeTab]);

  const fetchDevices = async () => {
    try {
      const response = await axios.get('/api/devices');
      const mikrotikDevices = response.data.filter(d => d.device_type === 'mikrotik');
      setDevices(mikrotikDevices);
      if (mikrotikDevices.length > 0 && !selectedDevice) {
        setSelectedDevice(mikrotikDevices[0]);
      }
    } catch (error) {
      toast.error('Gagal mengambil data devices');
    }
  };

  const shouldFetchData = (cacheKey) => {
    const lastFetch = dataCache.lastFetch[cacheKey];
    if (!lastFetch) return true;
    
    const elapsed = Date.now() - lastFetch;
    return elapsed > dataCache.cacheDuration;
  };

  const updateCacheTimestamp = (cacheKey) => {
    setDataCache(prev => ({
      ...prev,
      lastFetch: {
        ...prev.lastFetch,
        [cacheKey]: Date.now()
      }
    }));
  };

  const refreshData = async (force = false) => {
    if (!selectedDevice) return;
    
    const cacheKey = `${selectedDevice.id}-${activeTab}`;
    
    // Check cache unless forced refresh
    if (!force && !shouldFetchData(cacheKey)) {
      console.log('Using cached data for', activeTab);
      return;
    }
    
    setLoading(true);
    try {
      if (activeTab === 'hotspot-users') {
        await fetchHotspotUsers();
      } else if (activeTab === 'hotspot-profiles') {
        await fetchHotspotProfiles();
      } else if (activeTab === 'pppoe-secrets') {
        await fetchPPPoESecrets();
      } else if (activeTab === 'pppoe-active') {
        await fetchPPPoEActive();
      }
      updateCacheTimestamp(cacheKey);
    } catch (error) {
      console.error('Error refreshing data:', error);
      toast.error('Gagal memuat data. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const fetchHotspotUsers = async (loadMore = false) => {
    try {
      const offset = loadMore ? pagination.hotspotUsers.offset + pagination.hotspotUsers.limit : 0;
      const response = await axios.get(`/api/mikrotik/${selectedDevice.id}/hotspot/users`, {
        params: {
          limit: pagination.hotspotUsers.limit,
          offset: offset
        }
      });
      
      if (loadMore) {
        setHotspotUsers(prev => [...prev, ...(response.data.users || [])]);
      } else {
        setHotspotUsers(response.data.users || []);
      }
      
      setPagination(prev => ({
        ...prev,
        hotspotUsers: {
          ...prev.hotspotUsers,
          offset: offset,
          total: response.data.total || 0,
          hasMore: response.data.has_more || false
        }
      }));
    } catch (error) {
      const errorMsg = error.response?.status === 504 
        ? 'Request timeout - Mikrotik lambat merespon' 
        : 'Gagal mengambil data hotspot users';
      toast.error(errorMsg);
    }
  };

  const fetchHotspotProfiles = async () => {
    try {
      const response = await axios.get(`/api/mikrotik/${selectedDevice.id}/hotspot/profiles`);
      setHotspotProfiles(response.data.profiles || []);
    } catch (error) {
      toast.error('Gagal mengambil data hotspot profiles');
    }
  };

  const fetchPPPoESecrets = async (loadMore = false) => {
    try {
      const offset = loadMore ? pagination.pppoeSecrets.offset + pagination.pppoeSecrets.limit : 0;
      const response = await axios.get(`/api/mikrotik/${selectedDevice.id}/pppoe/secrets`, {
        params: {
          limit: pagination.pppoeSecrets.limit,
          offset: offset
        }
      });
      
      if (loadMore) {
        setPppoeSecrets(prev => [...prev, ...(response.data.secrets || [])]);
      } else {
        setPppoeSecrets(response.data.secrets || []);
      }
      
      setPagination(prev => ({
        ...prev,
        pppoeSecrets: {
          ...prev.pppoeSecrets,
          offset: offset,
          total: response.data.total || 0,
          hasMore: response.data.has_more || false
        }
      }));
    } catch (error) {
      const errorMsg = error.response?.status === 504 
        ? 'Request timeout - Mikrotik lambat merespon' 
        : 'Gagal mengambil data PPPoE secrets';
      toast.error(errorMsg);
    }
  };

  const fetchPPPoEActive = async () => {
    try {
      const response = await axios.get(`/api/mikrotik/${selectedDevice.id}/pppoe/active`);
      setPppoeActive(response.data.sessions || []);
    } catch (error) {
      toast.error('Gagal mengambil data PPPoE active sessions');
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    
    try {
      const formData = new URLSearchParams();
      formData.append('username', userForm.username);
      formData.append('password', userForm.password);
      formData.append('profile', userForm.profile);
      if (userForm.limit_uptime) formData.append('limit_uptime', userForm.limit_uptime);
      if (userForm.comment) formData.append('comment', userForm.comment);

      await axios.post(`/api/mikrotik/${selectedDevice.id}/hotspot/users`, formData);
      
      toast.success('User berhasil ditambahkan!');
      setShowAddUserModal(false);
      setUserForm({ username: '', password: '', profile: 'default', limit_uptime: '', comment: '' });
      fetchHotspotUsers();
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Gagal menambahkan user';
      toast.error(errorMsg);
    }
  };

  const handleDeleteUser = async (username) => {
    if (!window.confirm(`Hapus user "${username}"?`)) return;

    try {
      await axios.delete(`/api/mikrotik/${selectedDevice.id}/hotspot/users/${username}`);
      toast.success('User berhasil dihapus!');
      fetchHotspotUsers();
    } catch (error) {
      toast.error('Gagal menghapus user');
    }
  };

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const password = Array.from({length: 8}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    setUserForm({...userForm, password});
  };

  if (devices.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Router className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 text-lg mb-2">Tidak ada Mikrotik device</p>
          <p className="text-gray-500 text-sm">Tambahkan Mikrotik device terlebih dahulu di Device Management</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Konfigurasi Mikrotik</h1>
          <p className="text-gray-600 mt-2">Kelola konfigurasi Mikrotik langsung dari web</p>
        </div>
        <button
          onClick={() => refreshData(true)}
          disabled={loading}
          className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          title="Force refresh data from Mikrotik"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Loading...' : 'Refresh'}</span>
        </button>
      </div>

      {/* Device Selector */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Pilih Device Mikrotik
        </label>
        <select
          value={selectedDevice?.id || ''}
          onChange={(e) => {
            const device = devices.find(d => d.id === e.target.value);
            setSelectedDevice(device);
          }}
          className="w-full md:w-1/2 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {devices.map(device => (
            <option key={device.id} value={device.id}>
              {device.name} ({device.ip_address})
            </option>
          ))}
        </select>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('hotspot-users')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'hotspot-users'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4" />
              <span>Hotspot Users</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('hotspot-profiles')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'hotspot-profiles'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Settings className="h-4 w-4" />
              <span>Hotspot Profiles</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('pppoe-secrets')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'pppoe-secrets'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Network className="h-4 w-4" />
              <span>PPPoE Secrets</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('pppoe-active')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'pppoe-active'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Activity className="h-4 w-4" />
              <span>PPPoE Active</span>
            </div>
          </button>
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'hotspot-users' && (
        <div className="space-y-4">
          {/* Add User Button */}
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">
              Hotspot Users ({hotspotUsers.length})
            </h2>
            <button
              onClick={() => setShowAddUserModal(true)}
              className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah User</span>
            </button>
          </div>

          {/* Users Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {loading && hotspotUsers.length === 0 ? (
              <div className="p-12 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Memuat data hotspot users...</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Username
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Password
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Profile
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Time Limit
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Comment
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {hotspotUsers.map((user, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {user.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.password || '••••••••'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                              {user.profile}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.limit_uptime || '-'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                            {user.comment || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {user.disabled ? (
                              <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs">
                                Disabled
                              </span>
                            ) : (
                              <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                                Active
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              onClick={() => handleDeleteUser(user.name)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete User"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {hotspotUsers.length === 0 && !loading && (
                  <div className="text-center py-12">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">Tidak ada hotspot user</p>
                  </div>
                )}
              
                {/* Load More Button */}
                {pagination.hotspotUsers.hasMore && (
                  <div className="p-4 text-center border-t border-gray-200">
                    <button
                      onClick={() => fetchHotspotUsers(true)}
                      disabled={loading}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      {loading ? 'Loading...' : `Load More (${hotspotUsers.length} of ${pagination.hotspotUsers.total})`}
                    </button>
                  </div>
                )}
                
                {hotspotUsers.length > 0 && (
                  <div className="p-3 bg-gray-50 text-sm text-gray-600 text-center">
                    Showing {hotspotUsers.length} of {pagination.hotspotUsers.total} users
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'hotspot-profiles' && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Hotspot Profiles ({hotspotProfiles.length})
          </h2>

          {/* Profiles Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {hotspotProfiles.map((profile, index) => (
              <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">{profile.name}</h3>
                  <Settings className="h-5 w-5 text-gray-400" />
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Rate Limit:</span>
                    <span className="text-gray-900 font-medium">{profile.rate_limit || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Shared Users:</span>
                    <span className="text-gray-900 font-medium">{profile.shared_users}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Idle Timeout:</span>
                    <span className="text-gray-900 font-medium">{profile.idle_timeout}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Keepalive:</span>
                    <span className="text-gray-900 font-medium">{profile.keepalive_timeout}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {hotspotProfiles.length === 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12">
              <div className="text-center">
                <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">Tidak ada hotspot profile</p>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'pppoe-secrets' && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">
            PPPoE Secrets ({pppoeSecrets.length})
          </h2>

          {/* Secrets Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {loading && pppoeSecrets.length === 0 ? (
              <div className="p-12 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Memuat data PPPoE secrets...</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Password
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Service
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Profile
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Local Address
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Remote Address
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {pppoeSecrets.map((secret, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {secret.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {secret.password || '••••••••'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs">
                              {secret.service}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                              {secret.profile}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {secret.local_address || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {secret.remote_address || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {secret.disabled ? (
                              <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs">
                                Disabled
                              </span>
                            ) : (
                              <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                                Active
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {pppoeSecrets.length === 0 && !loading && (
                  <div className="text-center py-12">
                    <Network className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">Tidak ada PPPoE secret</p>
                  </div>
                )}
              
                {/* Load More Button */}
                {pagination.pppoeSecrets.hasMore && (
                  <div className="p-4 text-center border-t border-gray-200">
                    <button
                      onClick={() => fetchPPPoESecrets(true)}
                      disabled={loading}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      {loading ? 'Loading...' : `Load More (${pppoeSecrets.length} of ${pagination.pppoeSecrets.total})`}
                    </button>
                  </div>
                )}
                
                {pppoeSecrets.length > 0 && (
                  <div className="p-3 bg-gray-50 text-sm text-gray-600 text-center">
                    Showing {pppoeSecrets.length} of {pagination.pppoeSecrets.total} secrets
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'pppoe-active' && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">
            PPPoE Active Sessions ({pppoeActive.length})
          </h2>

          {/* Active Sessions Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Service
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      IP Address
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Uptime
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Bytes In
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Bytes Out
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Caller ID
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {pppoeActive.map((session, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {session.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                          {session.service}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {session.address}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {session.uptime}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {(session.bytes_in / 1024 / 1024).toFixed(2)} MB
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {(session.bytes_out / 1024 / 1024).toFixed(2)} MB
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {session.caller_id || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pppoeActive.length === 0 && (
              <div className="text-center py-12">
                <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">Tidak ada PPPoE active session</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Tambah Hotspot User</h2>
            
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  value={userForm.username}
                  onChange={(e) => setUserForm({...userForm, username: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="username"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password *
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    required
                    value={userForm.password}
                    onChange={(e) => setUserForm({...userForm, password: e.target.value})}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="password"
                  />
                  <button
                    type="button"
                    onClick={generatePassword}
                    className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-200 transition-colors text-sm"
                  >
                    Generate
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Profile *
                </label>
                <select
                  value={userForm.profile}
                  onChange={(e) => setUserForm({...userForm, profile: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="default">default</option>
                  {hotspotProfiles.map((profile, index) => (
                    <option key={index} value={profile.name}>{profile.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Time Limit (opsional)
                </label>
                <input
                  type="text"
                  value={userForm.limit_uptime}
                  onChange={(e) => setUserForm({...userForm, limit_uptime: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="1h, 1d, 1w, dst"
                />
                <p className="text-xs text-gray-500 mt-1">Format: 1h (jam), 1d (hari), 1w (minggu)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Comment (opsional)
                </label>
                <input
                  type="text"
                  value={userForm.comment}
                  onChange={(e) => setUserForm({...userForm, comment: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Keterangan"
                />
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Tambah User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MikrotikConfig;
