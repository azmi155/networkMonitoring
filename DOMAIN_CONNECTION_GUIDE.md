# 🌐 Panduan Koneksi Domain untuk Perangkat Mikrotik

## Fitur Baru: Domain Name Support ✅

Sistem sekarang mendukung koneksi ke perangkat Mikrotik menggunakan **domain name** selain IP address tradisional.

---

## 📋 Format yang Didukung

### 1. **IP Address Standar**
```
192.168.1.1
```
- Port default: 8728 (RouterOS API)

### 2. **Domain Name**
```
mikrotik.example.com
router.mydomain.id
```
- Port default: 8728 (RouterOS API)

### 3. **Domain dengan Custom Port**
```
mikrotik.example.com:5603
tunnel.mydomain.id:9000
id9.tunnel.my.id:5603
```
- Port akan otomatis di-parse dari domain

### 4. **IP Address dengan Custom Port**
```
192.168.1.1:8729
10.0.0.1:9000
```

---

## 🔧 Cara Menggunakan

### Di Form "Tambah Perangkat":

1. **Nama Perangkat**: Masukkan nama deskriptif
   ```
   Router-Tunnel-1
   ```

2. **Tipe Perangkat**: Pilih "Mikrotik"

3. **IP Address / Domain**: Masukkan salah satu dari:
   - IP: `192.168.1.1`
   - Domain: `router.example.com`
   - Domain + Port: `router.example.com:5603`

4. **Username**: Username RouterOS
   ```
   admin
   ```

5. **Password**: Password RouterOS
   ```
   your-password
   ```

6. **API Port**: 
   - Biarkan `8728` jika tidak ada port di domain
   - Atau kosongkan jika sudah ada port di domain (contoh: `domain.com:5603`)

7. Klik **"Test Connection"** untuk verifikasi sebelum menyimpan

---

## 🔍 Cara Kerja DNS Resolution

Backend akan otomatis:
1. ✅ Parse domain dan port dari input
2. ✅ Resolve domain ke IP address menggunakan DNS
3. ✅ Connect ke IP yang di-resolve dengan port yang benar
4. ✅ Log informasi resolution untuk troubleshooting

### Contoh Log:
```
INFO:server:Resolved id9.tunnel.my.id to 8.215.35.152
INFO:server:Successfully connected to Mikrotik at 8.215.35.152:5603
```

---

## ⚠️ Troubleshooting

### 1. **"DNS resolution failed"**
**Penyebab**: Domain tidak bisa di-resolve
**Solusi**: 
- Pastikan domain valid dan accessible
- Cek koneksi internet
- Coba ping domain dari server: `ping domain.com`

### 2. **"Connection refused"**
**Penyebab**: Port tidak terbuka atau RouterOS API tidak aktif
**Solusi**:
- Pastikan RouterOS API service aktif di Mikrotik
- Cek firewall rules
- Verifikasi port yang benar

### 3. **"Connection timeout"**
**Penyebab**: Device offline atau firewall memblokir
**Solusi**:
- Cek status perangkat
- Verifikasi port forwarding (jika menggunakan tunnel)
- Cek firewall rules di server dan device

### 4. **Port Tidak Benar**
**Gejala**: Device dengan port custom tidak connect
**Solusi**:
- Gunakan format `domain.com:port` di field IP Address
- ATAU gunakan field API Port terpisah
- Jangan duplikat port di kedua field

---

## 📝 Contoh Konfigurasi Lengkap

### Contoh 1: Mikrotik Lokal
```
Nama: Router-Office
IP/Domain: 192.168.1.1
Username: admin
Password: admin123
API Port: 8728 (default)
```

### Contoh 2: Mikrotik dengan Tunnel Custom Port
```
Nama: Router-Tunnel
IP/Domain: id9.tunnel.my.id:5603
Username: admin
Password: secretpass
API Port: (kosongkan, sudah ada di domain)
```

### Contoh 3: Mikrotik dengan Domain
```
Nama: Router-Cloud
IP/Domain: mikrotik.mydomain.com
Username: operator
Password: mypassword
API Port: 8728
```

---

## 🚀 Fitur Tambahan

### Test Connection
Sebelum menyimpan device, gunakan tombol **"Test Connection"** untuk:
- ✅ Verifikasi DNS resolution
- ✅ Test koneksi ke device
- ✅ Ambil informasi sistem (uptime, CPU, memory)
- ✅ Pastikan credentials benar

### Response Test Connection:
```json
{
  "success": true,
  "message": "Koneksi Mikrotik berhasil ke id9.tunnel.my.id:5603 (resolved to 8.215.35.152)",
  "device_info": {
    "host": "id9.tunnel.my.id (resolved to 8.215.35.152)",
    "port": "5603",
    "uptime": "2d1h30m",
    "cpu_load": "15%",
    "memory_usage": "45.2%"
  }
}
```

---

## 🔐 Keamanan

### Best Practices:
1. **Gunakan HTTPS/TLS** jika memungkinkan (tunnel dengan SSL)
2. **Strong passwords** untuk RouterOS accounts
3. **Firewall rules** untuk membatasi akses ke RouterOS API
4. **Port non-standard** untuk mengurangi scanning attacks
5. **VPN/Tunnel** untuk akses remote yang aman

---

## 📊 Monitoring

Setelah device ditambahkan dengan domain:
- Status monitoring berjalan otomatis setiap 30 detik
- DNS resolution dilakukan setiap kali monitoring
- Error logs tersimpan untuk troubleshooting
- Notifikasi Telegram untuk device down

---

## ❓ FAQ

**Q: Apakah bisa menggunakan subdomain?**
A: Ya, format apapun yang valid DNS-wise: `router.subdomain.example.com`

**Q: Apakah IPv6 didukung?**
A: Ya, IPv6 address didukung dalam format standar

**Q: Bagaimana jika DNS berubah?**
A: Resolution dilakukan setiap kali connect, jadi perubahan DNS otomatis terdeteksi

**Q: Apakah bisa menggunakan /etc/hosts?**
A: Ya, sistem akan respect /etc/hosts untuk local DNS

**Q: Port apa yang perlu dibuka?**
A: Default RouterOS API port adalah 8728 (atau custom port Anda)

---

## 🆘 Support

Jika mengalami masalah:
1. Check backend logs: `tail -f /var/log/supervisor/backend.err.log`
2. Verify DNS: `nslookup domain.com` atau `dig domain.com`
3. Test connectivity: `telnet domain.com port`
4. Check RouterOS API: Login ke Mikrotik WebFig/WinBox

---

**Version**: 1.0  
**Last Updated**: 2025-10-10  
**Status**: ✅ Production Ready
