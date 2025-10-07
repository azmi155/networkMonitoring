# Network Monitoring System - Mikrotik & OLT

Sistem monitoring jaringan profesional untuk perangkat Mikrotik dan OLT dengan fitur billing dan maintenance management.

## 🚀 Fitur Utama

### 📊 Dashboard Monitoring
- Real-time monitoring perangkat Mikrotik dan OLT
- Statistik jaringan dan traffic analysis
- Status overview semua perangkat
- Alert dan notifikasi system

### 🔧 Device Management
- Manajemen perangkat Mikrotik dan OLT
- Auto-discovery via SNMP
- Status monitoring real-time
- Konfigurasi perangkat

### 🌐 Network Topology
- Visualisasi topologi jaringan
- Layout grid, circular, dan hierarchical
- Track maintenance pada topology
- Device status visualization

### 👥 Client Management
- Manajemen client hotspot dan PPPoE
- Profil client lengkap
- Status dan paket management
- Search dan filtering

### 💰 Billing System
- Manajemen paket internet
- Revenue tracking dan reporting
- Client billing management
- Payment status monitoring

### 🔧 Maintenance Management
- Penjadwalan maintenance
- Track history maintenance
- Notifikasi Telegram
- Maintenance type management

### 🛠️ Network Tools
- Ping test utility
- Traceroute tool
- Network diagnostics
- Export hasil testing

## 🔧 Instalasi dan Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB
- Yarn package manager

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
```

### Frontend Setup
```bash
cd frontend
yarn install
```

### Database Setup
MongoDB akan otomatis membuat collections yang diperlukan. Default admin user:
- Username: `admin`
- Password: `admin123`

### Telegram Bot Setup (Opsional)
1. Buat bot baru di Telegram via @BotFather
2. Dapatkan Bot Token
3. Dapatkan Chat ID (bisa menggunakan @userinfobot)
4. Update file `/backend/.env`:

```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
TELEGRAM_CHAT_ID=your_chat_id_here
```

## 🚀 Menjalankan Aplikasi

### Development Mode
```bash
# Terminal 1 - Backend
cd backend
python server.py

# Terminal 2 - Frontend  
cd frontend
yarn start

# Terminal 3 - MongoDB (jika tidak menggunakan service)
mongod
```

### Production Mode (Supervisor)
```bash
sudo supervisorctl start all
```

## 🌐 Akses Aplikasi

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8001
- **API Documentation**: http://localhost:8001/docs

## 📱 Login Kredensial

**Default Admin:**
- Username: `admin`
- Password: `admin123`
- Role: Administrator

## 🔗 API Endpoints

### Authentication
- `POST /api/auth/login` - Login user

### Device Management
- `GET /api/devices` - List all devices
- `POST /api/devices` - Add new device
- `PUT /api/devices/{id}` - Update device
- `DELETE /api/devices/{id}` - Delete device
- `GET /api/devices/{id}/status` - Get device status

### Client Management
- `GET /api/clients` - List all clients
- `POST /api/clients` - Add new client
- `PUT /api/clients/{id}` - Update client
- `DELETE /api/clients/{id}` - Delete client

### Billing
- `GET /api/billing/packages` - List billing packages
- `POST /api/billing/packages` - Create package

### Maintenance
- `GET /api/maintenance` - List maintenance logs
- `POST /api/maintenance` - Schedule maintenance

### Network Tools
- `POST /api/tools/ping` - Ping utility
- `POST /api/tools/traceroute` - Traceroute utility

### Monitoring
- `GET /api/monitoring/overview` - System overview
- `GET /api/topology` - Network topology

## 🛡️ Keamanan

- JWT-based authentication
- Role-based access control (Admin, Operator, Viewer)
- Password hashing dengan bcrypt
- CORS protection
- Input validation

## 📊 Monitoring Features

### SNMP Monitoring
- System uptime monitoring
- CPU usage tracking (Mikrotik)
- Memory usage monitoring
- Interface status checking
- Custom OID support

### Alert System
- Telegram notifications
- Device offline alerts
- Maintenance notifications
- Custom alert thresholds

## 🔧 Konfigurasi

### Environment Variables
**Backend (.env):**
```env
MONGO_URL=mongodb://localhost:27017
JWT_SECRET_KEY=your-secret-key
TELEGRAM_BOT_TOKEN=your-telegram-bot-token
TELEGRAM_CHAT_ID=your-telegram-chat-id
```

**Frontend (.env):**
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

## 🎨 Tech Stack

### Backend
- FastAPI (Python web framework)
- Motor (Async MongoDB driver)
- PyJWT (JWT authentication)
- Bcrypt (Password hashing)
- SNMP (Network monitoring)
- Telegram Bot API

### Frontend
- React 18
- Tailwind CSS
- Axios (HTTP client)
- React Router
- Recharts (Charts)
- React Flow (Network topology)
- Lucide React (Icons)
- React Hot Toast (Notifications)

### Database
- MongoDB (Document database)

## 📁 Project Structure

```
├── backend/
│   ├── server.py          # Main FastAPI application
│   ├── requirements.txt   # Python dependencies
│   └── .env              # Environment variables
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── App.js        # Main app component
│   │   └── index.js      # Entry point
│   ├── public/           # Static files
│   ├── package.json      # Node dependencies
│   └── .env             # Environment variables
└── README.md            # Documentation
```

## 🚀 Deployment

### Docker Deployment (Recommended)
```bash
# Build dan run dengan docker-compose
docker-compose up -d
```

### Manual Deployment
1. Setup MongoDB service
2. Configure Nginx reverse proxy
3. Setup SSL certificates
4. Configure supervisor for process management
5. Setup backup procedures

## 🔍 Troubleshooting

### Common Issues

**Backend tidak bisa start:**
- Check MongoDB connection
- Verify Python dependencies
- Check port 8001 availability

**Frontend tidak load:**
- Verify Node.js version
- Check yarn dependencies
- Verify backend URL in .env

**SNMP tidak bekerja:**
- Check SNMP community string
- Verify device IP accessibility
- Check firewall rules

**Telegram notifications tidak bekerja:**
- Verify bot token
- Check chat ID
- Test bot permissions

## 📝 Contributing

1. Fork repository
2. Create feature branch
3. Commit changes
4. Create pull request

## 📄 License

This project is licensed under the MIT License.

## 📞 Support

Untuk support dan pertanyaan:
- Create GitHub issue
- Email: support@network-monitoring.com

## 🎯 Roadmap

- [ ] Grafana integration
- [ ] Advanced reporting
- [ ] Mobile app
- [ ] Multi-tenant support
- [ ] Advanced SNMP monitoring
- [ ] Backup & restore functionality
- [ ] API rate limiting
- [ ] Advanced user management

---

**Developed with ❤️ for Network Administrators**