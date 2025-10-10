import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Monitor, 
  Router, 
  Users, 
  AlertTriangle, 
  TrendingUp,
  Activity,
  Wifi,
  WifiOff,
  Clock,
  DollarSign
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Calendar from './Calendar';

function Dashboard() {
  const [overview, setOverview] = useState({
    total_devices: 0,
    online_devices: 0,
    offline_devices: 0,
    total_clients: 0,
    active_clients: 0,
    realtime_active_clients: 0,
    hotspot_active: 0,
    pppoe_active: 0
  });
  const [loading, setLoading] = useState(true);
  const [recentDevices, setRecentDevices] = useState([]);
  const [recentClients, setRecentClients] = useState([]);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Mock data for charts
  const networkTrafficData = [
    { time: '00:00', incoming: 45, outgoing: 32 },
    { time: '04:00', incoming: 52, outgoing: 28 },
    { time: '08:00', incoming: 78, outgoing: 45 },
    { time: '12:00', incoming: 95, outgoing: 67 },
    { time: '16:00', incoming: 88, outgoing: 72 },
    { time: '20:00', incoming: 65, outgoing: 48 },
  ];

  const deviceStatusData = [
    { name: 'Online', value: overview.online_devices, color: '#10b981' },
    { name: 'Offline', value: overview.offline_devices, color: '#ef4444' },
  ];

  const clientStatusData = [
    { name: 'Aktif', value: overview.active_clients, color: '#3b82f6' },
    { name: 'Tidak Aktif', value: overview.total_clients - overview.active_clients, color: '#94a3b8' },
  ];

  useEffect(() => {
    fetchOverviewData();
    fetchRecentData();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      if (autoRefresh) {
        fetchOverviewData();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const fetchOverviewData = async () => {
    try {
      const response = await axios.get('/api/monitoring/overview');
      setOverview(response.data);
    } catch (error) {
      console.error('Error fetching overview data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentData = async () => {
    try {
      const [devicesResponse, clientsResponse] = await Promise.all([
        axios.get('/api/devices'),
        axios.get('/api/clients')
      ]);
      
      setRecentDevices(devicesResponse.data.slice(0, 5));
      setRecentClients(clientsResponse.data.slice(0, 5));
    } catch (error) {
      console.error('Error fetching recent data:', error);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, change, subtitle }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
          {change && (
            <div className="flex items-center mt-2">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600 font-medium">{change}</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-full ${color}`}>
          <Icon className="h-8 w-8 text-white" />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="dashboard">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard Monitoring</h1>
        <p className="text-gray-600">Selamat datang di sistem monitoring jaringan Mikrotik & OLT</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Perangkat"
          value={overview.total_devices}
          icon={Router}
          color="bg-blue-500"
          change="+2 bulan ini"
          data-testid="total-devices-card"
        />
        <StatCard
          title="Perangkat Online"
          value={overview.online_devices}
          icon={Wifi}
          color="bg-green-500"
          subtitle={`${overview.offline_devices} offline`}
          data-testid="online-devices-card"
        />
        <StatCard
          title="Total Client"
          value={overview.total_clients}
          icon={Users}
          color="bg-purple-500"
          change="+12 minggu ini"
          data-testid="total-clients-card"
        />
        <StatCard
          title="Client Aktif (Real-time)"
          value={overview.realtime_active_clients || 0}
          icon={Activity}
          color="bg-orange-500"
          subtitle={
            <div className="text-xs mt-1">
              <span className="text-green-600">🔥 Hotspot: {overview.hotspot_active || 0}</span>
              <span className="mx-2">|</span>
              <span className="text-blue-600">🌐 PPPoE: {overview.pppoe_active || 0}</span>
            </div>
          }
          data-testid="active-clients-card"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Network Traffic Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Traffic Jaringan</h3>
            <div className="flex space-x-4 text-sm">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                <span className="text-gray-600">Incoming</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                <span className="text-gray-600">Outgoing</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={networkTrafficData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Area type="monotone" dataKey="incoming" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
              <Area type="monotone" dataKey="outgoing" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Device Status Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Status Perangkat</h3>
          <div className="flex items-center justify-center">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={deviceStatusData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {deviceStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Calendar and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-1">
          <Calendar />
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Devices */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Perangkat Terbaru</h3>
          <div className="space-y-4">
            {recentDevices.length > 0 ? (
              recentDevices.map((device) => (
                <div key={device.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-full ${device.device_type === 'mikrotik' ? 'bg-blue-100' : 'bg-green-100'}`}>
                      <Router className={`h-4 w-4 ${device.device_type === 'mikrotik' ? 'text-blue-600' : 'text-green-600'}`} />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{device.name}</p>
                      <p className="text-sm text-gray-500">{device.ip_address}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      device.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {device.status === 'active' ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">Belum ada perangkat</p>
            )}
          </div>
        </div>

        {/* Recent Clients */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Client Terbaru</h3>
          <div className="space-y-4">
            {recentClients.length > 0 ? (
              recentClients.map((client) => (
                <div key={client.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-full bg-purple-100">
                      <Users className="h-4 w-4 text-purple-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{client.name}</p>
                      <p className="text-sm text-gray-500">{client.service_type} - {client.package_name}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      client.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {client.status === 'active' ? 'Aktif' : 'Suspended'}
                    </span>
                    <span className="text-sm text-gray-500">Rp {client.monthly_fee?.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">Belum ada client</p>
            )}
          </div>
        </div>
        </div>
      </div>

      {/* Alert Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Alert & Notifikasi</h3>
          <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
            Lihat Semua
          </button>
        </div>
        <div className="space-y-3">
          <div className="flex items-center p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded-r-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-600 mr-3" />
            <div className="flex-1">
              <p className="text-sm font-medium text-yellow-800">Bandwidth usage tinggi pada Router-01</p>
              <p className="text-xs text-yellow-600">5 menit yang lalu</p>
            </div>
          </div>
          <div className="flex items-center p-3 bg-red-50 border-l-4 border-red-400 rounded-r-lg">
            <WifiOff className="h-5 w-5 text-red-600 mr-3" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">OLT-Main kehilangan koneksi</p>
              <p className="text-xs text-red-600">12 menit yang lalu</p>
            </div>
          </div>
          <div className="flex items-center p-3 bg-blue-50 border-l-4 border-blue-400 rounded-r-lg">
            <Clock className="h-5 w-5 text-blue-600 mr-3" />
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-800">Maintenance terjadwal untuk Router-02</p>
              <p className="text-xs text-blue-600">Besok, 14:00 WIB</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;