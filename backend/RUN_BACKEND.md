# Panduan Menjalankan Backend

## 📋 Prerequisites

Sebelum menjalankan backend, pastikan sudah terinstall:
- **Python 3.11+** (sudah terinstall)
- **MongoDB** (harus berjalan)
- **Virtual Environment** (sudah ada di folder `venv`)

## 🚀 Cara Menjalankan Backend

### Opsi 1: Menggunakan Virtual Environment (Recommended)

1. **Aktifkan Virtual Environment**

   **Windows (PowerShell):**
   ```powershell
   cd backend
   .\venv\Scripts\Activate.ps1
   ```

   **Windows (CMD):**
   ```cmd
   cd backend
   venv\Scripts\activate.bat
   ```

   **Linux/Mac:**
   ```bash
   cd backend
   source venv/bin/activate
   ```

2. **Install Dependencies (jika belum)**
   ```bash
   pip install -r requirements.txt
   ```

3. **Pastikan MongoDB Berjalan**
   - Pastikan MongoDB service sudah berjalan
   - Default connection: `mongodb://localhost:27017`

4. **Jalankan Server**
   ```bash
   python server.py
   ```

   Atau menggunakan uvicorn langsung:
   ```bash
   uvicorn server:app --host 0.0.0.0 --port 8001 --reload
   ```

### Opsi 2: Tanpa Virtual Environment

1. **Install Dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

2. **Jalankan Server**
   ```bash
   python server.py
   ```

## ⚙️ Konfigurasi Environment Variables (Opsional)

Jika perlu mengubah konfigurasi default, buat file `.env` di folder `backend`:

```env
# MongoDB Connection
MONGO_URL=mongodb://localhost:27017

# JWT Secret Key
JWT_SECRET_KEY=your-secret-key-change-in-production

# Telegram Bot (Opsional)
TELEGRAM_BOT_TOKEN=your_bot_token_here
TELEGRAM_CHAT_ID=your_chat_id_here
```

**Default Values (jika tidak ada .env):**
- `MONGO_URL`: `mongodb://localhost:27017`
- `JWT_SECRET_KEY`: `your-secret-key-change-in-production`
- Port: `8001`

## ✅ Verifikasi Backend Berjalan

Setelah menjalankan backend, Anda akan melihat output seperti:
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8001
```

**Test API:**
- Buka browser: http://localhost:8001/docs (Swagger UI)
- Atau: http://localhost:8001/redoc (ReDoc)

## 🔧 Troubleshooting

### Error: MongoDB Connection Failed
```
Solution: Pastikan MongoDB service sudah berjalan
- Windows: Check MongoDB service di Services
- Linux: sudo systemctl start mongod
```

### Error: Port 8001 Already in Use
```
Solution: 
1. Ganti port di server.py: uvicorn.run(app, host="0.0.0.0", port=8002)
2. Atau matikan aplikasi yang menggunakan port 8001
```

### Error: Module Not Found
```
Solution: 
1. Pastikan virtual environment aktif
2. Install dependencies: pip install -r requirements.txt
```

### Error: Virtual Environment Tidak Aktif
```
Solution:
- Windows PowerShell: .\venv\Scripts\Activate.ps1
- Windows CMD: venv\Scripts\activate.bat
- Linux/Mac: source venv/bin/activate
```

## 📝 Catatan Penting

1. **Default Admin User:**
   - Username: `admin`
   - Password: `admin123`
   - User ini akan dibuat otomatis saat pertama kali backend berjalan

2. **Hot Reload:**
   - Gunakan `--reload` flag untuk auto-reload saat development:
     ```bash
     uvicorn server:app --host 0.0.0.0 --port 8001 --reload
     ```

3. **Production:**
   - Jangan gunakan `--reload` di production
   - Gunakan process manager seperti supervisor atau systemd
   - Set environment variables dengan benar

## 🌐 Endpoints

Setelah backend berjalan, API tersedia di:
- **Base URL**: http://localhost:8001
- **API Docs**: http://localhost:8001/docs
- **ReDoc**: http://localhost:8001/redoc
- **Health Check**: http://localhost:8001/ (root endpoint)

---

**Selamat! Backend sudah berjalan! 🎉**

