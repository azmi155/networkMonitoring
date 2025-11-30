import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  FileText, 
  CreditCard, 
  DollarSign,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  Download,
  RefreshCw,
  User,
  Phone,
  Mail
} from 'lucide-react';
import { format } from 'date-fns';

function InvoiceManagement() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending'); // pending, paid, overdue, all
  const [searchTerm, setSearchTerm] = useState('');
  const [filterService, setFilterService] = useState('all');

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/clients');
      if (response.data && Array.isArray(response.data)) {
        setClients(response.data);
      } else {
        setClients([]);
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      toast.error('Gagal mengambil data client');
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBill = async (clientId, clientName) => {
    try {
      console.log('handleBill called with clientId:', clientId, 'clientName:', clientName);
      if (!clientId) {
        toast.error('Client ID tidak valid');
        return;
      }
      if (!window.confirm(`Apakah Anda yakin ingin membuat tagihan bulanan untuk ${clientName}?`)) {
        return;
      }
      console.log('Making request to:', `/api/clients/${clientId}/bill`);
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
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || 'Gagal membuat tagihan';
      toast.error(errorMessage);
    }
  };

  const handleMarkPaid = async (clientId, clientName) => {
    try {
      console.log('handleMarkPaid called with clientId:', clientId, 'clientName:', clientName);
      if (!clientId) {
        toast.error('Client ID tidak valid');
        return;
      }
      if (!window.confirm(`Apakah Anda yakin ingin menandai pembayaran ${clientName} sebagai lunas?`)) {
        return;
      }
      console.log('Making request to:', `/api/clients/${clientId}/mark-paid`);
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
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || 'Gagal menandai pembayaran';
      toast.error(errorMessage);
    }
  };

  const handleSendWhatsApp = (client) => {
    try {
      if (!client || !client.phone) {
        toast.error('Nomor telepon client belum diisi');
        return;
      }
      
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
          message += `• Jatuh Tempo: ${client.next_due}\n`;
        }
      }
      
      message += `\nMohon untuk melakukan pembayaran sebelum jatuh tempo agar layanan tidak terganggu.\n\n`;
      message += `Terima kasih atas kepercayaan Anda menggunakan layanan kami.`;
      
      const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
      toast.success('Membuka WhatsApp...');
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      toast.error('Gagal membuka WhatsApp');
    }
  };

  // Filter clients based on payment status
  const getFilteredClients = () => {
    let filtered = clients;

    // Filter by payment status
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    switch (activeTab) {
      case 'pending':
        // Clients without next_due or without last_payment
        filtered = filtered.filter(client => {
          const hasNextDue = client.next_due;
          const hasLastPayment = client.last_payment;
          return !hasNextDue || (!hasLastPayment && hasNextDue);
        });
        break;
      case 'overdue':
        // Clients with next_due that has passed
        filtered = filtered.filter(client => {
          if (!client.next_due) return false;
          try {
            const dueDate = new Date(client.next_due);
            dueDate.setHours(0, 0, 0, 0);
            return dueDate < today;
          } catch (e) {
            return false;
          }
        });
        break;
      case 'paid':
        // Clients with payment status = 'paid'
        filtered = filtered.filter(client => {
          const paymentStatus = getPaymentStatus(client);
          return paymentStatus.status === 'paid';
        });
        break;
      case 'all':
      default:
        // All clients
        break;
    }

    // Filter by service type
    if (filterService !== 'all') {
      filtered = filtered.filter(client => client.service_type === filterService);
    }

    // Filter by search term
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(client => {
        const name = (client.name || '').toLowerCase();
        const username = (client.username || '').toLowerCase();
        const phone = (client.phone || '').toLowerCase();
        return name.includes(searchLower) || username.includes(searchLower) || phone.includes(searchLower);
      });
    }

    return filtered;
  };

  const getPaymentStatus = (client) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // If client has last_payment, check if it covers the current billing period
    if (client.last_payment) {
      try {
        const lastPayment = new Date(client.last_payment);
        lastPayment.setHours(0, 0, 0, 0);
        
        if (client.next_due) {
          const dueDate = new Date(client.next_due);
          dueDate.setHours(0, 0, 0, 0);
          
          // After mark-paid: last_payment = now, next_due = now + 30 days
          // So if last_payment exists and next_due is in the future, it's paid
          if (dueDate > today) {
            // next_due is in the future, check if payment is recent enough
            const daysBetween = Math.ceil((dueDate - lastPayment) / (1000 * 60 * 60 * 24));
            // Payment is valid if it's within 30 days before due date (normal billing cycle)
            if (daysBetween >= 0 && daysBetween <= 30) {
              return { status: 'paid', label: 'Lunas', color: 'bg-green-100 text-green-800' };
            }
          } else {
            // next_due has passed (overdue), check if payment was made after due date
            if (lastPayment >= dueDate) {
              return { status: 'paid', label: 'Lunas', color: 'bg-green-100 text-green-800' };
            }
          }
        } else {
          // Has payment but no next_due - consider paid if payment is recent (within 60 days)
          const daysSincePayment = Math.ceil((today - lastPayment) / (1000 * 60 * 60 * 24));
          if (daysSincePayment <= 60) {
            return { status: 'paid', label: 'Lunas', color: 'bg-green-100 text-green-800' };
          }
        }
      } catch (e) {
        console.error('Error parsing payment dates:', e);
      }
    }

    if (!client.next_due) {
      return { status: 'no-bill', label: 'Belum Ditagih', color: 'bg-gray-100 text-gray-800' };
    }

    try {
      const dueDate = new Date(client.next_due);
      dueDate.setHours(0, 0, 0, 0);
      const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

      if (daysUntilDue < 0) {
        return { status: 'overdue', label: `Terlambat ${Math.abs(daysUntilDue)} hari`, color: 'bg-red-100 text-red-800' };
      } else if (daysUntilDue === 0) {
        return { status: 'due-today', label: 'Jatuh Tempo Hari Ini', color: 'bg-yellow-100 text-yellow-800' };
      } else if (daysUntilDue <= 7) {
        return { status: 'due-soon', label: `${daysUntilDue} hari lagi`, color: 'bg-orange-100 text-orange-800' };
      } else {
        return { status: 'pending', label: `${daysUntilDue} hari lagi`, color: 'bg-blue-100 text-blue-800' };
      }
    } catch (e) {
      return { status: 'unknown', label: 'Tidak diketahui', color: 'bg-gray-100 text-gray-800' };
    }
  };

  const getStatistics = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const stats = {
      total: clients.length,
      pending: 0,
      overdue: 0,
      paid: 0,
      totalRevenue: 0,
      pendingRevenue: 0
    };

    clients.forEach(client => {
      const paymentStatus = getPaymentStatus(client);
      
      if (paymentStatus.status === 'overdue' || paymentStatus.status === 'due-today') {
        stats.overdue++;
        stats.pendingRevenue += client.monthly_fee || 0;
      } else if (paymentStatus.status === 'paid') {
        stats.paid++;
        stats.totalRevenue += client.monthly_fee || 0;
      } else {
        stats.pending++;
        if (client.next_due) {
          stats.pendingRevenue += client.monthly_fee || 0;
        }
      }
    });

    return stats;
  };

  const statistics = getStatistics();
  const filteredClients = getFilteredClients();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manajemen Tagihan</h1>
          <p className="text-gray-600 mt-2">Kelola tagihan dan pembayaran client</p>
        </div>
        <button
          onClick={fetchClients}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <RefreshCw className="h-5 w-5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-full">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Client</p>
              <p className="text-2xl font-bold text-gray-900">{statistics.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-full">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Sudah Dibayar</p>
              <p className="text-2xl font-bold text-green-600">{statistics.paid}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-yellow-100 rounded-full">
              <AlertCircle className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Belum Lunas</p>
              <p className="text-2xl font-bold text-yellow-600">{statistics.pending + statistics.overdue}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-red-100 rounded-full">
              <XCircle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Terlambat</p>
              <p className="text-2xl font-bold text-red-600">{statistics.overdue}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-100 rounded-full">
              <DollarSign className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Piutang</p>
              <p className="text-2xl font-bold text-orange-600">
                Rp {statistics.pendingRevenue.toLocaleString('id-ID')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('pending')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'pending'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Belum Ditagih ({clients.filter(c => !c.next_due || !c.last_payment).length})
            </button>
            <button
              onClick={() => setActiveTab('overdue')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'overdue'
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Terlambat ({statistics.overdue})
            </button>
            <button
              onClick={() => setActiveTab('paid')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'paid'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Sudah Dibayar ({statistics.paid})
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'all'
                  ? 'border-gray-500 text-gray-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Semua ({statistics.total})
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari client (nama, username, telepon)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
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
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Paket & Service
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tagihan
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status Pembayaran
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Jatuh Tempo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pembayaran Terakhir
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Diterima Oleh
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">
                      {searchTerm || filterService !== 'all'
                        ? 'Tidak ada client yang sesuai dengan filter'
                        : 'Tidak ada data'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => {
                  // Ensure clientId is a string
                  let clientId = client.id;
                  if (!clientId && client._id) {
                    clientId = String(client._id);
                  }
                  if (!clientId) {
                    console.error('Client ID not found:', client);
                    clientId = `client-${Math.random()}`;
                  }
                  const paymentStatus = getPaymentStatus(client);
                  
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
                            {client.phone && (
                              <div className="text-xs text-gray-400 flex items-center space-x-1 mt-1">
                                <Phone className="h-3 w-3" />
                                <span>{client.phone}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">{client.package_name}</div>
                          <div className="text-gray-500 capitalize">{client.service_type}</div>
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          Rp {((client.monthly_fee || 0)).toLocaleString('id-ID')}
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${paymentStatus.color}`}>
                          {paymentStatus.label}
                        </span>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {client.next_due ? (
                            format(new Date(client.next_due), 'dd/MM/yyyy')
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {client.last_payment ? (
                            <>
                              <div>{format(new Date(client.last_payment), 'dd/MM/yyyy')}</div>
                              {client.paid_at && (
                                <div className="text-xs text-gray-500">
                                  {format(new Date(client.paid_at), 'HH:mm')}
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-gray-400">Belum pernah</span>
                          )}
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">
                          {client.paid_by ? (
                            <>
                              <div className="flex items-center space-x-1">
                                <CheckCircle className="h-3 w-3 text-green-600" />
                                <span className="font-medium text-gray-900">{client.paid_by}</span>
                              </div>
                              {client.paid_at && (
                                <div className="text-xs text-gray-500 mt-1">
                                  {format(new Date(client.paid_at), 'dd/MM/yyyy HH:mm')}
                                </div>
                              )}
                            </>
                          ) : client.billed_by ? (
                            <>
                              <div className="flex items-center space-x-1">
                                <FileText className="h-3 w-3 text-orange-600" />
                                <span className="text-gray-600 text-xs">Ditagih oleh:</span>
                              </div>
                              <div className="font-medium text-gray-900 ml-4">{client.billed_by}</div>
                              {client.billed_at && (
                                <div className="text-xs text-gray-500 mt-1 ml-4">
                                  {format(new Date(client.billed_at), 'dd/MM/yyyy HH:mm')}
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-gray-400 text-xs">-</span>
                          )}
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {!client.next_due && (
                            <button
                              onClick={() => handleBill(clientId, client.name)}
                              className="text-orange-600 hover:text-orange-800 transition-colors p-1 rounded hover:bg-orange-50"
                              title="Buat tagihan"
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                          )}
                          {paymentStatus.status !== 'paid' && client.next_due && (
                            <button
                              onClick={() => handleMarkPaid(clientId, client.name)}
                              className="text-green-600 hover:text-green-800 transition-colors p-1 rounded hover:bg-green-50"
                              title="Tandai sebagai lunas"
                            >
                              <CreditCard className="h-4 w-4" />
                            </button>
                          )}
                          {client.phone && (
                            <button
                              onClick={() => handleSendWhatsApp(client)}
                              className="text-green-600 hover:text-green-800 transition-colors p-1 rounded hover:bg-green-50"
                              title="Kirim via WhatsApp"
                            >
                              <svg 
                                className="h-4 w-4" 
                                fill="currentColor" 
                                viewBox="0 0 24 24"
                              >
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default InvoiceManagement;

