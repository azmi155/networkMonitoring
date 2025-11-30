import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  Wifi,
  User,
  Search,
  Filter,
  DollarSign,
  Calendar,
  Activity,
  Phone,
  Mail,
  RefreshCw,
  CheckCircle,
  XCircle,
  MessageCircle,
  Download,
  FileText,
  CreditCard
} from 'lucide-react';
import { format } from 'date-fns';

function ClientManagement() {
  const [clients, setClients] = useState([]);
  const [packages, setPackages] = useState([]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterService, setFilterService] = useState('all');

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    service_type: 'hotspot',
    package_name: '',
    monthly_fee: 0,
    status: 'active',
    ip_address: '',
    mac_address: '',
    phone: '',
    email: '',
    address: '',
    device_id: '',
    pppoe_profile: '',
    queue_profile: '',
    password: ''
  });

  const [pppoeUsers, setPppoeUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [queueProfiles, setQueueProfiles] = useState([]);
  const [loadingQueueProfiles, setLoadingQueueProfiles] = useState(false);

  useEffect(() => {
    fetchClients();
    fetchPackages();
    fetchDevices();
  }, []);

  const fetchClients = async () => {
    try {
      const response = await axios.get('/api/clients');
      if (response.data && Array.isArray(response.data)) {
        setClients(response.data);
      } else {
        console.error('Invalid response data:', response.data);
        setClients([]);
        toast.error('Format data client tidak valid');
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      setClients([]);
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || 'Gagal mengambil data client';
      toast.error(errorMessage);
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

  const fetchDevices = async () => {
    try {
      const response = await axios.get('/api/devices');
      const mikrotikDevices = response.data.filter(d => d.device_type === 'mikrotik');
      setDevices(mikrotikDevices);
    } catch (error) {
      console.error('Error fetching devices:', error);
    }
  };

  const fetchPppoeUsers = async (deviceId) => {
    if (!deviceId) {
      setPppoeUsers([]);
      return;
    }
    
    setLoadingUsers(true);
    try {
      const response = await axios.get(`/api/mikrotik/${deviceId}/pppoe/secrets?limit=1000`);
      setPppoeUsers(response.data.secrets || []);
    } catch (error) {
      console.error('Error fetching PPPoE users:', error);
      setPppoeUsers([]);
      toast.error('Gagal mengambil user PPPoE dari Mikrotik');
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchQueueProfiles = async (deviceId) => {
    if (!deviceId) {
      setQueueProfiles([]);
      return;
    }
    
    setLoadingQueueProfiles(true);
    try {
      // Get all queues including parents and children
      const response = await axios.get(`/api/mikrotik/${deviceId}/queue/simple`, {
        params: { include_parents: true }
      });
      const profiles = [];
      
      console.log('Queue response:', response.data); // Debug log
      console.log('Total children:', response.data?.total_children || 0);
      console.log('Total parents:', response.data?.total_parents || 0);
      
      // SIMPLIFIED: Use all_queues if available (simplest approach)
      if (response.data && response.data.all_queues && Array.isArray(response.data.all_queues)) {
        console.log('Using all_queues:', response.data.all_queues.length); // Debug log
        response.data.all_queues.forEach(queue => {
          if (queue.name && !profiles.find(p => p.name === queue.name)) {
            profiles.push({
              name: queue.name,
              type: queue.parent ? 'child' : 'parent',
              parent: queue.parent || '',
              id: queue.id
            });
          }
        });
      }
      
      // Fallback: Get all children queues
      if (profiles.length === 0 && response.data && response.data.children && Array.isArray(response.data.children)) {
        console.log('Fallback: Found children:', response.data.children.length); // Debug log
        response.data.children.forEach(child => {
          if (child.name && !profiles.find(p => p.name === child.name)) {
            profiles.push({
              name: child.name,
              type: 'child',
              parent: child.parent || '',
              id: child.id
            });
          }
        });
      }
      
      // Fallback: Get all parent queues
      if (profiles.length === 0 && response.data && response.data.parents && Array.isArray(response.data.parents)) {
        console.log('Fallback: Found parents:', response.data.parents.length); // Debug log
        response.data.parents.forEach(parent => {
          if (parent.name && !profiles.find(p => p.name === parent.name)) {
            profiles.push({
              name: parent.name,
              type: 'parent',
              children_count: parent.children ? parent.children.length : 0,
              id: parent.id
            });
          }
        });
      }
      
      // Fallback: check children_by_parent if children array is empty
      if (profiles.length === 0 && response.data && response.data.children_by_parent) {
        console.log('Using children_by_parent fallback'); // Debug log
        Object.keys(response.data.children_by_parent).forEach(parentName => {
          const children = response.data.children_by_parent[parentName];
          if (Array.isArray(children) && children.length > 0) {
            children.forEach(child => {
              const queueName = child.name || child.target || `Queue-${child.id || 'unknown'}`;
              if (!profiles.find(p => p.name === queueName)) {
                profiles.push({
                  name: queueName,
                  type: 'child',
                  parent: child.parent || parentName,
                  id: child.id
                });
              }
            });
          }
        });
      }
      
      console.log('Queue profiles found:', profiles.length, profiles); // Debug log
      setQueueProfiles(profiles);
      
      if (profiles.length === 0) {
        console.warn('No queue profiles found. Full response:', JSON.stringify(response.data, null, 2));
        // Don't show error if there are simply no queues configured
        if (response.data && (response.data.total_children > 0 || response.data.total_parents > 0)) {
          toast.error('Tidak ada queue profile ditemukan di Mikrotik (data ada tapi tidak bisa diparse)');
        } else {
          toast.warning('Tidak ada queue profile dikonfigurasi di Mikrotik');
        }
      } else {
        console.log(`Successfully loaded ${profiles.length} queue profiles`);
      }
    } catch (error) {
      console.error('Error fetching Queue profiles:', error);
      console.error('Error details:', error.response?.data); // Debug log
      setQueueProfiles([]);
      toast.error('Gagal mengambil Queue profiles dari Mikrotik: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoadingQueueProfiles(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingClient) {
        const clientId = editingClient.id || editingClient._id;
        if (!clientId) {
          toast.error('ID client tidak ditemukan');
          return;
        }
        await axios.put(`/api/clients/${clientId}`, formData);
        toast.success('Client berhasil diperbarui!');
      } else {
        await axios.post('/api/clients', formData);
        toast.success('Client berhasil ditambahkan!');
      }
      
      setShowModal(false);
      setEditingClient(null);
      resetForm();
      setPppoeUsers([]);
      fetchClients();
    } catch (error) {
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || 'Gagal menyimpan client';
      toast.error(errorMessage);
      console.error('Error saving client:', error);
    }
  };

  const handleEdit = (client) => {
    try {
      const clientId = client.id || client._id;
      setEditingClient({ ...client, id: clientId });
      setFormData({
        name: client.name || '',
        username: client.username || '',
        service_type: client.service_type || 'hotspot',
        package_name: client.package_name || '',
        monthly_fee: client.monthly_fee || 0,
        status: client.status || 'active',
        ip_address: client.ip_address || '',
        mac_address: client.mac_address || '',
        phone: client.phone || '',
        email: client.email || '',
        address: client.address || '',
        device_id: client.device_id || '',
        pppoe_profile: client.pppoe_profile || '',
        queue_profile: client.queue_profile || '',
        password: ''
      });
      setShowModal(true);
      
      // Load PPPoE users if device_id exists and service is PPPoE
      if (client.device_id && client.service_type === 'pppoe') {
        fetchPppoeUsers(client.device_id);
      }
      
      // Load queue profiles if device_id exists
      if (client.device_id) {
        fetchQueueProfiles(client.device_id);
      }
    } catch (error) {
      console.error('Error editing client:', error);
      toast.error('Gagal memuat data client untuk diedit');
    }
  };

  const handleDelete = async (clientId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus client ini?')) {
      try {
        const response = await axios.delete(`/api/clients/${clientId}`);
        if (response.data.success !== false) {
          toast.success('Client berhasil dihapus!');
        } else {
          toast.error(response.data.message || 'Gagal menghapus client');
        }
        fetchClients();
      } catch (error) {
        const errorMessage = error.response?.data?.detail || error.response?.data?.message || 'Gagal menghapus client';
        toast.error(errorMessage);
        console.error('Error deleting client:', error);
      }
    }
  };

  const handlePackageSelect = (packageName) => {
    const selectedPackage = packages.find(pkg => pkg.name === packageName);
    if (selectedPackage) {
      setFormData({
        ...formData,
        package_name: packageName,
        monthly_fee: selectedPackage.monthly_fee,
        service_type: selectedPackage.service_type,
        pppoe_profile: selectedPackage.name // Use package name as profile
      });
    }
  };

  const handleSyncPPPoE = async (clientId) => {
    try {
      if (!clientId) {
        toast.error('Client ID tidak valid');
        return;
      }
      console.log('Syncing PPPoE for client:', clientId);
      const response = await axios.post(`/api/clients/${clientId}/sync-pppoe`);
      if (response.data.success) {
        toast.success(response.data.message || 'Client berhasil disinkronkan ke PPPoE');
        fetchClients();
      } else {
        toast.error(response.data.message || 'Gagal menyinkronkan client');
      }
    } catch (error) {
      console.error('Error syncing PPPoE:', error);
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || 'Gagal menyinkronkan client';
      toast.error(errorMessage);
    }
  };

  const handleSyncBytes = async (clientId) => {
    try {
      if (!clientId) {
        toast.error('Client ID tidak valid');
        return;
      }
      console.log('Syncing bytes for client:', clientId);
      const response = await axios.post(`/api/clients/${clientId}/sync-bytes`);
      if (response.data.success) {
        toast.success(response.data.message || 'Byte usage berhasil disinkronkan');
        fetchClients();
      } else {
        toast.error(response.data.message || 'Gagal menyinkronkan byte usage');
      }
    } catch (error) {
      console.error('Error syncing bytes:', error);
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || 'Gagal menyinkronkan byte usage';
      toast.error(errorMessage);
    }
  };

  const handleBill = async (clientId) => {
    try {
      console.log('handleBill called with clientId:', clientId);
      if (!clientId) {
        toast.error('Client ID tidak valid');
        return;
      }
      if (!window.confirm('Apakah Anda yakin ingin membuat tagihan bulanan untuk client ini?')) {
        return;
      }
      console.log('Generating bill for client:', clientId);
      const response = await axios.post(`/api/clients/${clientId}/bill`);
      console.log('Bill response:', response.data);
      if (response.data.success) {
        toast.success(response.data.message || 'Tagihan bulanan berhasil dibuat');
        fetchClients();
      } else {
        toast.error(response.data.message || 'Gagal membuat tagihan');
      }
    } catch (error) {
      console.error('Error generating bill:', error);
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || 'Gagal membuat tagihan';
      toast.error(errorMessage);
    }
  };

  const handleMarkPaid = async (clientId) => {
    try {
      console.log('handleMarkPaid called with clientId:', clientId);
      if (!clientId) {
        toast.error('Client ID tidak valid');
        return;
      }
      if (!window.confirm('Apakah Anda yakin ingin menandai pembayaran client ini sebagai lunas?')) {
        return;
      }
      console.log('Marking client as paid:', clientId);
      const response = await axios.post(`/api/clients/${clientId}/mark-paid`);
      console.log('Mark paid response:', response.data);
      if (response.data.success) {
        toast.success(response.data.message || 'Pembayaran berhasil ditandai sebagai lunas');
        fetchClients();
      } else {
        toast.error(response.data.message || 'Gagal menandai pembayaran');
      }
    } catch (error) {
      console.error('Error marking as paid:', error);
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || 'Gagal menandai pembayaran';
      toast.error(errorMessage);
    }
  };

  const generateBillingMessage = (client) => {
    try {
      const today = new Date();
      let nextDue = null;
      let daysUntilDue = null;
      
      if (client.next_due) {
        try {
          nextDue = new Date(client.next_due);
          if (!isNaN(nextDue.getTime())) {
            daysUntilDue = Math.ceil((nextDue - today) / (1000 * 60 * 60 * 24));
          }
        } catch (e) {
          console.error('Error parsing next_due date:', e);
        }
      }
      
      let message = `*PEMBERITAHUAN TAGIHAN INTERNET*\n\n`;
      message += `Halo *${client.name || 'Pelanggan'}*,\n\n`;
      message += `Berikut adalah informasi tagihan internet Anda:\n\n`;
      message += `📋 *Detail Paket:*\n`;
      message += `• Nama: ${client.package_name || '-'}\n`;
      message += `• Service: ${client.service_type ? client.service_type.toUpperCase() : '-'}\n`;
      message += `• Username: ${client.username || '-'}\n\n`;
      
      message += `💰 *Tagihan:*\n`;
      const monthlyFee = client.monthly_fee || 0;
      message += `• Biaya Bulanan: Rp ${monthlyFee.toLocaleString('id-ID')}\n`;
      
      if (nextDue && !isNaN(nextDue.getTime())) {
        try {
          const formattedDate = format(nextDue, 'dd MMMM yyyy');
          if (daysUntilDue !== null) {
            if (daysUntilDue > 0) {
              message += `• Jatuh Tempo: ${formattedDate} (${daysUntilDue} hari lagi)\n`;
            } else if (daysUntilDue === 0) {
              message += `• Jatuh Tempo: ${formattedDate} (HARI INI)\n`;
            } else {
              message += `• Jatuh Tempo: ${formattedDate} (Terlambat ${Math.abs(daysUntilDue)} hari)\n`;
            }
          } else {
            message += `• Jatuh Tempo: ${formattedDate}\n`;
          }
        } catch (e) {
          console.error('Error formatting date:', e);
          message += `• Jatuh Tempo: ${client.next_due}\n`;
        }
      }
      
      const statusText = client.status === 'active' ? 'Aktif' : client.status === 'suspended' ? 'Ditangguhkan' : 'Nonaktif';
      message += `\n📞 *Status:* ${statusText}\n\n`;
      
      if (client.address) {
        message += `📍 Alamat: ${client.address}\n\n`;
      }
      
      message += `Mohon untuk melakukan pembayaran sebelum jatuh tempo agar layanan tidak terganggu.\n\n`;
      message += `Terima kasih atas kepercayaan Anda menggunakan layanan kami.\n\n`;
      message += `_Pesan ini dikirim otomatis dari sistem billing._`;
      
      return encodeURIComponent(message);
    } catch (error) {
      console.error('Error generating billing message:', error);
      toast.error('Gagal membuat pesan penagihan');
      return '';
    }
  };

  const handleSendWhatsApp = (client) => {
    try {
      if (!client || !client.phone) {
        toast.error('Nomor telepon client belum diisi');
        return;
      }
      
      // Format nomor telepon (hapus karakter non-digit, pastikan dimulai dengan 62 untuk Indonesia)
      let phoneNumber = String(client.phone).replace(/\D/g, '');
      if (!phoneNumber || phoneNumber.length === 0) {
        toast.error('Nomor telepon tidak valid');
        return;
      }
      
      if (phoneNumber.startsWith('0')) {
        phoneNumber = '62' + phoneNumber.substring(1);
      } else if (!phoneNumber.startsWith('62')) {
        phoneNumber = '62' + phoneNumber;
      }
      
      const message = generateBillingMessage(client);
      if (!message) {
        return;
      }
      
      const whatsappUrl = `https://wa.me/${phoneNumber}?text=${message}`;
      
      window.open(whatsappUrl, '_blank');
      toast.success('Membuka WhatsApp...');
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      toast.error('Gagal membuka WhatsApp');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      username: '',
      service_type: 'hotspot',
      package_name: '',
      monthly_fee: 0,
      status: 'active',
      ip_address: '',
      mac_address: '',
      phone: '',
      email: '',
      address: '',
      device_id: '',
      pppoe_profile: '',
      queue_profile: '',
      password: ''
    });
    setQueueProfiles([]);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'suspended':
        return 'bg-yellow-100 text-yellow-800';
      case 'disabled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getServiceIcon = (serviceType) => {
    return serviceType === 'hotspot' ? Wifi : Activity;
  };

  // Filter clients
  const filteredClients = clients.filter(client => {
    try {
      const name = (client.name || '').toLowerCase();
      const username = (client.username || '').toLowerCase();
      const ipAddress = (client.ip_address || '').toLowerCase();
      const searchLower = searchTerm.toLowerCase();
      
      const matchesSearch = name.includes(searchLower) ||
                           username.includes(searchLower) ||
                           ipAddress.includes(searchLower);
      
      const matchesStatus = filterStatus === 'all' || (client.status || '') === filterStatus;
      const matchesService = filterService === 'all' || (client.service_type || '') === filterService;

      return matchesSearch && matchesStatus && matchesService;
    } catch (error) {
      console.error('Error filtering client:', error, client);
      return false;
    }
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="client-management">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manajemen Client</h1>
          <p className="text-gray-600 mt-2">Kelola client hotspot dan PPPoE</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingClient(null);
            setPppoeUsers([]);
            setShowModal(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          data-testid="add-client-button"
        >
          <Plus className="h-5 w-5" />
          <span>Tambah Client</span>
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-full">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Client</p>
              <p className="text-2xl font-bold text-gray-900">
                {(() => {
                  try {
                    return Array.isArray(clients) ? clients.length : 0;
                  } catch (error) {
                    console.error('Error counting clients:', error);
                    return 0;
                  }
                })()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-full">
              <Activity className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Client Aktif</p>
              <p className="text-2xl font-bold text-green-600">
                {(() => {
                  try {
                    return clients.filter(c => c && c.status === 'active').length;
                  } catch (error) {
                    console.error('Error counting active clients:', error);
                    return 0;
                  }
                })()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 rounded-full">
              <Wifi className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Hotspot</p>
              <p className="text-2xl font-bold text-purple-600">
                {(() => {
                  try {
                    return clients.filter(c => c && c.service_type === 'hotspot').length;
                  } catch (error) {
                    console.error('Error counting hotspot clients:', error);
                    return 0;
                  }
                })()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-100 rounded-full">
              <DollarSign className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Revenue/Bulan</p>
              <p className="text-2xl font-bold text-orange-600">
                Rp {(() => {
                  try {
                    return clients
                      .filter(c => c && c.status === 'active')
                      .reduce((sum, c) => sum + (Number(c.monthly_fee) || 0), 0)
                      .toLocaleString('id-ID');
                  } catch (error) {
                    console.error('Error calculating revenue:', error);
                    return '0';
                  }
                })()}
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
                placeholder="Cari client (nama, username, IP)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                data-testid="search-clients"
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
            <option value="suspended">Suspended</option>
            <option value="disabled">Disabled</option>
          </select>

          {/* Service Filter */}
          <select
            value={filterService}
            onChange={(e) => setFilterService(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Semua Service</option>
            <option value="hotspot">Hotspot</option>
            <option value="pppoe">PPPoE</option>
          </select>
        </div>
      </div>

      {/* Clients Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Service & Paket
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Network Info
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Billing
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data Usage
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
              {filteredClients.map((client) => {
                const ServiceIcon = getServiceIcon(client.service_type);
                const clientId = client.id || client._id || `client-${Math.random()}`;
                
                return (
                  <tr key={clientId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-blue-100 rounded-full">
                          <User className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{client.name}</div>
                          <div className="text-sm text-gray-500">@{client.username}</div>
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <ServiceIcon className="h-4 w-4 text-gray-500" />
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm font-medium text-gray-900 capitalize">{client.service_type}</span>
                            {client.service_type === 'pppoe' && (
                              client.pppoe_synced ? (
                                <CheckCircle className="h-3 w-3 text-green-500" title="Synced" />
                              ) : (
                                <XCircle className="h-3 w-3 text-yellow-500" title="Not Synced" />
                              )
                            )}
                          </div>
                          <div className="text-sm text-gray-500">{client.package_name}</div>
                          {client.pppoe_profile && (
                            <div className="text-xs text-gray-400">Profile: {client.pppoe_profile}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {client.ip_address && <div>IP: {client.ip_address}</div>}
                        {client.mac_address && <div className="text-gray-500">MAC: {client.mac_address}</div>}
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        <div className="font-medium text-gray-900">
                          Rp {(() => {
                            try {
                              const fee = Number(client.monthly_fee) || 0;
                              return fee.toLocaleString('id-ID');
                            } catch (error) {
                              console.error('Error formatting monthly fee:', error);
                              return '0';
                            }
                          })()}
                        </div>
                        {client.next_due && (() => {
                          try {
                            const dueDate = new Date(client.next_due);
                            if (!isNaN(dueDate.getTime())) {
                              return (
                                <div className="text-gray-500 text-xs">
                                  Jatuh tempo: {format(dueDate, 'dd/MM/yyyy')}
                                </div>
                              );
                            }
                          } catch (e) {
                            console.error('Error formatting next_due date:', e);
                          }
                          return (
                            <div className="text-gray-500 text-xs">
                              Jatuh tempo: {String(client.next_due)}
                            </div>
                          );
                        })()}
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        {(() => {
                          try {
                            // Ensure we have valid numbers, handle null/undefined
                            const bytesIn = Number(client.total_bytes_in) || 0;
                            const bytesOut = Number(client.total_bytes_out) || 0;
                            
                            // Check if bytes have never been synced (no last_byte_sync and both are 0)
                            const neverSynced = !client.last_byte_sync && bytesIn === 0 && bytesOut === 0;
                            
                            if (neverSynced) {
                              return (
                                <div className="text-gray-400 text-xs">
                                  <div>Belum di-sync</div>
                                  {client.device_id && (
                                    <div className="text-blue-500 text-xs mt-1 cursor-pointer hover:underline">
                                      Klik tombol sync untuk mengambil data
                                    </div>
                                  )}
                                  {!client.device_id && (
                                    <div className="text-gray-500 text-xs mt-1">
                                      Tambahkan device_id untuk sync
                                    </div>
                                  )}
                                </div>
                              );
                            }
                            
                            // Format bytes to readable format
                            const formatBytes = (bytes) => {
                              if (!bytes || bytes === 0) return '0 B';
                              const numBytes = Number(bytes);
                              if (isNaN(numBytes) || numBytes < 0) return '0 B';
                              const k = 1024;
                              const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
                              const i = Math.floor(Math.log(numBytes) / Math.log(k));
                              const value = parseFloat((numBytes / Math.pow(k, i)).toFixed(2));
                              return value + ' ' + sizes[i];
                            };
                            
                            const bytesInFormatted = formatBytes(bytesIn);
                            const bytesOutFormatted = formatBytes(bytesOut);
                            
                            return (
                              <div>
                                <div className="font-medium text-gray-900">
                                  <div className="flex items-center space-x-1">
                                    <span className="text-green-600">↓</span>
                                    <span>{bytesInFormatted}</span>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <span className="text-blue-600">↑</span>
                                    <span>{bytesOutFormatted}</span>
                                  </div>
                                </div>
                                {client.last_byte_sync && (
                                  <div className="text-xs text-gray-400 mt-1">
                                    Sync: {format(new Date(client.last_byte_sync), 'dd/MM/yyyy HH:mm')}
                                  </div>
                                )}
                              </div>
                            );
                          } catch (e) {
                            console.error('Error formatting byte usage:', e, client);
                            return (
                              <div className="text-gray-400 text-xs">
                                <div>Error memuat data</div>
                                {client.device_id && (
                                  <div className="text-blue-500 text-xs mt-1 cursor-pointer hover:underline">
                                    Coba sync ulang
                                  </div>
                                )}
                              </div>
                            );
                          }
                        })()}
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusColor(client.status)}`}>
                        {client.status}
                      </span>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2 flex-wrap">
                        {client.phone && (
                          <button
                            onClick={() => handleSendWhatsApp(client)}
                            className="text-green-600 hover:text-green-800 transition-colors"
                            title="Kirim pesan penagihan via WhatsApp"
                          >
                            <svg 
                              className="h-5 w-5" 
                              fill="currentColor" 
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                            </svg>
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleBill(clientId);
                          }}
                          className="text-orange-600 hover:text-orange-800 transition-colors p-1 rounded hover:bg-orange-50"
                          title="Buat tagihan bulanan"
                          type="button"
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleMarkPaid(clientId);
                          }}
                          className="text-green-600 hover:text-green-800 transition-colors p-1 rounded hover:bg-green-50"
                          title="Tandai pembayaran sebagai lunas"
                          type="button"
                        >
                          <CreditCard className="h-4 w-4" />
                        </button>
                        {client.device_id && (
                          <button
                            onClick={() => handleSyncBytes(clientId)}
                            className="text-blue-600 hover:text-blue-800 transition-colors"
                            title="Sync Byte Usage dari Mikrotik"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                        )}
                        {client.service_type === 'pppoe' && (
                          <button
                            onClick={() => handleSyncPPPoE(clientId)}
                            className={`hover:opacity-80 ${client.pppoe_synced ? 'text-green-600' : 'text-yellow-600'}`}
                            title={client.pppoe_synced ? 'Re-sync ke PPPoE' : 'Sync ke PPPoE'}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleEdit(client)}
                          className="text-blue-600 hover:text-blue-900"
                          data-testid={`edit-client-${clientId}`}
                          title="Edit client"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(clientId)}
                          className="text-red-600 hover:text-red-900"
                          data-testid={`delete-client-${clientId}`}
                          title="Hapus client"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredClients.length === 0 && (
          <div className="text-center py-12">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">
              {searchTerm || filterStatus !== 'all' || filterService !== 'all' 
                ? 'Tidak ada client yang sesuai dengan filter'
                : 'Belum ada client'
              }
            </p>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-screen overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">
                {editingClient ? 'Edit Client' : 'Tambah Client'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="John Doe"
                      data-testid="client-name-input"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Username *
                    </label>
                    {formData.service_type === 'pppoe' && formData.device_id ? (
                      <select
                        required
                        value={formData.username}
                        onChange={(e) => setFormData({...formData, username: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={loadingUsers}
                      >
                        <option value="">Pilih User PPPoE</option>
                        {pppoeUsers.map((user) => (
                          <option key={user.id} value={user.name}>
                            {user.name} {user.profile ? `(${user.profile})` : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        value={formData.username}
                        onChange={(e) => setFormData({...formData, username: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="johndoe"
                      />
                    )}
                    {formData.service_type === 'pppoe' && formData.device_id && loadingUsers && (
                      <p className="text-xs text-gray-500 mt-1">Memuat user PPPoE dari Mikrotik...</p>
                    )}
                    {formData.service_type === 'pppoe' && formData.device_id && !loadingUsers && pppoeUsers.length === 0 && (
                      <p className="text-xs text-yellow-600 mt-1">Tidak ada user PPPoE ditemukan di Mikrotik</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Paket *
                    </label>
                    <select
                      value={formData.package_name}
                      onChange={(e) => handlePackageSelect(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Pilih Paket</option>
                      {packages.map((pkg) => (
                        <option key={pkg.id} value={pkg.name}>
                          {pkg.name} - {pkg.service_type} - Rp {pkg.monthly_fee?.toLocaleString('id-ID')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status *
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({...formData, status: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="active">Aktif</option>
                      <option value="suspended">Suspended</option>
                      <option value="disabled">Disabled</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      IP Address
                    </label>
                    <input
                      type="text"
                      value={formData.ip_address}
                      onChange={(e) => setFormData({...formData, ip_address: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="192.168.1.100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      MAC Address
                    </label>
                    <input
                      type="text"
                      value={formData.mac_address}
                      onChange={(e) => setFormData({...formData, mac_address: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="aa:bb:cc:dd:ee:ff"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nomor Telepon
                    </label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="08123456789"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alamat
                  </label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Alamat lengkap client..."
                  />
                </div>

                {formData.service_type === 'pppoe' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Mikrotik Device *
                      </label>
                      <select
                        value={formData.device_id}
                        onChange={(e) => {
                          setFormData({...formData, device_id: e.target.value, username: '', pppoe_profile: '', queue_profile: ''});
                          fetchPppoeUsers(e.target.value);
                          fetchQueueProfiles(e.target.value);
                        }}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required={formData.service_type === 'pppoe'}
                      >
                        <option value="">Pilih Device Mikrotik</option>
                        {devices.map((device) => (
                          <option key={device.id} value={device.id}>
                            {device.name} - {device.ip_address}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        PPPoE Profile
                      </label>
                      <input
                        type="text"
                        value={formData.pppoe_profile}
                        onChange={(e) => setFormData({...formData, pppoe_profile: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Nama profile (default: package name)"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Profile akan menggunakan nama package jika tidak diisi
                      </p>
                    </div>

                    {formData.device_id && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Queue Profile (Simple Queue)
                        </label>
                        <select
                          value={formData.queue_profile}
                          onChange={(e) => setFormData({...formData, queue_profile: e.target.value})}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          disabled={loadingQueueProfiles}
                        >
                          <option value="">Pilih Queue Profile (Opsional)</option>
                          {queueProfiles.map((profile) => (
                            <option key={profile.name} value={profile.name}>
                              {profile.name} {profile.parent ? `(Parent: ${profile.parent})` : ''}
                            </option>
                          ))}
                        </select>
                        {loadingQueueProfiles && (
                          <p className="text-xs text-gray-500 mt-1">Memuat queue profiles...</p>
                        )}
                        {!loadingQueueProfiles && queueProfiles.length === 0 && formData.device_id && (
                          <p className="text-xs text-yellow-600 mt-1">Tidak ada queue profile ditemukan di Mikrotik</p>
                        )}
                      </div>
                    )}

                    {!editingClient && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Password PPPoE *
                        </label>
                        <input
                          type="password"
                          value={formData.password}
                          onChange={(e) => setFormData({...formData, password: e.target.value})}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Password untuk PPPoE"
                          required={formData.service_type === 'pppoe' && !editingClient}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Password untuk koneksi PPPoE di Mikrotik
                        </p>
                      </div>
                    )}
                  </>
                )}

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
                    data-testid="save-client-button"
                  >
                    {editingClient ? 'Perbarui' : 'Simpan'}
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

export default ClientManagement;