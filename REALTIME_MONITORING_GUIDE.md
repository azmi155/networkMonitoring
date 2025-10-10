# 📊 Panduan Real-time Client Monitoring & Voucher Sync

## Fitur Baru yang Ditambahkan ✅

### 1. Real-time Client Monitoring dari Mikrotik
Dashboard sekarang menampilkan **jumlah client aktif secara real-time** langsung dari perangkat Mikrotik, bukan hanya dari database.

### 2. Profile Hotspot Tersinkronisasi dengan Billing Packages
Voucher generation sekarang otomatis menggunakan data dari billing packages untuk memastikan konsistensi.

---

## 📡 Real-time Client Monitoring

### Tampilan Dashboard:

**Stats Card "Client Aktif (Real-time)":**
```
165 Client Aktif
🔥 Hotspot: 124 | 🌐 PPPoE: 41
```

### Cara Kerja:

1. **Auto-refresh setiap 30 detik**
   - Data diambil langsung dari Mikrotik RouterOS API
   - Menampilkan hotspot active users dan PPPoE active users

2. **Data yang Ditampilkan:**
   - **Hotspot Active**: User hotspot yang sedang online
   - **PPPoE Active**: User PPPoE yang sedang terkoneksi
   - **Total**: Kombinasi hotspot + PPPoE

3. **API Endpoint:**
   ```
   GET /api/monitoring/overview
   ```
   
   **Response:**
   ```json
   {
     "total_devices": 2,
     "online_devices": 1,
     "offline_devices": 1,
     "total_clients": 0,
     "active_clients": 0,
     "realtime_active_clients": 165,
     "hotspot_active": 124,
     "pppoe_active": 41,
     "last_updated": "2025-10-10T05:51:52.123456"
   }
   ```

### Detail Active Users API:

**Endpoint untuk detail user yang aktif:**
```
GET /api/clients/active/realtime
```

**Response:**
```json
{
  "summary": {
    "total_active": 165,
    "hotspot_active": 124,
    "pppoe_active": 41,
    "devices_checked": 2,
    "devices_online": 1
  },
  "active_users": [
    {
      "username": "user123",
      "type": "hotspot",
      "ip": "10.0.0.50",
      "uptime": "1h30m",
      "bytes_in": 1234567,
      "bytes_out": 9876543,
      "device_name": "Router-Main",
      "device_ip": "192.168.1.1"
    }
  ],
  "timestamp": "2025-10-10T05:51:52.123456"
}
```

---

## 🎫 Profile Hotspot Sync dengan Billing Packages

### Masalah yang Diperbaiki:
❌ **Sebelumnya**: Profile tidak sinkron dengan paket → voucher gagal dibuat
✅ **Sekarang**: Profile otomatis diverifikasi dengan billing packages

### Cara Kerja:

#### 1. **Verifikasi Profile saat Generate**
Sistem akan memeriksa apakah profile yang dipilih ada di billing packages:

```python
# Verifikasi profile exists
package = db.billing_packages.find_one({
    "name": profile, 
    "service_type": "hotspot"
})

if not package:
    raise HTTPException(
        status_code=400,
        detail="Profile tidak ditemukan di paket billing hotspot"
    )
```

#### 2. **Auto-fill Data dari Package**
Jika time_limit, data_limit, atau price tidak diisi, sistem menggunakan data dari package:

```python
# Auto-set time limit based on bandwidth
if bandwidth_down <= 10:
    time_limit = 3600  # 1 hour
elif bandwidth_down <= 20:
    time_limit = 86400  # 1 day
else:
    time_limit = 604800  # 1 week

# Auto-set price from package
if price == 0:
    price = package.monthly_fee
```

#### 3. **Link Voucher ke Package**
Setiap voucher yang dibuat akan memiliki link ke billing package:

```json
{
  "code": "USER123456",
  "username": "user12345",
  "profile": "Hotspot 1 Jam",
  "package_id": "507f1f77bcf86cd799439011",
  "bandwidth_up": 2,
  "bandwidth_down": 10,
  "price": 5000
}
```

---

## 🚀 Cara Menggunakan

### Setup Billing Packages (Otomatis):

Sistem akan **otomatis membuat default packages** saat pertama kali:

1. **Hotspot 1 Jam**
   - Bandwidth: 2/10 Mbps
   - Price: Rp 5,000
   - Time limit: 1 jam (auto)

2. **Hotspot 1 Hari**
   - Bandwidth: 5/20 Mbps
   - Price: Rp 15,000
   - Time limit: 1 hari (auto)

3. **Hotspot 1 Minggu**
   - Bandwidth: 10/50 Mbps
   - Price: Rp 50,000
   - Time limit: 1 minggu (auto)

### Generate Voucher dengan Profile:

1. **Buka Voucher Management**
   - Navigate ke "Voucher Hotspot"

2. **Click "Generate Voucher"**

3. **Pilih Profile/Paket**
   - Dropdown akan menampilkan semua hotspot packages
   - Contoh: "Hotspot 1 Jam", "Hotspot 1 Hari", dll

4. **Isi Form:**
   ```
   Profile/Paket: Hotspot 1 Jam
   Quantity: 10
   Prefix: USER
   Time Limit: (auto from package)
   Price: (auto from package)
   Validity: 30 hari
   ```

5. **Click "Generate"**
   - Voucher akan dibuat dengan data dari package
   - Notification Telegram akan dikirim

### Response Success:

```json
{
  "message": "Successfully generated 10 vouchers",
  "total_generated": 10,
  "profile": "Hotspot 1 Jam",
  "package_info": {
    "name": "Hotspot 1 Jam",
    "bandwidth": "2/10 Mbps"
  }
}
```

---

## 🔧 Menambah Custom Billing Package

### Via Billing System Page:

1. Navigate ke "Billing System"
2. Click "Tambah Paket Baru"
3. Fill form:
   ```
   Nama: Premium 1 Bulan
   Service Type: Hotspot
   Bandwidth Up: 20 Mbps
   Bandwidth Down: 100 Mbps
   Monthly Fee: 200000
   Description: Paket premium bulanan
   ```
4. Save → Profile otomatis available di voucher generation

---

## 📊 Monitoring Features

### Auto-refresh:
- Dashboard auto-refresh every 30 seconds
- Real-time data dari Mikrotik devices
- Menampilkan last update timestamp

### Manual Refresh:
- Click refresh button untuk update instant
- Tidak perlu reload page

### Multiple Devices:
- Sistem akan check semua Mikrotik devices
- Aggregate data dari multiple routers
- Menampilkan total across all devices

---

## ⚠️ Troubleshooting

### "Profile tidak ditemukan di paket billing"

**Penyebab**: Profile yang dipilih tidak ada di billing packages

**Solusi**:
1. Buka "Billing System"
2. Buat paket baru dengan service_type = "hotspot"
3. Nama paket harus sama dengan profile yang ingin digunakan

### Real-time Client Count = 0

**Penyebab**: 
- Device offline
- Credentials salah
- RouterOS API tidak enabled

**Solusi**:
1. Check device status di "Device Management"
2. Verify credentials di device settings
3. Enable RouterOS API di Mikrotik:
   ```
   /ip service set api-ssl disabled=no
   /ip service set api disabled=no
   ```

### Voucher Generate Timeout

**Penyebab**: Generating terlalu banyak voucher sekaligus

**Solusi**:
- Maximum 1000 vouchers per batch
- Untuk lebih banyak, generate dalam beberapa batch

---

## 📈 Best Practices

### 1. **Naming Convention untuk Packages:**
```
Hotspot [Duration]
PPPoE [Speed]

Contoh:
- Hotspot 1 Jam
- Hotspot 1 Hari
- PPPoE 10Mbps
- PPPoE 50Mbps
```

### 2. **Profile Sync:**
- Gunakan nama yang sama antara Mikrotik profile dan billing package
- Hindari spasi berlebihan atau karakter khusus

### 3. **Monitoring:**
- Check dashboard setiap pagi untuk overview
- Monitor spike di active users
- Setup Telegram notifications untuk alerts

### 4. **Voucher Management:**
- Generate voucher sebelum peak hours
- Gunakan prefix yang jelas (HARIAN, MINGGUAN, dll)
- Validity period sesuaikan dengan business model

---

## 🔔 Telegram Notifications

Sistem otomatis mengirim notifikasi untuk:

1. **Voucher Generation:**
   ```
   🎫 10 voucher berhasil digenerate
   Profile: Hotspot 1 Jam
   Price: Rp 5,000
   ```

2. **Device Status Changes:**
   ```
   ⚠️ Device offline: Router-Main
   📡 Device online: Router-Backup
   ```

---

## 🎯 Performance Tips

1. **Dashboard Loading:**
   - Real-time check hanya dari device pertama yang online
   - Untuk multiple devices, gunakan API endpoint detail

2. **Voucher Generation:**
   - Generate dalam batch 100-500 untuk performa optimal
   - Gunakan background task untuk batch besar

3. **Database Optimization:**
   - Index pada package_id untuk query cepat
   - Regular cleanup expired vouchers

---

## 📚 API Reference

### Get Real-time Overview:
```bash
curl -X GET "http://localhost:8001/api/monitoring/overview" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Get Active Users Detail:
```bash
curl -X GET "http://localhost:8001/api/clients/active/realtime" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Generate Vouchers:
```bash
curl -X POST "http://localhost:8001/api/vouchers/generate" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "profile=Hotspot 1 Jam&quantity=10&prefix=USER&validity_period=30"
```

---

**Version**: 2.0  
**Last Updated**: 2025-10-10  
**Status**: ✅ Production Ready
