import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Wrench, 
  Clock,
  CheckCircle,
  AlertTriangle,
  Calendar,
  User,
  Router,
  Monitor,
  Filter,
  Search
} from 'lucide-react';
import { format } from 'date-fns';

function MaintenanceManagement() {
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    device_id: '',
    title: '',
    description: '',
    maintenance_type: 'preventive',
    status: 'planned',
    scheduled_date: '',
    technician: '',
    notes: ''
  });

  useEffect(() => {
    fetchMaintenanceLogs();
    fetchDevices();
  }, []);

  const fetchMaintenanceLogs = async () => {
    try {
      const response = await axios.get('/api/maintenance');
      setMaintenanceLogs(response.data);
    } catch (error) {
      toast.error('Gagal mengambil data maintenance');
    } finally {
      setLoading(false);
    }
  };

  const fetchDevices = async () => {
    try {
      const response = await axios.get('/api/devices');
      setDevices(response.data);
    } catch (error) {
      console.error('Error fetching devices:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const maintenanceData = {
        ...formData,
        scheduled_date: new Date(formData.scheduled_date).toISOString()
      };

      if (editingMaintenance) {
        await axios.put(`/api/maintenance/${editingMaintenance.id}`, maintenanceData);
        toast.success('Maintenance berhasil diperbarui!');
      } else {
        await axios.post('/api/maintenance', maintenanceData);
        toast.success('Maintenance berhasil dijadwalkan!');
      }
      
      setShowModal(false);
      setEditingMaintenance(null);
      resetForm();
      fetchMaintenanceLogs();
    } catch (error) {
      toast.error('Gagal menyimpan maintenance');
    }
  };

  const handleEdit = (maintenance) => {
    setEditingMaintenance(maintenance);
    setFormData({
      device_id: maintenance.device_id,
      title: maintenance.title,
      description: maintenance.description,
      maintenance_type: maintenance.maintenance_type,
      status: maintenance.status,
      scheduled_date: format(new Date(maintenance.scheduled_date), 'yyyy-MM-dd\'T\'HH:mm'),
      technician: maintenance.technician,
      notes: maintenance.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (maintenanceId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus maintenance ini?')) {
      try {
        await axios.delete(`/api/maintenance/${maintenanceId}`);
        toast.success('Maintenance berhasil dihapus!');
        fetchMaintenanceLogs();
      } catch (error) {
        toast.error('Gagal menghapus maintenance');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      device_id: '',
      title: '',
      description: '',
      maintenance_type: 'preventive',
      status: 'planned',
      scheduled_date: '',
      technician: '',
      notes: ''
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'planned':
        return 'bg-blue-100 text-blue-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'planned':
        return Clock;
      case 'in_progress':
        return Wrench;
      case 'completed':
        return CheckCircle;
      default:
        return Clock;
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'emergency':
        return AlertTriangle;
      case 'preventive':
        return Wrench;
      case 'scheduled':
        return Calendar;
      default:
        return Wrench;
    }
  };

  const getDeviceName = (deviceId) => {
    const device = devices.find(d => d.id === deviceId);
    return device ? device.name : 'Unknown Device';
  };

  const getDeviceIcon = (deviceId) => {
    const device = devices.find(d => d.id === deviceId);
    return device?.device_type === 'mikrotik' ? Router : Monitor;
  };

  // Filter maintenance logs
  const filteredMaintenanceLogs = maintenanceLogs.filter(maintenance => {
    const matchesSearch = maintenance.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         maintenance.technician.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         getDeviceName(maintenance.device_id).toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || maintenance.status === filterStatus;
    const matchesType = filterType === 'all' || maintenance.maintenance_type === filterType;

    return matchesSearch && matchesStatus && matchesType;
  });

  // Statistics
  const totalMaintenance = maintenanceLogs.length;
  const plannedMaintenance = maintenanceLogs.filter(m => m.status === 'planned').length;
  const inProgressMaintenance = maintenanceLogs.filter(m => m.status === 'in_progress').length;
  const completedMaintenance = maintenanceLogs.filter(m => m.status === 'completed').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="maintenance-management">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manajemen Maintenance</h1>
          <p className="text-gray-600 mt-2">Kelola jadwal maintenance perangkat jaringan</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingMaintenance(null);
            setShowModal(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          data-testid="add-maintenance-button"
        >
          <Plus className="h-5 w-5" />
          <span>Jadwalkan Maintenance</span>
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gray-100 rounded-full">
              <Wrench className="h-5 w-5 text-gray-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Maintenance</p>
              <p className="text-2xl font-bold text-gray-900">{totalMaintenance}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-full">
              <Clock className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Planned</p>
              <p className="text-2xl font-bold text-blue-600">{plannedMaintenance}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-yellow-100 rounded-full">
              <Wrench className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">In Progress</p>
              <p className="text-2xl font-bold text-yellow-600">{inProgressMaintenance}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-full">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Completed</p>
              <p className="text-2xl font-bold text-green-600">{completedMaintenance}</p>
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
                placeholder="Cari maintenance (judul, teknisi, perangkat)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            <option value="planned">Planned</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          {/* Type Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Semua Tipe</option>
            <option value="preventive">Preventive</option>
            <option value="scheduled">Scheduled</option>
            <option value="emergency">Emergency</option>
          </select>
        </div>
      </div>

      {/* Maintenance List */}
      <div className="space-y-4">
        {filteredMaintenanceLogs.map((maintenance) => {
          const StatusIcon = getStatusIcon(maintenance.status);
          const TypeIcon = getTypeIcon(maintenance.maintenance_type);
          const DeviceIcon = getDeviceIcon(maintenance.device_id);
          
          return (
            <div key={maintenance.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 bg-blue-100 rounded-full">
                      <DeviceIcon className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{maintenance.title}</h3>
                      <p className="text-sm text-gray-500">{getDeviceName(maintenance.device_id)}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-2">
                    <TypeIcon className={`h-4 w-4 ${
                      maintenance.maintenance_type === 'emergency' ? 'text-red-500' : 
                      maintenance.maintenance_type === 'preventive' ? 'text-blue-500' : 
                      'text-green-500'
                    }`} />
                    <span className="text-sm text-gray-600 capitalize">{maintenance.maintenance_type}</span>
                  </div>

                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(maintenance.status)}`}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {maintenance.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-500">Jadwal</p>
                  <p className="font-medium text-gray-900">
                    {format(new Date(maintenance.scheduled_date), 'dd/MM/yyyy HH:mm')}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Teknisi</p>
                  <div className="flex items-center space-x-2">
                    <User className="h-4 w-4 text-gray-400" />
                    <p className="font-medium text-gray-900">{maintenance.technician}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    {maintenance.completed_date ? 'Selesai pada' : 'Estimasi durasi'}
                  </p>
                  <p className="font-medium text-gray-900">
                    {maintenance.completed_date 
                      ? format(new Date(maintenance.completed_date), 'dd/MM/yyyy HH:mm')
                      : '2-4 jam'
                    }
                  </p>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-1">Deskripsi</p>
                <p className="text-gray-700">{maintenance.description}</p>
                
                {maintenance.notes && (
                  <div className="mt-2 p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded-r">
                    <p className="text-sm text-yellow-800">
                      <strong>Catatan:</strong> {maintenance.notes}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(maintenance)}
                  className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg hover:bg-blue-200 transition-colors flex items-center space-x-2"
                  data-testid={`edit-maintenance-${maintenance.id}`}
                >
                  <Edit className="h-4 w-4" />
                  <span>Edit</span>
                </button>
                
                <button
                  onClick={() => handleDelete(maintenance.id)}
                  className="bg-red-100 text-red-700 px-4 py-2 rounded-lg hover:bg-red-200 transition-colors flex items-center space-x-2"
                  data-testid={`delete-maintenance-${maintenance.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus</span>
                </button>

                {maintenance.status === 'planned' && (
                  <button
                    className="bg-green-100 text-green-700 px-4 py-2 rounded-lg hover:bg-green-200 transition-colors flex items-center space-x-2"
                  >
                    <Wrench className="h-4 w-4" />
                    <span>Mulai</span>
                  </button>
                )}

                {maintenance.status === 'in_progress' && (
                  <button
                    className="bg-purple-100 text-purple-700 px-4 py-2 rounded-lg hover:bg-purple-200 transition-colors flex items-center space-x-2"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>Selesaikan</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {filteredMaintenanceLogs.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-200">
            <Wrench className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">
              {searchTerm || filterStatus !== 'all' || filterType !== 'all' 
                ? 'Tidak ada maintenance yang sesuai dengan filter'
                : 'Belum ada maintenance yang dijadwalkan'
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
                {editingMaintenance ? 'Edit Maintenance' : 'Jadwalkan Maintenance'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Perangkat *
                    </label>
                    <select
                      required
                      value={formData.device_id}
                      onChange={(e) => setFormData({...formData, device_id: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Pilih Perangkat</option>
                      {devices.map((device) => (
                        <option key={device.id} value={device.id}>
                          {device.name} - {device.ip_address}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Judul *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Update firmware router"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipe Maintenance *
                    </label>
                    <select
                      value={formData.maintenance_type}
                      onChange={(e) => setFormData({...formData, maintenance_type: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="preventive">Preventive</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="emergency">Emergency</option>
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
                      <option value="planned">Planned</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tanggal & Waktu *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formData.scheduled_date}
                      onChange={(e) => setFormData({...formData, scheduled_date: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Teknisi *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.technician}
                      onChange={(e) => setFormData({...formData, technician: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Nama teknisi"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Deskripsi *
                  </label>
                  <textarea
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Deskripsi maintenance yang akan dilakukan..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Catatan
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={2}
                    placeholder="Catatan tambahan..."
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
                  >
                    {editingMaintenance ? 'Perbarui' : 'Jadwalkan'}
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

export default MaintenanceManagement;