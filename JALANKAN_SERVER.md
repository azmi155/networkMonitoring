# Panduan Menjalankan Server

## Masalah: ERR_CONNECTION_RESET

Error ini terjadi karena **backend server tidak berjalan**. Frontend membutuhkan backend di port 8001 untuk berfungsi.

## Solusi: Jalankan Kedua Server

### 1. Jalankan Backend Server (Port 8001)

**Di WSL Ubuntu:**
```bash
cd backend
source venv/bin/activate  # Aktifkan virtual environment
python server.py
```

**Atau di Windows PowerShell:**
```powershell
cd backend
python server.py
```

Backend akan berjalan di: `http://localhost:8001`

**Verifikasi backend berjalan:**
- Buka browser: `http://localhost:8001/docs`
- Harus muncul halaman Swagger API documentation

---

### 2. Jalankan Frontend Server (Port 3000)

**Buka terminal baru (jangan tutup backend):**

```powershell
cd frontend
npm start
```

Frontend akan berjalan di: `http://localhost:3000`

**Verifikasi frontend berjalan:**
- Buka browser: `http://localhost:3000`
- Harus muncul halaman login

---

## Troubleshooting

### Port 3000 atau 8001 sudah digunakan?

**Kill proses di port 3000:**
```powershell
netstat -ano | findstr :3000
# Catat PID, lalu:
taskkill /PID <PID> /F
```

**Kill proses di port 8001:**
```powershell
netstat -ano | findstr :8001
# Catat PID, lalu:
taskkill /PID <PID> /F
```

### Backend tidak bisa konek ke MongoDB?

Pastikan MongoDB berjalan:
```powershell
# Cek MongoDB service
Get-Service MongoDB
```

Jika tidak berjalan:
```powershell
Start-Service MongoDB
```

### Frontend tidak bisa konek ke backend?

1. Pastikan backend berjalan di `http://localhost:8001`
2. Cek di browser console (F12) untuk error CORS atau connection
3. Pastikan tidak ada firewall yang memblokir port 8001

---

## Urutan Menjalankan Server

1. **Pertama:** Jalankan Backend (port 8001)
2. **Kedua:** Jalankan Frontend (port 3000)
3. **Ketiga:** Buka browser ke `http://localhost:3000`

**PENTING:** Jangan tutup terminal backend saat menggunakan aplikasi!

---

## Quick Start Scripts

### Windows PowerShell - Jalankan Backend:
```powershell
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring\backend"
python server.py
```

### Windows PowerShell - Jalankan Frontend (Terminal Baru):
```powershell
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring\frontend"
npm start
```

---

## Status Server

- ✅ Backend berjalan jika: `http://localhost:8001/docs` bisa diakses
- ✅ Frontend berjalan jika: `http://localhost:3000` bisa diakses
- ❌ ERR_CONNECTION_RESET = Backend tidak berjalan

