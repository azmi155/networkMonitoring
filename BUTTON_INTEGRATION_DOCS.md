# 📋 Dokumentasi Tombol & Integrasi - Network Monitoring System

## 📊 Daftar Isi

1. [Dashboard Component](#dashboard-component)
2. [Device Management](#device-management)
3. [Client Management](#client-management)
4. [Billing Management](#billing-management)
5. [Network Topology](#network-topology)
6. [Network Tools](#network-tools)
7. [Mikrotik Config](#mikrotik-config)
8. [Integration Map](#integration-map)

---

## 🏠 Dashboard Component

### Buttons & Functions

| Button/Function | Action | API Endpoint | Integration |
|-----------------|--------|--------------|-------------|
| **Auto-refresh Toggle** | Toggle auto-refresh setiap 30 detik | - | Internal state |
| **View All Alerts** | Navigate ke halaman alerts | - | Navigation |
| **Recent Devices Card** | Menampilkan 5 device terbaru | `GET /api/devices` | DeviceManagement |
| **Recent Clients Card** | Menampilkan 5 client terbaru | `GET /api/clients` | ClientManagement |
| **Overview Stats** | Menampilkan statistik overview | `GET /api/monitoring/overview` | Monitoring Service |

### Data Flow

```
Dashboard Load
    ↓
Fetch Overview Data (/api/monitoring/overview)
    ↓
Fetch Recent Devices (/api/devices?limit=5)
    ↓
Fetch Recent Clients (/api/clients?limit=5)
    ↓
Update UI dengan data
    ↓
Auto-refresh setiap 30 detik (jika enabled)
```

### Integrations

- **Device Management**: Mengambil data device untuk ditampilkan
- **Client Management**: Mengambil data client untuk ditampilkan
- **Monitoring Service**: Mengambil statistik real-time

---

## 🔧 Device Management

### Buttons & Functions

| Button/Function | Action | API Endpoint | Integration |
|-----------------|--------|--------------|-------------|
| **Tambah Perangkat** | Buka modal form tambah device | - | Form Modal |
| **Edit Device** | Edit device yang dipilih | `PUT /api/devices/{id}` | Database |
| **Delete Device** | Hapus device | `DELETE /api/devices/{id}` | Database |
| **Refresh Status** | Refresh status device | `GET /api/devices/{id}/status` | Mikrotik/OLT |
| **Test Connection** | Test koneksi ke device | `POST /api/devices/test-connection` | Mikrotik RouterOS API / SNMP |
| **Auto-refresh Toggle** | Toggle auto-refresh status | - | Internal state |
| **Save Device** | Simpan device baru/edit | `POST /api/devices` atau `PUT /api/devices/{id}` | Database |

### Form Fields & Integrations

#### Mikrotik Device Form
- **Nama Perangkat**: Text input → Saved to DB
- **Tipe Perangkat**: Select (Mikrotik/OLT) → Determines connection method
- **IP Address**: Text input → Used for connection
- **Username**: Text input → RouterOS API auth
- **Password**: Password input → RouterOS API auth
- **API Port**: Number input → RouterOS API port (default: 8728)
- **Test Connection Button**: 
  - Calls `POST /api/devices/test-connection`
  - Tests RouterOS API connection
  - Shows result (success/fail) with device info

#### OLT Device Form
- **SNMP Community**: Text input → SNMP authentication
- **SNMP Port**: Number input → SNMP port (default: 161)
- **Test Connection Button**: Tests SNMP connection

#### Common Fields
- **Lokasi**: Text input → Saved to DB, used in Topology
- **Latitude/Longitude**: Number inputs → Saved to DB, used in Topology map
- **Deskripsi**: Textarea → Saved to DB

### Data Flow

```
Add Device Flow:
    User fills form
        ↓
    Click "Test Connection" (optional)
        ↓
    POST /api/devices/test-connection
        ↓
    Backend tests connection
        ↓
    Shows result
        ↓
    User clicks "Simpan"
        ↓
    POST /api/devices
        ↓
    Backend saves to MongoDB
        ↓
    Frontend refreshes device list

Edit Device Flow:
    User clicks Edit button
        ↓
    Modal opens with device data
        ↓
    User modifies data
        ↓
    Click "Perbarui"
        ↓
    PUT /api/devices/{id}
        ↓
    Backend updates MongoDB
        ↓
    Frontend refreshes device list

Status Refresh Flow:
    Auto-refresh enabled (every 30s)
        ↓
    For each device:
        GET /api/devices/{id}/status
            ↓
        Backend connects to device
            ↓
        Gets status (online/offline, uptime, CPU, memory)
            ↓
        Updates UI with status
```

### Integrations

- **Network Topology**: Device coordinates digunakan untuk positioning di topology map
- **Mikrotik Config**: Device ID digunakan untuk akses konfigurasi
- **Client Management**: Device ID digunakan untuk sync PPPoE clients

---

## 👥 Client Management

### Buttons & Functions

| Button/Function | Action | API Endpoint | Integration |
|-----------------|--------|--------------|-------------|
| **Tambah Client** | Buka modal form tambah client | - | Form Modal |
| **Edit Client** | Edit client yang dipilih | `PUT /api/clients/{id}` | Database |
| **Delete Client** | Hapus client | `DELETE /api/clients/{id}` | Database |
| **Sync PPPoE** | Sync client ke PPPoE di Mikrotik | `POST /api/clients/{id}/sync-pppoe` | Mikrotik RouterOS API |
| **Sync Bytes** | Sync byte usage dari Mikrotik | `POST /api/clients/{id}/sync-bytes` | Mikrotik RouterOS API |
| **Generate Bill** | Generate invoice bulanan | `POST /api/clients/{id}/bill` | Billing Service |
| **Mark Paid** | Tandai pembayaran sebagai lunas | `POST /api/clients/{id}/mark-paid` | Billing Service |
| **Send WhatsApp** | Kirim pesan penagihan via WhatsApp | - | WhatsApp Web API |
| **Search/Filter** | Filter clients berdasarkan kriteria | - | Internal filtering |

### Form Fields & Integrations

#### Client Form
- **Nama Lengkap**: Text input → Saved to DB
- **Username**: Text input atau Select (untuk PPPoE) → Saved to DB
- **Service Type**: Select (Hotspot/PPPoE) → Determines sync method
- **Paket**: Select → Fetches from `GET /api/billing/packages` → Auto-fills monthly_fee
- **Status**: Select (Active/Suspended/Disabled) → Saved to DB
- **IP Address**: Text input → Saved to DB
- **MAC Address**: Text input → Saved to DB
- **Nomor Telepon**: Text input → Used for WhatsApp integration
- **Email**: Email input → Saved to DB
- **Alamat**: Textarea → Saved to DB
- **Mikrotik Device** (PPPoE only): Select → Fetches PPPoE users from device
- **PPPoE Profile**: Text input → Used for PPPoE sync
- **Password** (PPPoE only): Password input → Used for PPPoE sync

### Data Flow

```
Add Client Flow:
    User selects service type
        ↓
    If PPPoE: Select Mikrotik device
        ↓
    Frontend fetches PPPoE users: GET /api/mikrotik/{device_id}/pppoe/secrets
        ↓
    User selects username from list
        ↓
    User fills other fields
        ↓
    Click "Simpan"
        ↓
    POST /api/clients
        ↓
    Backend saves to MongoDB
        ↓
    If PPPoE: Optionally sync to Mikrotik
        ↓
    Frontend refreshes client list

Sync PPPoE Flow:
    User clicks "Sync PPPoE" button
        ↓
    POST /api/clients/{id}/sync-pppoe
        ↓
    Backend connects to Mikrotik device
        ↓
    Creates/updates PPPoE user in Mikrotik
        ↓
    Updates client.pppoe_synced = true
        ↓
    Frontend shows success message

Sync Bytes Flow:
    User clicks "Sync Bytes" button
        ↓
    POST /api/clients/{id}/sync-bytes
        ↓
    Backend connects to Mikrotik device
        ↓
    Gets byte usage from Mikrotik
        ↓
    Updates client.total_bytes_in/out
        ↓
    Updates client.last_byte_sync timestamp
        ↓
    Frontend refreshes client list

Generate Bill Flow:
    User clicks "Generate Bill" button
        ↓
    Confirmation dialog
        ↓
    POST /api/clients/{id}/bill
        ↓
    Backend creates invoice in database
        ↓
    Calculates due date (next month)
        ↓
    Updates client.next_due
        ↓
    Optionally sends Telegram notification
        ↓
    Frontend shows success message

Mark Paid Flow:
    User clicks "Mark Paid" button
        ↓
    Confirmation dialog
        ↓
    POST /api/clients/{id}/mark-paid
        ↓
    Backend updates invoice status
        ↓
    Updates client.last_payment timestamp
        ↓
    Calculates new next_due date
        ↓
    Frontend refreshes client list

WhatsApp Integration:
    User clicks WhatsApp icon
        ↓
    Frontend generates billing message
        ↓
    Formats phone number (adds 62 prefix)
        ↓
    Opens WhatsApp Web: https://wa.me/{phone}?text={message}
        ↓
    User sends message manually
```

### Integrations

- **Billing Management**: Package data, invoice generation
- **Device Management**: Device selection untuk PPPoE sync
- **Mikrotik Config**: PPPoE user management, byte usage sync
- **WhatsApp**: External integration untuk penagihan

---

## 💰 Billing Management

### Buttons & Functions

| Button/Function | Action | API Endpoint | Integration |
|-----------------|--------|--------------|-------------|
| **Tambah Paket** | Buka modal form tambah package | - | Form Modal |
| **Edit Package** | Edit package yang dipilih | `PUT /api/billing/packages/{id}` | Database |
| **Delete Package** | Hapus package | `DELETE /api/billing/packages/{id}` | Database |
| **Tab: Paket Layanan** | Tampilkan daftar packages | `GET /api/billing/packages` | Database |
| **Tab: Laporan Billing** | Tampilkan laporan revenue | - | Calculated from clients |
| **Export Report** | Export laporan (future feature) | - | - |

### Form Fields

- **Nama Paket**: Text input → Saved to DB
- **Tipe Service**: Select (Hotspot/PPPoE) → Saved to DB
- **Bandwidth Down**: Number input (Mbps) → Saved to DB
- **Bandwidth Up**: Number input (Mbps) → Saved to DB
- **Harga Bulanan**: Number input (Rp) → Saved to DB
- **Status**: Select (Active/Inactive) → Saved to DB
- **Deskripsi**: Textarea → Saved to DB

### Data Flow

```
Add Package Flow:
    User fills form
        ↓
    Click "Simpan"
        ↓
    POST /api/billing/packages
        ↓
    Backend saves to MongoDB
        ↓
    Frontend refreshes package list

Revenue Calculation:
    Frontend fetches all clients: GET /api/clients
        ↓
    Filters active clients
        ↓
    Groups by package_name
        ↓
    Calculates revenue per package
        ↓
    Displays in Reports tab
```

### Integrations

- **Client Management**: Package digunakan saat create/edit client, revenue dihitung dari clients

---

## 🌐 Network Topology

### Buttons & Functions

| Button/Function | Action | API Endpoint | Integration |
|-----------------|--------|--------------|-------------|
| **Layout Select** | Change topology layout | - | Internal state (grid/circular/hierarchical) |
| **Refresh** | Refresh topology data | `GET /api/topology` | Device Management |
| **Device Node Click** | Show device info modal | - | Internal state |
| **Device Drag** | Reposition device node | - | Internal state (ReactFlow) |
| **Zoom Controls** | Zoom in/out topology | - | ReactFlow controls |
| **Mini Map** | Show minimap | - | ReactFlow minimap |

### Data Flow

```
Load Topology:
    Component mounts
        ↓
    GET /api/topology
        ↓
    Backend fetches all devices from DB
        ↓
    Backend checks device status
        ↓
    Returns devices with status
        ↓
    Frontend generates nodes based on layout
        ↓
    Frontend generates edges (connections)
        ↓
    Renders topology with ReactFlow

Layout Change:
    User selects layout
        ↓
    Frontend regenerates node positions
        ↓
    Updates ReactFlow nodes
        ↓
    Topology re-renders
```

### Integrations

- **Device Management**: Menggunakan device data dan coordinates untuk positioning

---

## 🛠️ Network Tools

### Buttons & Functions

| Button/Function | Action | API Endpoint | Integration |
|-----------------|--------|--------------|-------------|
| **Ping Tab** | Switch to ping tool | - | Internal state |
| **Traceroute Tab** | Switch to traceroute tool | - | Internal state |
| **Run Ping** | Execute ping command | `POST /api/tools/ping` | System ping command |
| **Run Traceroute** | Execute traceroute | `POST /api/tools/traceroute` | System traceroute command |
| **Quick Test Buttons** | Fill host with common IPs | - | Internal state |
| **Copy Result** | Copy result to clipboard | - | Browser Clipboard API |
| **Download Result** | Download result as file | - | Browser Blob API |
| **Clear Results** | Clear all results | - | Internal state |

### Form Fields

- **Target Host/IP**: Text input → Used for ping/traceroute

### Data Flow

```
Ping Flow:
    User enters host/IP
        ↓
    Click "Run Ping"
        ↓
    POST /api/tools/ping (FormData: host)
        ↓
    Backend executes ping command
        ↓
    Captures output
        ↓
    Returns result (success, output, error)
        ↓
    Frontend displays result
        ↓
    User can copy/download result

Traceroute Flow:
    User enters host/IP
        ↓
    Click "Run Traceroute"
        ↓
    POST /api/tools/traceroute (FormData: host)
        ↓
    Backend executes traceroute command
        ↓
    Captures output
        ↓
    Returns result
        ↓
    Frontend displays result
```

### Integrations

- **System Commands**: Menggunakan system ping dan traceroute commands

---

## ⚙️ Mikrotik Config

### Buttons & Functions

| Button/Function | Action | API Endpoint | Integration |
|-----------------|--------|--------------|-------------|
| **Device Select** | Select Mikrotik device | - | Internal state |
| **Tab: Hotspot Users** | Show hotspot users | `GET /api/mikrotik/{id}/hotspot/users` | Mikrotik RouterOS API |
| **Tab: Hotspot Profiles** | Show hotspot profiles | `GET /api/mikrotik/{id}/hotspot/profiles` | Mikrotik RouterOS API |
| **Tab: PPPoE Secrets** | Show PPPoE secrets | `GET /api/mikrotik/{id}/pppoe/secrets` | Mikrotik RouterOS API |
| **Tab: PPPoE Active** | Show active PPPoE sessions | `GET /api/mikrotik/{id}/pppoe/active` | Mikrotik RouterOS API |
| **Add Hotspot User** | Add new hotspot user | `POST /api/mikrotik/{id}/hotspot/users` | Mikrotik RouterOS API |
| **Edit Hotspot User** | Edit hotspot user | `PUT /api/mikrotik/{id}/hotspot/users/{user_id}` | Mikrotik RouterOS API |
| **Delete Hotspot User** | Delete hotspot user | `DELETE /api/mikrotik/{id}/hotspot/users/{user_id}` | Mikrotik RouterOS API |
| **Refresh** | Refresh current tab data | Various GET endpoints | Mikrotik RouterOS API |
| **Load More** | Load more items (pagination) | GET with offset/limit | Mikrotik RouterOS API |

### Data Flow

```
Load Hotspot Users:
    User selects device
        ↓
    User clicks "Hotspot Users" tab
        ↓
    GET /api/mikrotik/{device_id}/hotspot/users?limit=50&offset=0
        ↓
    Backend connects to Mikrotik via RouterOS API
        ↓
    Fetches hotspot users
        ↓
    Returns paginated results
        ↓
    Frontend displays users
        ↓
    User can click "Load More" for pagination

Add Hotspot User:
    User clicks "Add User" button
        ↓
    Modal opens
        ↓
    User fills form (username, password, profile, etc.)
        ↓
    Click "Simpan"
        ↓
    POST /api/mikrotik/{device_id}/hotspot/users
        ↓
    Backend connects to Mikrotik
        ↓
    Creates user via RouterOS API
        ↓
    Returns success
        ↓
    Frontend refreshes user list
```

### Integrations

- **Device Management**: Device selection untuk akses Mikrotik
- **Client Management**: PPPoE users digunakan untuk sync clients

---

## 🔗 Integration Map

### Component Dependencies

```
Dashboard
    ├── Device Management (device list)
    ├── Client Management (client list)
    └── Monitoring Service (overview stats)

Device Management
    ├── Network Topology (device coordinates)
    ├── Mikrotik Config (device selection)
    └── Client Management (device_id for PPPoE)

Client Management
    ├── Billing Management (package selection)
    ├── Device Management (device selection for PPPoE)
    ├── Mikrotik Config (PPPoE user sync)
    └── WhatsApp (billing notifications)

Billing Management
    └── Client Management (revenue calculation)

Network Topology
    └── Device Management (device data)

Network Tools
    └── System Commands (ping/traceroute)

Mikrotik Config
    ├── Device Management (device selection)
    └── Client Management (PPPoE user sync)
```

### API Endpoint Dependencies

```
/api/monitoring/overview
    └── Uses: /api/devices, /api/clients

/api/topology
    └── Uses: /api/devices, /api/devices/{id}/status

/api/clients/{id}/sync-pppoe
    └── Uses: /api/mikrotik/{device_id}/pppoe/secrets

/api/clients/{id}/sync-bytes
    └── Uses: /api/mikrotik/{device_id}/hotspot/users (for hotspot)
    └── Uses: /api/mikrotik/{device_id}/pppoe/active (for PPPoE)

/api/clients/{id}/bill
    └── Creates invoice in database
    └── Optionally sends Telegram notification
```

---

## 📊 Test Coverage

Untuk test semua tombol dan integrasi, jalankan:

```bash
python test_all_buttons_integration.py
```

Test ini akan:
- ✅ Test semua button endpoints
- ✅ Test CRUD operations
- ✅ Test integration flows
- ✅ Generate integration map
- ✅ Create test report

---

## 🎯 Best Practices

1. **Error Handling**: Semua button actions memiliki error handling dengan toast notifications
2. **Loading States**: Semua async operations menampilkan loading state
3. **Confirmation**: Destructive actions (delete) memerlukan konfirmasi
4. **Validation**: Form inputs memiliki validation sebelum submit
5. **Auto-refresh**: Real-time data menggunakan auto-refresh dengan toggle option
6. **Pagination**: Large data menggunakan pagination untuk performance

---

**Last Updated**: 2024-11-22  
**Version**: 1.0.0

