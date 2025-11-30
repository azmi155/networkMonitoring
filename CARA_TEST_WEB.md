# 🧪 Panduan Test Web Application

## 📋 Daftar File Test

1. **`test_web_comprehensive.py`** - Test otomatis Python untuk backend dan frontend
2. **`test_frontend.html`** - Test interaktif di browser untuk frontend
3. **`TEST_RESULTS.md`** - Laporan hasil test terbaru

---

## 🚀 Cara Menjalankan Test

### Prasyarat
1. **Backend server harus berjalan** di http://localhost:8001
2. **Frontend server harus berjalan** di http://localhost:3000
3. **MongoDB harus berjalan** (untuk test database)

### 1. Test Otomatis (Python)

```powershell
# Pastikan berada di directory project
cd "C:\Users\IT\Documents\Uji Coba\networkMonitoring"

# Jalankan test
python test_web_comprehensive.py
```

**Hasil:**
- Test akan menampilkan hasil real-time di console
- Laporan akan disimpan di file `test_report_YYYYMMDD_HHMMSS.txt`
- Success rate akan ditampilkan di akhir

**Yang Di-test:**
- ✅ Backend server connectivity
- ✅ API endpoints structure
- ✅ Authentication endpoints
- ✅ Protected endpoints (dengan token)
- ✅ CORS configuration
- ✅ Frontend build status
- ✅ Frontend server connectivity
- ✅ Database connection

### 2. Test Interaktif (Browser)

1. **Pastikan backend dan frontend server berjalan**

2. **Buka file `test_frontend.html` di browser**
   - Double-click file tersebut, atau
   - Buka melalui browser: `file:///C:/Users/IT/Documents/Uji Coba/networkMonitoring/test_frontend.html`

3. **Klik tombol "▶ Jalankan Semua Test"**

4. **Lihat hasil test:**
   - Test akan berjalan secara otomatis
   - Hasil akan ditampilkan dengan warna:
     - 🟢 Hijau = Pass
     - 🔴 Merah = Fail
     - 🟡 Kuning = Warning
   - Summary akan ditampilkan di bawah

**Yang Di-test:**
- ✅ Connectivity (Backend, Frontend, API Docs)
- ✅ Authentication (Login endpoints)
- ✅ API Endpoints (Devices, Clients, Billing, dll)
- ✅ Frontend Components (LocalStorage, Fetch API, dll)

---

## 📊 Interpretasi Hasil

### Status Test

- **[PASS] / ✅** - Test berhasil, tidak ada masalah
- **[FAIL] / ❌** - Test gagal, ada masalah yang perlu diperbaiki
- **[WARN] / ⚠️** - Test menghasilkan warning, mungkin normal atau perlu perhatian

### Success Rate

- **90-100%** - Excellent ✅
- **80-89%** - Good ✅
- **70-79%** - Fair ⚠️
- **<70%** - Poor ❌

---

## 🔧 Troubleshooting

### Backend tidak berjalan
```powershell
# Jalankan backend
cd backend
python server.py
# atau
.\start-backend.ps1
```

### Frontend tidak berjalan
```powershell
# Jalankan frontend
cd frontend
npm start
# atau
.\start-frontend.ps1
```

### Test gagal dengan error connection
- Pastikan backend berjalan di port 8001
- Pastikan frontend berjalan di port 3000
- Check firewall settings
- Check apakah port sudah digunakan aplikasi lain

### Test authentication gagal
- Pastikan MongoDB berjalan
- Check apakah user admin sudah dibuat
- Default credentials: `admin` / `admin123`

### Test database connection warning
- Ini normal jika endpoint memerlukan authentication
- Test akan tetap berjalan, hanya warning saja

---

## 📝 Test Manual yang Disarankan

Setelah test otomatis berhasil, lakukan test manual:

### 1. Login Flow
- [ ] Buka http://localhost:3000
- [ ] Login dengan admin/admin123
- [ ] Verifikasi redirect ke dashboard
- [ ] Test logout

### 2. Dashboard
- [ ] Verifikasi semua widget
- [ ] Check real-time data
- [ ] Test refresh data

### 3. Device Management
- [ ] List devices
- [ ] Add new device
- [ ] Edit device
- [ ] Delete device
- [ ] Test device status

### 4. Client Management
- [ ] List clients
- [ ] Add client
- [ ] Edit client
- [ ] Delete client
- [ ] Test client search/filter

### 5. Billing System
- [ ] List packages
- [ ] Create package
- [ ] List invoices
- [ ] Generate invoice
- [ ] Test payment tracking

### 6. Network Topology
- [ ] View topology
- [ ] Test different layouts
- [ ] Test device positioning
- [ ] Test zoom/pan

### 7. Network Tools
- [ ] Test ping
- [ ] Test traceroute
- [ ] Test DNS lookup

### 8. Settings
- [ ] Test user management
- [ ] Test system settings
- [ ] Test Telegram configuration

---

## 🎯 Best Practices

1. **Jalankan test sebelum commit code**
2. **Jalankan test setelah perubahan besar**
3. **Jalankan test setelah update dependencies**
4. **Review test results secara berkala**
5. **Update test script jika ada fitur baru**

---

## 📞 Support

Jika ada masalah dengan test:
1. Check log error di console
2. Check file test report yang dihasilkan
3. Pastikan semua server berjalan
4. Check network connectivity
5. Review dokumentasi di README.md

---

**Happy Testing! 🚀**

