import React, { useState, useEffect, useCallback } from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  MiniMap, 
  useNodesState, 
  useEdgesState,
  ConnectionMode,
  Node,
  Edge 
} from 'react-flow-renderer';
import axios from 'axios';
import { 
  Router, 
  Monitor, 
  Wifi, 
  WifiOff, 
  RefreshCw,
  Eye,
  Settings,
  MapPin,
  Activity
} from 'lucide-react';

// Custom Node Component
const DeviceNode = ({ data }) => {
  const DeviceIcon = data.device_type === 'mikrotik' ? Router : Monitor;
  
  return (
    <div className={`px-4 py-3 shadow-lg rounded-lg border-2 min-w-[200px] ${
      data.status === 'online' 
        ? 'border-green-400 bg-white' 
        : 'border-red-400 bg-red-50'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <DeviceIcon className={`h-5 w-5 ${
            data.device_type === 'mikrotik' ? 'text-blue-600' : 'text-green-600'
          }`} />
          <span className="font-semibold text-gray-900">{data.name}</span>
        </div>
        {data.status === 'online' ? (
          <Wifi className="h-4 w-4 text-green-500" />
        ) : (
          <WifiOff className="h-4 w-4 text-red-500" />
        )}
      </div>
      
      <div className="text-sm text-gray-600 space-y-1">
        <div>IP: {data.ip_address}</div>
        {data.location && (
          <div className="flex items-center space-x-1">
            <MapPin className="h-3 w-3" />
            <span>{data.location}</span>
          </div>
        )}
        <div className={`text-xs font-medium ${
          data.status === 'online' ? 'text-green-600' : 'text-red-600'
        }`}>
          {data.status === 'online' ? 'Online' : 'Offline'}
        </div>
      </div>
    </div>
  );
};

// Node types
const nodeTypes = {
  deviceNode: DeviceNode,
};

function NetworkTopology() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [showDeviceInfo, setShowDeviceInfo] = useState(false);
  const [layoutMode, setLayoutMode] = useState('grid'); // grid, circular, hierarchical

  useEffect(() => {
    fetchTopologyData();
  }, []);

  const fetchTopologyData = async () => {
    try {
      const response = await axios.get('/api/topology');
      setDevices(response.data.devices);
      generateLayout(response.data.devices, layoutMode);
    } catch (error) {
      console.error('Error fetching topology data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateLayout = (deviceList, layout) => {
    const newNodes = [];
    const newEdges = [];

    if (deviceList.length === 0) {
      setNodes(newNodes);
      setEdges(newEdges);
      return;
    }

    // Generate nodes based on layout
    deviceList.forEach((device, index) => {
      let position = { x: 0, y: 0 };

      switch (layout) {
        case 'grid':
          const cols = Math.ceil(Math.sqrt(deviceList.length));
          position = {
            x: (index % cols) * 300 + 100,
            y: Math.floor(index / cols) * 200 + 100
          };
          break;
        case 'circular':
          const centerX = 400;
          const centerY = 300;
          const radius = 200;
          const angle = (2 * Math.PI * index) / deviceList.length;
          position = {
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle)
          };
          break;
        case 'hierarchical':
          position = {
            x: index * 250 + 100,
            y: (device.device_type === 'mikrotik' ? 100 : 300)
          };
          break;
        default:
          position = { x: index * 200 + 100, y: 100 };
      }

      newNodes.push({
        id: device.id,
        type: 'deviceNode',
        position,
        data: {
          ...device,
          onSelect: () => handleDeviceSelect(device)
        },
        draggable: true
      });
    });

    // Generate edges (connections) - Auto-detect based on device types and IP ranges
    for (let i = 0; i < deviceList.length; i++) {
      for (let j = i + 1; j < deviceList.length; j++) {
        const device1 = deviceList[i];
        const device2 = deviceList[j];
        
        // Simple connection logic: connect if they're in same subnet or one is core device
        if (shouldConnect(device1, device2)) {
          newEdges.push({
            id: `${device1.id}-${device2.id}`,
            source: device1.id,
            target: device2.id,
            type: 'smoothstep',
            style: { 
              stroke: device1.status === 'online' && device2.status === 'online' ? '#10b981' : '#ef4444',
              strokeWidth: 2 
            },
            animated: device1.status === 'online' && device2.status === 'online'
          });
        }
      }
    }

    setNodes(newNodes);
    setEdges(newEdges);
  };

  const shouldConnect = (device1, device2) => {
    // Connect devices in same IP subnet or connect OLT to Mikrotik
    const ip1Parts = device1.ip_address.split('.');
    const ip2Parts = device2.ip_address.split('.');
    
    // Same subnet (first 3 octets match)
    const sameSubnet = ip1Parts.slice(0, 3).join('.') === ip2Parts.slice(0, 3).join('.');
    
    // One is OLT and other is Mikrotik
    const crossConnect = (device1.device_type === 'olt' && device2.device_type === 'mikrotik') ||
                         (device1.device_type === 'mikrotik' && device2.device_type === 'olt');
    
    return sameSubnet || crossConnect;
  };

  const handleDeviceSelect = (device) => {
    setSelectedDevice(device);
    setShowDeviceInfo(true);
  };

  const refreshTopology = () => {
    setLoading(true);
    fetchTopologyData();
  };

  const changeLayout = (newLayout) => {
    setLayoutMode(newLayout);
    generateLayout(devices, newLayout);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="network-topology">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Topologi Jaringan</h1>
          <p className="text-gray-600 mt-2">Visualisasi topologi jaringan dan koneksi perangkat</p>
        </div>
        <div className="flex space-x-4">
          <select
            value={layoutMode}
            onChange={(e) => changeLayout(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            data-testid="layout-select"
          >
            <option value="grid">Grid Layout</option>
            <option value="circular">Circular Layout</option>
            <option value="hierarchical">Hierarchical Layout</option>
          </select>
          <button
            onClick={refreshTopology}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            data-testid="refresh-topology"
          >
            <RefreshCw className="h-5 w-5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-full">
              <Router className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Perangkat</p>
              <p className="text-2xl font-bold text-gray-900">{devices.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-full">
              <Wifi className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Online</p>
              <p className="text-2xl font-bold text-green-600">
                {devices.filter(d => d.status === 'online').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-red-100 rounded-full">
              <WifiOff className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Offline</p>
              <p className="text-2xl font-bold text-red-600">
                {devices.filter(d => d.status === 'offline').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 rounded-full">
              <Activity className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Koneksi</p>
              <p className="text-2xl font-bold text-purple-600">{edges.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Topology Canvas */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div style={{ height: '600px' }}>
          {devices.length > 0 ? (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              connectionMode={ConnectionMode.Loose}
              fitView
              fitViewOptions={{ padding: 0.2 }}
            >
              <Background color="#f1f5f9" gap={20} />
              <Controls />
              <MiniMap
                nodeColor="#3b82f6"
                nodeStrokeWidth={3}
                position="top-left"
              />
            </ReactFlow>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Router className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">Belum ada perangkat untuk ditampilkan</p>
                <p className="text-gray-400">Tambahkan perangkat untuk melihat topologi jaringan</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Keterangan</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex items-center space-x-3">
            <Router className="h-5 w-5 text-blue-600" />
            <span className="text-sm text-gray-600">Mikrotik Router</span>
          </div>
          <div className="flex items-center space-x-3">
            <Monitor className="h-5 w-5 text-green-600" />
            <span className="text-sm text-gray-600">OLT Device</span>
          </div>
          <div className="flex items-center space-x-3">
            <div className="w-4 h-0.5 bg-green-500"></div>
            <span className="text-sm text-gray-600">Koneksi Aktif</span>
          </div>
          <div className="flex items-center space-x-3">
            <div className="w-4 h-0.5 bg-red-500"></div>
            <span className="text-sm text-gray-600">Koneksi Terputus</span>
          </div>
        </div>
      </div>

      {/* Device Info Modal */}
      {showDeviceInfo && selectedDevice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Informasi Perangkat</h2>
                <button
                  onClick={() => setShowDeviceInfo(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">×</span>
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  {selectedDevice.device_type === 'mikrotik' ? (
                    <Router className="h-6 w-6 text-blue-600" />
                  ) : (
                    <Monitor className="h-6 w-6 text-green-600" />
                  )}
                  <div>
                    <h3 className="font-semibold text-gray-900">{selectedDevice.name}</h3>
                    <p className="text-sm text-gray-500 capitalize">{selectedDevice.device_type}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Status:</span>
                    <p className={`font-medium ${
                      selectedDevice.status === 'online' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {selectedDevice.status === 'online' ? 'Online' : 'Offline'}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">IP Address:</span>
                    <p className="font-medium text-gray-900">{selectedDevice.ip_address}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-500">Lokasi:</span>
                    <p className="font-medium text-gray-900">{selectedDevice.location || 'Tidak diset'}</p>
                  </div>
                  {selectedDevice.coordinates && (
                    <div className="col-span-2">
                      <span className="text-gray-500">Koordinat:</span>
                      <p className="font-medium text-gray-900">
                        {selectedDevice.coordinates.lat}, {selectedDevice.coordinates.lng}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex space-x-2 pt-4">
                  <button className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2">
                    <Eye className="h-4 w-4" />
                    <span>Detail</span>
                  </button>
                  <button className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center space-x-2">
                    <Settings className="h-4 w-4" />
                    <span>Konfigurasi</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default NetworkTopology;