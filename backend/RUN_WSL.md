# 🐧 Menjalankan Backend di WSL Ubuntu

## 📋 Prerequisites

- WSL Ubuntu sudah terinstall
- Python 3.11+ terinstall di WSL
- MongoDB berjalan (di WSL atau Windows)

## 🚀 Langkah-Langkah

### 1. Buka Terminal WSL Ubuntu

Buka WSL Ubuntu dari:
- Start Menu → Ubuntu
- Atau ketik `wsl` di PowerShell/CMD

### 2. Masuk ke Folder Backend

```bash
cd "/mnt/c/Users/IT/Documents/Uji Coba/networkMonitoring/backend"
```

**Catatan**: Path di WSL menggunakan format Linux (`/mnt/c/...`)

### 3. Aktifkan Virtual Environment

```bash
source venv/bin/activate
```

Setelah aktif, Anda akan melihat `(venv)` di prompt terminal.

### 4. Install/Update Dependencies

```bash
pip install -r requirements.txt
```

**Jika ada error**, uninstall dulu versi yang tidak kompatibel:
```bash
pip uninstall motor pymongo -y
pip install motor==3.3.2 pymongo==4.6.0
```

### 5. Pastikan MongoDB Berjalan

**Jika MongoDB di Windows:**
- Pastikan MongoDB service berjalan di Windows
- Gunakan connection string: `mongodb://localhost:27017`

**Jika MongoDB di WSL:**
```bash
sudo service mongod start
# atau
sudo systemctl start mongod
```

### 6. Jalankan Backend Server

**Opsi A - Menggunakan server.py:**
```bash
python server.py
```

**Opsi B - Menggunakan uvicorn langsung:**
```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

**Opsi C - Dengan auto-reload (development):**
```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload --reload-dir .
```

## ✅ Verifikasi Server Berjalan

Setelah menjalankan, Anda akan melihat:
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8001 (Press CTRL+C to quit)
```

## 🌐 Akses Backend

Dari browser Windows, akses:
- **API Documentation**: http://localhost:8001/docs
- **ReDoc**: http://localhost:8001/redoc
- **Base URL**: http://localhost:8001

## 🔧 Troubleshooting

### Error: ImportError: cannot import name '_QUERY_OPTIONS'

**Penyebab**: Versi motor dan pymongo tidak kompatibel

**Solusi**:
```bash
pip uninstall motor pymongo -y
pip install motor==3.3.2 pymongo==4.6.0
```

### Error: MongoDB Connection Failed

**Solusi 1 - MongoDB di Windows:**
- Pastikan MongoDB service berjalan
- Gunakan: `mongodb://localhost:27017`

**Solusi 2 - MongoDB di WSL:**
```bash
sudo service mongod start
```

### Error: Port 8001 Already in Use

**Solusi**: Cari dan kill process yang menggunakan port 8001
```bash
sudo lsof -i :8001
sudo kill -9 <PID>
```

Atau ubah port di `server.py`:
```python
uvicorn.run(app, host="0.0.0.0", port=8002)
```

### Error: Module Not Found

**Solusi**: Install dependencies
```bash
pip install -r requirements.txt
```

### Virtual Environment Tidak Aktif

**Solusi**: Aktifkan virtual environment
```bash
source venv/bin/activate
```

## 📝 Catatan Penting

1. **Path di WSL**: Gunakan format Linux (`/mnt/c/...`)
2. **MongoDB**: Bisa di Windows atau WSL, pastikan service berjalan
3. **Port Forwarding**: WSL otomatis forward port ke Windows
4. **Hot Reload**: Gunakan `--reload` flag untuk development
5. **Default Admin**: Username `admin`, Password `admin123`

## 🔑 Default Login

- **Username**: `admin`
- **Password**: `admin123`

---

**Backend siap digunakan di WSL! 🎉**

