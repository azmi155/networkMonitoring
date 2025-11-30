# Cara Menjalankan Web Application

## ⚠️ Masalah: ERR_CONNECTION_RESET

Error ini terjadi karena **backend server tidak berjalan**. Web membutuhkan **2 server** yang berjalan bersamaan:

1. **Backend Server** (Port 8001) - API server
2. **Frontend Server** (Port 3000) - Web interface

---

## 📋 Langkah-langkah Menjalankan

### **Langkah 1: Jalankan Backend Server**

**Buka Terminal/PowerShell baru:**

#### **Jika menggunakan WSL Ubuntu:**
```bash
cd "/mnt/c/Users/IT/Documents/Uji Coba/networkMonitoring/backend"
source venv/bin/activate
python server.py
```

#### **Jika menggunakan Windows PowerShell:**
```powershell
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring\backend"
python server.py
```

**Atau gunakan script yang sudah dibuat:**
```powershell
.\start-backend.ps1
```

**Tunggu sampai muncul:**
```
INFO:     Uvicorn running on http://0.0.0.0:8001
INFO:     Application startup complete.
```

**✅ Backend berjalan jika bisa akses:** `http://localhost:8001/docs`

---

### **Langkah 2: Jalankan Frontend Server**

**Buka Terminal/PowerShell BARU (jangan tutup backend!):**

```powershell
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring\frontend"
npm start
```

**Atau gunakan script yang sudah dibuat:**
```powershell
.\start-frontend.ps1
```

**Tunggu sampai muncul:**
```
Compiled successfully!

You can now view network-monitoring-frontend in the browser.

  Local:            http://localhost:3000
```

**✅ Frontend berjalan jika bisa akses:** `http://localhost:3000`

---

### **Langkah 3: Buka Browser**

Buka browser dan akses: **http://localhost:3000**

---

## 🔧 Troubleshooting

### **1. Backend tidak bisa jalan**

**Error: "ModuleNotFoundError"**
```powershell
# Install dependencies
cd backend
pip install -r requirements.txt
```

**Error: "MongoDB connection failed"**
- Pastikan MongoDB service berjalan:
```powershell
Get-Service MongoDB
Start-Service MongoDB
```

**Error: "Port 8001 already in use"**
```powershell
# Kill proses di port 8001
netstat -ano | findstr :8001
taskkill /PID <PID> /F
```

---

### **2. Frontend tidak bisa jalan**

**Error: "Port 3000 already in use"**
```powershell
# Kill proses di port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**Error: "npm not found"**
- Install Node.js dari: https://nodejs.org/

**Error: "node_modules not found"**
```powershell
cd frontend
npm install
```

---

### **3. Web masih ERR_CONNECTION_RESET**

**Cek apakah backend benar-benar berjalan:**
1. Buka browser: `http://localhost:8001/docs`
2. Jika muncul halaman Swagger = ✅ Backend OK
3. Jika error = ❌ Backend tidak berjalan

**Cek apakah frontend bisa konek ke backend:**
1. Buka browser console (F12)
2. Lihat tab "Network"
3. Cek apakah request ke `/api/` berhasil atau error

**Cek firewall:**
- Pastikan Windows Firewall tidak memblokir port 3000 dan 8001

---

## 📝 Catatan Penting

1. **Jangan tutup terminal backend** saat menggunakan aplikasi
2. **Jangan tutup terminal frontend** saat menggunakan aplikasi
3. **Backend harus jalan dulu** sebelum frontend
4. **Kedua server harus jalan bersamaan**

---

## 🚀 Quick Start (2 Terminal)

**Terminal 1 - Backend:**
```powershell
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring\backend"
python server.py
```

**Terminal 2 - Frontend:**
```powershell
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring\frontend"
npm start
```

**Browser:**
```
http://localhost:3000
```

---

## ✅ Verifikasi Server Berjalan

**Backend (Port 8001):**
- ✅ Buka: `http://localhost:8001/docs` → Harus muncul Swagger UI
- ✅ Terminal menampilkan: "Uvicorn running on http://0.0.0.0:8001"

**Frontend (Port 3000):**
- ✅ Buka: `http://localhost:3000` → Harus muncul halaman login
- ✅ Terminal menampilkan: "Compiled successfully!"

---

## 🆘 Masih Error?

1. **Restart kedua server** (Ctrl+C untuk stop, lalu jalankan lagi)
2. **Cek console browser** (F12) untuk error detail
3. **Cek terminal backend** untuk error log
4. **Pastikan MongoDB berjalan** (jika backend butuh database)

