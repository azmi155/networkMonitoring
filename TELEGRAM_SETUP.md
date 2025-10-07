# Setup Notifikasi Telegram

Panduan lengkap untuk mengatur notifikasi Telegram di Network Monitoring System.

## 🤖 Membuat Telegram Bot

### Langkah 1: Buat Bot Baru
1. Buka aplikasi Telegram
2. Cari dan chat dengan **@BotFather**
3. Ketik `/newbot`
4. Ikuti instruksi untuk memberi nama bot
5. Dapatkan **Bot Token** (simpan dengan aman)

```
Contoh Token: 123456789:ABCdefGHIjklMNOpqrsTUVwxyz
```

### Langkah 2: Dapatkan Chat ID
Ada beberapa cara untuk mendapatkan Chat ID:

#### Metode 1: Menggunakan @userinfobot
1. Cari dan chat dengan **@userinfobot**
2. Bot akan mengirimkan Chat ID Anda
3. Simpan Chat ID tersebut

#### Metode 2: Menggunakan API Telegram
1. Kirim pesan ke bot yang telah dibuat
2. Buka URL berikut di browser (ganti BOT_TOKEN):
```
https://api.telegram.org/botBOT_TOKEN/getUpdates
```
3. Cari `"chat":{"id":CHAT_ID}`

#### Metode 3: Grup/Channel
Untuk grup atau channel:
1. Tambahkan bot ke grup/channel
2. Berikan admin permission
3. Gunakan metode API di atas untuk mendapatkan Chat ID grup

## ⚙️ Konfigurasi di Aplikasi

### Edit File Environment
Edit file `/app/backend/.env`:

```env
# Telegram Configuration
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
TELEGRAM_CHAT_ID=-1001234567890
```

### Restart Backend Service
```bash
sudo supervisorctl restart backend
```

## 📱 Jenis Notifikasi

Sistem akan mengirimkan notifikasi untuk:

### 🚨 Alert Perangkat
- Device offline/online
- CPU usage tinggi
- Memory usage tinggi
- Interface down

### 🔧 Maintenance
- Maintenance dijadwalkan
- Maintenance dimulai
- Maintenance selesai

### 📊 System Events
- Device baru ditambahkan
- User baru terdaftar
- Backup selesai

## 🛠️ Testing Notifikasi

### Test Manual via API
Gunakan curl untuk test notifikasi:

```bash
curl -X POST \
  "https://api.telegram.org/bot{BOT_TOKEN}/sendMessage" \
  -H "Content-Type: application/json" \
  -d '{
    "chat_id": "{CHAT_ID}",
    "text": "🔔 Test notifikasi dari Network Monitoring System"
  }'
```

### Test via Aplikasi
1. Login ke sistem monitoring
2. Tambah device baru
3. Cek Telegram untuk notifikasi

## 🎨 Customize Pesan

### Format Pesan Standard
Pesan menggunakan format HTML:

```html
🆕 <b>Device Baru</b>
Nama: Router-01
IP: 192.168.1.1
Status: Online
Waktu: 2024-01-15 14:30:00
```

### Emoji yang Digunakan
- 🆕 Device baru
- 🚨 Alert/Error
- ✅ Status normal
- 🔧 Maintenance
- 📊 Report
- 💡 Info
- ⚠️ Warning

## 🔐 Keamanan

### Best Practices
1. **Jangan share Bot Token** - Token ini seperti password
2. **Gunakan grup private** - Jangan kirim notifikasi ke grup public
3. **Rotate token berkala** - Ganti token setiap 6 bulan
4. **Monitor penggunaan** - Cek log notifikasi secara rutin

### Pembatasan Bot
1. Set commands yang diizinkan
2. Batasi akses hanya admin
3. Gunakan webhook untuk security

## 🔧 Troubleshooting

### Notifikasi tidak terkirim
1. **Check Bot Token**:
   ```bash
   curl "https://api.telegram.org/bot{BOT_TOKEN}/getMe"
   ```

2. **Check Chat ID**:
   - Pastikan Chat ID benar
   - Untuk grup, pastikan dimulai dengan `-`

3. **Check Permission**:
   - Bot harus bisa mengirim pesan ke chat
   - Untuk grup, bot butuh admin permission

### Error "Forbidden: bot was blocked by the user"
- User memblokir bot
- Start ulang chat dengan bot

### Error "Bad Request: chat not found"
- Chat ID salah
- Bot belum pernah chat dengan user
- Untuk grup, bot belum ditambahkan

## 📊 Monitoring Notifikasi

### Check Log Backend
```bash
tail -f /var/log/supervisor/backend.*.log | grep telegram
```

### Check Telegram API Status
```bash
curl "https://api.telegram.org/bot{BOT_TOKEN}/getUpdates"
```

## 🚀 Advanced Setup

### Webhook Setup (Production)
Untuk production, gunakan webhook instead of polling:

```python
# Set webhook
webhook_url = "https://yourdomain.com/telegram/webhook"
requests.post(
    f"https://api.telegram.org/bot{bot_token}/setWebhook",
    json={"url": webhook_url}
)
```

### Multiple Chat Targets
Untuk mengirim ke multiple chat:

```env
TELEGRAM_CHAT_ID=-1001234567890,-1001234567891,@channel_name
```

### Custom Templates
Edit template notifikasi di `server.py`:

```python
def format_device_alert(device_name, status):
    return f"""
🚨 <b>ALERT</b> 🚨
Device: <code>{device_name}</code>
Status: {status}
Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
"""
```

## 📋 Checklist Setup

- [ ] Bot dibuat via @BotFather
- [ ] Bot Token disimpan
- [ ] Chat ID didapatkan
- [ ] Environment file diupdate
- [ ] Backend service restart
- [ ] Test notifikasi berhasil
- [ ] Monitor log tidak ada error

## 📞 Support

Jika mengalami masalah:
1. Check dokumentasi Telegram Bot API
2. Verify semua konfigurasi
3. Check log aplikasi
4. Test manual via curl

---

**Happy Monitoring! 🚀**