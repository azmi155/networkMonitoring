import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Ticket, 
  Download,
  Search,
  Filter,
  Calendar,
  Clock,
  HardDrive,
  DollarSign,
  Users,
  Gift,
  Copy,
  Eye,
  EyeOff,
  RotateCcw,
  RefreshCw,
  Router
} from 'lucide-react';
import { format } from 'date-fns';

function VoucherManagement() {
  const [vouchers, setVouchers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showPasswords, setShowPasswords] = useState({});

  const [formData, setFormData] = useState({
    code: '',
    username: '',
    password: '',
    profile: '',
    time_limit: 0,
    data_limit: 0,
    validity_period: 30,
    price: 0,
    status: 'active'
  });

  const [generateForm, setGenerateForm] = useState({
    profile: '',
    quantity: 10,
    time_limit: 0,
    data_limit: 0,
    validity_period: 30,
    price: 0,
    prefix: 'USER',
    sync_to_mikrotik: true,
    batch_comment: ''
  });
  
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [mikrotikProfiles, setMikrotikProfiles] = useState([]);
  const [syncingProfiles, setSyncingProfiles] = useState(false);

  useEffect(() => {
    fetchVouchers();
    fetchPackages();
    fetchDevices();
    // Auto-create hotspot packages if none exist
    createDefaultPackages();
  }, []);

  useEffect(() => {
    if (selectedDevice) {
      fetchMikrotikProfiles(selectedDevice);
    }
  }, [selectedDevice]);
  
  const fetchDevices = async () => {
    try {
      const response = await axios.get('/api/devices');
      const mikrotikDevices = response.data.filter(d => d.device_type === 'mikrotik');
      setDevices(mikrotikDevices);
      if (mikrotikDevices.length > 0 && !selectedDevice) {
        setSelectedDevice(mikrotikDevices[0].id);
      }
    } catch (error) {
      console.error('Error fetching devices:', error);
    }
  };

  const fetchMikrotikProfiles = async (deviceId) => {
    if (!deviceId) return;
    try {
      const response = await axios.get(`/api/mikrotik/${deviceId}/hotspot/profiles`);
      setMikrotikProfiles(response.data.profiles || []);
    } catch (error) {
      console.error('Error fetching Mikrotik profiles:', error);
      setMikrotikProfiles([]);
    }
  };

  const syncProfilesFromMikrotik = async (deviceId) => {
    if (!deviceId) {
      toast.error('Pilih device Mikrotik terlebih dahulu');
      return;
    }
    
    setSyncingProfiles(true);
    try {
      const response = await axios.post(`/api/mikrotik/${deviceId}/hotspot/profiles/sync`);
      if (response.data.success) {
        toast.success(
          `${response.data.message} (Created: ${response.data.created}, Updated: ${response.data.updated})`
        );
        fetchPackages(); // Refresh packages
      } else {
        toast.error('Gagal sync profile dari Mikrotik');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal sync profile dari Mikrotik');
    } finally {
      setSyncingProfiles(false);
    }
  };

  const createDefaultPackages = async () => {
    try {
      const response = await axios.get('/api/billing/packages');
      const hotspotPackages = response.data.filter(pkg => pkg.service_type === 'hotspot');
      
      if (hotspotPackages.length === 0) {
        // Create default hotspot packages
        const defaultPackages = [
          {
            name: 'Hotspot 1 Jam',
            service_type: 'hotspot',
            bandwidth_up: 2,
            bandwidth_down: 10,
            monthly_fee: 5000,
            description: 'Paket hotspot 1 jam akses internet'
          },
          {
            name: 'Hotspot 1 Hari', 
            service_type: 'hotspot',
            bandwidth_up: 5,
            bandwidth_down: 20,
            monthly_fee: 15000,
            description: 'Paket hotspot akses harian'
          },
          {
            name: 'Hotspot 1 Minggu',
            service_type: 'hotspot', 
            bandwidth_up: 10,
            bandwidth_down: 50,
            monthly_fee: 50000,
            description: 'Paket hotspot akses mingguan'
          }
        ];

        for (const pkg of defaultPackages) {
          await axios.post('/api/billing/packages', pkg);
        }
        
        // Refresh packages after creating defaults
        fetchPackages();
      }
    } catch (error) {
      console.log('Info: Default packages creation skipped or already exist');
    }
  };

  const fetchVouchers = async () => {
    try {
      const response = await axios.get('/api/vouchers');
      setVouchers(response.data);
    } catch (error) {
      toast.error('Gagal mengambil data voucher');
    } finally {
      setLoading(false);
    }
  };

  const fetchPackages = async () => {
    try {
      const response = await axios.get('/api/billing/packages');
      setPackages(response.data);
    } catch (error) {
      console.error('Error fetching packages:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingVoucher) {
        await axios.put(`/api/vouchers/${editingVoucher.id}`, formData);
        toast.success('Voucher berhasil diperbarui!');
      } else {
        await axios.post('/api/vouchers', formData);
        toast.success('Voucher berhasil ditambahkan!');
      }
      
      setShowModal(false);
      setEditingVoucher(null);
      resetForm();
      fetchVouchers();
    } catch (error) {
      toast.error('Gagal menyimpan voucher');
    }
  };

  const handleGenerateSubmit = async (e) => {
    e.preventDefault();
    
    if (generateForm.quantity > 1000) {
      toast.error('Maksimal 1000 voucher per batch');
      return;
    }

    try {
      const formData = new FormData();
      Object.keys(generateForm).forEach(key => {
        formData.append(key, generateForm[key]);
      });

      const response = await axios.post('/api/vouchers/generate', formData);
      
      const syncInfo = response.data.synced_to_mikrotik 
        ? ` (${response.data.synced_to_mikrotik} synced to Mikrotik)` 
        : '';
      
      toast.success(`${response.data.total_generated} voucher berhasil digenerate!${syncInfo}`);
      setShowGenerateModal(false);
      resetGenerateForm();
      fetchVouchers();
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Gagal generate voucher';
      toast.error(errorMsg);
    }
  };

  const handleEdit = (voucher) => {
    setEditingVoucher(voucher);
    setFormData({
      code: voucher.code,
      username: voucher.username,
      password: voucher.password,
      profile: voucher.profile,
      time_limit: voucher.time_limit || 0,
      data_limit: voucher.data_limit || 0,
      validity_period: voucher.validity_period,
      price: voucher.price,
      status: voucher.status
    });
    setShowModal(true);
  };

  const handleDelete = async (voucherId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus voucher ini?')) {
      try {
        await axios.delete(`/api/vouchers/${voucherId}`);
        toast.success('Voucher berhasil dihapus!');
        fetchVouchers();
      } catch (error) {
        toast.error('Gagal menghapus voucher');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      code: '',
      username: '',
      password: '',
      profile: '',
      time_limit: 0,
      data_limit: 0,
      validity_period: 30,
      price: 0,
      status: 'active'
    });
  };

  const resetGenerateForm = () => {
    setGenerateForm({
      profile: '',
      quantity: 10,
      time_limit: 0,
      data_limit: 0,
      validity_period: 30,
      price: 0,
      prefix: 'USER',
      sync_to_mikrotik: true,
      batch_comment: ''
    });
  };

  const generateRandomCredentials = () => {
    const randomCode = `VCHR${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const randomUsername = `user${Math.floor(Math.random() * 10000)}`;
    const randomPassword = Math.random().toString(36).substring(2, 10);
    
    setFormData(prev => ({
      ...prev,
      code: randomCode,
      username: randomUsername,
      password: randomPassword
    }));
  };

  const copyToClipboard = (text, type) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success(`${type} berhasil disalin!`);
    }).catch(() => {
      toast.error('Gagal menyalin ke clipboard');
    });
  };

  const togglePasswordVisibility = (voucherId) => {
    setShowPasswords(prev => ({
      ...prev,
      [voucherId]: !prev[voucherId]
    }));
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'used':
        return 'bg-blue-100 text-blue-800';
      case 'expired':
        return 'bg-red-100 text-red-800';
      case 'disabled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimeLimit = (hours) => {
    if (hours === 0) return 'Unlimited';
    if (hours < 24) return `${hours} jam`;
    return `${Math.floor(hours / 24)} hari`;
  };

  const formatDataLimit = (mb) => {
    if (mb === 0) return 'Unlimited';
    if (mb < 1024) return `${mb} MB`;
    return `${(mb / 1024).toFixed(1)} GB`;
  };

  // Filter vouchers
  const filteredVouchers = vouchers.filter(voucher => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = voucher.code.toLowerCase().includes(searchLower) ||
                         voucher.username.toLowerCase().includes(searchLower) ||
                         voucher.profile.toLowerCase().includes(searchLower) ||
                         (voucher.batch_comment && voucher.batch_comment.toLowerCase().includes(searchLower)) ||
                         (voucher.batch_id && voucher.batch_id.toLowerCase().includes(searchLower));
    
    const matchesStatus = filterStatus === 'all' || voucher.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="voucher-management">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manajemen Voucher</h1>
          <p className="text-gray-600 mt-2">Kelola voucher hotspot untuk client</p>
        </div>
        <div className="flex space-x-3">
          {devices.length > 0 && (
            <button
              onClick={() => {
                if (selectedDevice) {
                  syncProfilesFromMikrotik(selectedDevice);
                } else if (devices.length > 0) {
                  syncProfilesFromMikrotik(devices[0].id);
                }
              }}
              disabled={syncingProfiles}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2 disabled:opacity-50"
              title="Sync profile Hotspot dari Mikrotik"
            >
              <RefreshCw className={`h-5 w-5 ${syncingProfiles ? 'animate-spin' : ''}`} />
              <span>Sync Profile</span>
            </button>
          )}
          <button
            onClick={() => {
              resetForm();
              setEditingVoucher(null);
              setShowModal(true);
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            data-testid="add-voucher-button"
          >
            <Plus className="h-5 w-5" />
            <span>Tambah Voucher</span>
          </button>
          <button
            onClick={() => {
              resetGenerateForm();
              setShowGenerateModal(true);
            }}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
            data-testid="generate-vouchers-button"
          >
            <Gift className="h-5 w-5" />
            <span>Generate Voucher</span>
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-full">
              <Ticket className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Voucher</p>
              <p className="text-2xl font-bold text-gray-900">{vouchers.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-full">
              <Users className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Voucher Aktif</p>
              <p className="text-2xl font-bold text-green-600">
                {vouchers.filter(v => v.status === 'active').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-full">
              <Gift className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Voucher Terpakai</p>
              <p className="text-2xl font-bold text-blue-600">
                {vouchers.filter(v => v.status === 'used').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-red-100 rounded-full">
              <Calendar className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Expired</p>
              <p className="text-2xl font-bold text-red-600">
                {vouchers.filter(v => v.status === 'expired').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Cari voucher (code, username, profile, batch comment)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                data-testid="search-vouchers"
              />
            </div>
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="used">Terpakai</option>
            <option value="expired">Expired</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
      </div>

      {/* Vouchers Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Voucher Info
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Credentials
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Limits
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredVouchers.map((voucher) => (
                <tr key={voucher.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{voucher.code}</div>
                      <div className="text-sm text-gray-500">{voucher.profile}</div>
                      <div className="text-sm text-gray-500">Rp {voucher.price?.toLocaleString('id-ID')}</div>
                      {voucher.batch_comment && (
                        <div className="text-xs text-blue-600 mt-1" title="Batch Comment">
                          📝 {voucher.batch_comment}
                        </div>
                      )}
                      {voucher.batch_id && (
                        <div className="text-xs text-gray-400 mt-0.5">
                          ID: {voucher.batch_id}
                        </div>
                      )}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-900">{voucher.username}</span>
                        <button
                          onClick={() => copyToClipboard(voucher.username, 'Username')}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-900">
                          {showPasswords[voucher.id] ? voucher.password : '••••••••'}
                        </span>
                        <button
                          onClick={() => togglePasswordVisibility(voucher.id)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          {showPasswords[voucher.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        </button>
                        <button
                          onClick={() => copyToClipboard(voucher.password, 'Password')}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm">
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3 text-gray-400" />
                        <span>{formatTimeLimit(voucher.time_limit)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <HardDrive className="h-3 w-3 text-gray-400" />
                        <span>{formatDataLimit(voucher.data_limit)}</span>
                      </div>
                      <div className="text-gray-500">
                        Expires: {format(new Date(voucher.expires_at), 'dd/MM/yyyy')}
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusColor(voucher.status)}`}>
                      {voucher.status}
                    </span>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(voucher)}
                        className="text-blue-600 hover:text-blue-900"
                        data-testid={`edit-voucher-${voucher.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(voucher.id)}
                        className="text-red-600 hover:text-red-900"
                        data-testid={`delete-voucher-${voucher.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredVouchers.length === 0 && (
          <div className="text-center py-12">
            <Ticket className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">
              {searchTerm || filterStatus !== 'all' 
                ? 'Tidak ada voucher yang sesuai dengan filter'
                : 'Belum ada voucher'
              }
            </p>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-screen overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">
                {editingVoucher ? 'Edit Voucher' : 'Tambah Voucher'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2 flex items-center justify-between">
                    <label className="block text-sm font-medium text-gray-700">
                      Voucher Code *
                    </label>
                    <button
                      type="button"
                      onClick={generateRandomCredentials}
                      className="text-blue-600 hover:text-blue-800 text-sm flex items-center space-x-1"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Generate Random</span>
                    </button>
                  </div>
                  
                  <div>
                    <input
                      type="text"
                      required
                      value={formData.code}
                      onChange={(e) => setFormData({...formData, code: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="VCHR123456"
                      data-testid="voucher-code-input"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Profile/Paket *
                    </label>
                    <select
                      required
                      value={formData.profile}
                      onChange={(e) => setFormData({...formData, profile: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Pilih Profile</option>
                      {packages.filter(pkg => pkg.service_type === 'hotspot').map((pkg) => (
                        <option key={pkg.id} value={pkg.name}>
                          {pkg.name} {pkg.synced_from_mikrotik ? '(Mikrotik)' : ''}
                        </option>
                      ))}
                    </select>
                    {packages.filter(pkg => pkg.service_type === 'hotspot').length === 0 && (
                      <p className="text-xs text-red-500 mt-1">
                        Belum ada profile. Gunakan tombol "Sync" di Generate Modal untuk mengambil profile dari Mikrotik.
                      </p>
                    )}
                  </div>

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
                      placeholder="user123"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="password123"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Time Limit (Jam, 0 = Unlimited)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.time_limit}
                      onChange={(e) => setFormData({...formData, time_limit: parseInt(e.target.value) || 0})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Data Limit (MB, 0 = Unlimited)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.data_limit}
                      onChange={(e) => setFormData({...formData, data_limit: parseInt(e.target.value) || 0})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Validity Period (Hari)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.validity_period}
                      onChange={(e) => setFormData({...formData, validity_period: parseInt(e.target.value)})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Harga
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({...formData, status: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="active">Active</option>
                      <option value="disabled">Disabled</option>
                    </select>
                  </div>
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
                    data-testid="save-voucher-button"
                  >
                    {editingVoucher ? 'Perbarui' : 'Simpan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Generate Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Generate Voucher</h2>
              
              <form onSubmit={handleGenerateSubmit} className="space-y-4">
                {/* Device Selection and Sync */}
                {devices.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mikrotik Device (untuk sync profile)
                    </label>
                    <div className="flex space-x-2">
                      <select
                        value={selectedDevice}
                        onChange={(e) => {
                          setSelectedDevice(e.target.value);
                          fetchMikrotikProfiles(e.target.value);
                        }}
                        className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Pilih Device</option>
                        {devices.map((device) => (
                          <option key={device.id} value={device.id}>
                            {device.name} - {device.ip_address}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => syncProfilesFromMikrotik(selectedDevice)}
                        disabled={!selectedDevice || syncingProfiles}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                        title="Sync profile dari Mikrotik ke web"
                      >
                        <RefreshCw className={`h-4 w-4 ${syncingProfiles ? 'animate-spin' : ''}`} />
                        <span>Sync</span>
                      </button>
                    </div>
                    {mikrotikProfiles.length > 0 && (
                      <p className="text-xs text-gray-500 mt-1">
                        {mikrotikProfiles.length} profile ditemukan di Mikrotik
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Profile/Paket *
                  </label>
                  <select
                    required
                    value={generateForm.profile}
                    onChange={(e) => setGenerateForm({...generateForm, profile: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Pilih Profile</option>
                    {packages.filter(pkg => pkg.service_type === 'hotspot').map((pkg) => (
                      <option key={pkg.id} value={pkg.name}>
                        {pkg.name} {pkg.synced_from_mikrotik ? '(Mikrotik)' : ''}
                      </option>
                    ))}
                  </select>
                  {packages.filter(pkg => pkg.service_type === 'hotspot').length === 0 && (
                    <p className="text-xs text-red-500 mt-1">
                      Belum ada profile. Klik "Sync" untuk mengambil profile dari Mikrotik.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Jumlah Voucher (Max: 1000)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="1000"
                    value={generateForm.quantity}
                    onChange={(e) => setGenerateForm({...generateForm, quantity: parseInt(e.target.value)})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    data-testid="generate-quantity-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Prefix
                  </label>
                  <input
                    type="text"
                    value={generateForm.prefix}
                    onChange={(e) => setGenerateForm({...generateForm, prefix: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="USER"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Comment/Batch ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={generateForm.batch_comment}
                    onChange={(e) => setGenerateForm({...generateForm, batch_comment: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Contoh: Batch Januari 2025, Promo Lebaran, dll"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Comment ini akan digunakan sebagai identifier batch untuk memudahkan pencarian voucher di Mikrotik
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Time Limit (Jam)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={generateForm.time_limit}
                      onChange={(e) => setGenerateForm({...generateForm, time_limit: parseInt(e.target.value) || 0})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Data Limit (MB)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={generateForm.data_limit}
                      onChange={(e) => setGenerateForm({...generateForm, data_limit: parseInt(e.target.value) || 0})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Validity (Hari)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={generateForm.validity_period}
                      onChange={(e) => setGenerateForm({...generateForm, validity_period: parseInt(e.target.value)})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Harga
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={generateForm.price}
                      onChange={(e) => setGenerateForm({...generateForm, price: parseFloat(e.target.value) || 0})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex space-x-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowGenerateModal(false)}
                    className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                    data-testid="generate-vouchers-confirm"
                  >
                    Generate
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

export default VoucherManagement;