# 🚀 Quick Start - Menjalankan Backend

## ✅ Dependencies Sudah Terinstall!

Semua dependencies sudah berhasil diinstall. Sekarang Anda bisa menjalankan backend.

## 📝 Cara Menjalankan:

### Di Terminal PowerShell:

```powershell
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring\backend"
python server.py
```

### Atau dengan uvicorn langsung:

```powershell
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring\backend"
python -m uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

## ✅ Verifikasi Server Berjalan:

Setelah menjalankan, Anda akan melihat output seperti:
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8001
```

## 🌐 Akses Backend:

- **API Documentation**: http://localhost:8001/docs
- **ReDoc**: http://localhost:8001/redoc
- **Base URL**: http://localhost:8001

## 🔑 Default Login:

- **Username**: `admin`
- **Password**: `admin123`

## ⚠️ Catatan:

1. **Pastikan MongoDB berjalan** sebelum menjalankan backend
2. Jika port 8001 sudah digunakan, ubah port di `server.py` line 1906
3. Gunakan `--reload` flag untuk auto-reload saat development

---

**Backend sudah siap digunakan! 🎉**

