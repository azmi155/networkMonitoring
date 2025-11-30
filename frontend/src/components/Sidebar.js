import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Monitor, 
  Router, 
  Network, 
  Users, 
  CreditCard, 
  Ticket,
  Wrench, 
  Terminal,
  BarChart3,
  Wifi,
  Settings,
  UserCog,
  FileText
} from 'lucide-react';

function Sidebar({ isOpen }) {
  const navItems = [
    {
      path: '/',
      icon: BarChart3,
      label: 'Dashboard',
      color: 'text-blue-600'
    },
    {
      path: '/devices',
      icon: Router,
      label: 'Device Management',
      color: 'text-green-600'
    },
    {
      path: '/topology',
      icon: Network,
      label: 'Network Topology',
      color: 'text-purple-600'
    },
    {
      path: '/clients',
      icon: Users,
      label: 'Client Management',
      color: 'text-orange-600'
    },
    {
      path: '/billing',
      icon: CreditCard,
      label: 'Billing System',
      color: 'text-emerald-600'
    },
    {
      path: '/invoices',
      icon: FileText,
      label: 'Manajemen Tagihan',
      color: 'text-purple-600'
    },
    {
      path: '/vouchers',
      icon: Ticket,
      label: 'Voucher Hotspot',
      color: 'text-yellow-600'
    },
    {
      path: '/maintenance',
      icon: Wrench,
      label: 'Maintenance',
      color: 'text-red-600'
    },
    {
      path: '/tools',
      icon: Terminal,
      label: 'Network Tools',
      color: 'text-indigo-600'
    },
    {
      path: '/settings',
      icon: Settings,
      label: 'Settings',
      color: 'text-gray-600'
    },
    {
      path: '/users',
      icon: UserCog,
      label: 'User Management',
      color: 'text-red-600'
    },
    {
      path: '/mikrotik-config',
      icon: Router,
      label: 'Mikrotik Config',
      color: 'text-purple-600'
    }
  ];

  return (
    <div className={`fixed left-0 top-0 h-full bg-white shadow-lg border-r border-gray-200 transition-all duration-300 z-30 ${isOpen ? 'w-64' : 'w-16'}`}>
      {/* Logo */}
      <div className="flex items-center justify-center h-16 border-b border-gray-200">
        {isOpen ? (
          <div className="flex items-center space-x-2">
            <div className="flex items-center">
              <Monitor className="h-8 w-8 text-blue-600" />
              <Wifi className="h-6 w-6 text-green-600 -ml-2" />
            </div>
            <span className="text-xl font-bold text-gray-800">NetMonitor</span>
          </div>
        ) : (
          <div className="flex items-center">
            <Monitor className="h-8 w-8 text-blue-600" />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="mt-8">
        <div className="px-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center px-3 py-3 mb-2 rounded-lg transition-colors duration-200 group ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-600'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'
                }`
              }
              data-testid={`nav-${item.path.replace('/', '') || 'dashboard'}`}
            >
              <item.icon className={`h-6 w-6 ${isOpen ? 'mr-3' : 'mx-auto'} ${item.color}`} />
              {isOpen && (
                <span className="text-sm font-medium">{item.label}</span>
              )}
              {!isOpen && (
                <div className="absolute left-16 bg-gray-800 text-white px-2 py-1 rounded-md text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                  {item.label}
                </div>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Footer */}
      {isOpen && (
        <div className="absolute bottom-4 left-4 right-4">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg p-4 text-white">
            <div className="text-sm font-semibold">Network Monitoring</div>
            <div className="text-xs opacity-90">Professional Edition</div>
            <div className="text-xs opacity-75 mt-1">v1.0.0</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Sidebar;