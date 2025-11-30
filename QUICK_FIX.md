# ⚡ Quick Fix: ERR_CONNECTION_REFUSED

## Masalah
Frontend sudah berjalan di `http://localhost:3000`, tapi backend tidak berjalan di `http://localhost:8001`.

Error di console:
```
GET http://localhost:8001/api/health net::ERR_CONNECTION_REFUSED
```

## Solusi Cepat

### **Jalankan Backend Server SEKARANG:**

**Buka Terminal/PowerShell baru dan jalankan:**

```powershell
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring\backend"
python server.py
```

**Atau gunakan script:**
```powershell
.\start-backend.ps1
```

**Tunggu sampai muncul:**
```
INFO:     Uvicorn running on http://0.0.0.0:8001
INFO:     Application startup complete.
```

---

## ✅ Verifikasi

1. **Backend berjalan:** Buka `http://localhost:8001/docs` → Harus muncul Swagger UI
2. **Refresh browser** di `http://localhost:3000`
3. **Error harus hilang** dan halaman login muncul

---

## ⚠️ Catatan

- **Jangan tutup terminal backend** saat menggunakan aplikasi
- Backend harus jalan **bersamaan** dengan frontend
- Jika masih error, **restart browser** setelah backend jalan

---

## 🔍 Troubleshooting

**Jika backend tidak bisa jalan:**

1. **Cek MongoDB berjalan:**
   ```powershell
   Get-Service MongoDB
   ```

2. **Install dependencies jika perlu:**
   ```powershell
   cd backend
   pip install -r requirements.txt
   ```

3. **Cek port 8001 tidak digunakan:**
   ```powershell
   netstat -ano | findstr :8001
   ```

