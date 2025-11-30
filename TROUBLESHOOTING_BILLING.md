# Troubleshooting Billing Endpoint 404 Error

## Masalah
Endpoint `/api/clients/{client_id}/bill` mengembalikan 404 Not Found.

## Solusi

### 1. Restart Backend Server
**PENTING**: Setelah menambahkan endpoint baru, backend server HARUS di-restart.

```bash
# Hentikan server yang sedang berjalan (Ctrl+C)
# Kemudian jalankan lagi:
cd backend
python server.py
# atau
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

### 2. Verifikasi Endpoint Terdaftar
Buka browser dan akses:
```
http://localhost:8001/docs
```

Cari endpoint:
- `POST /api/clients/{client_id}/bill`
- `POST /api/clients/{client_id}/mark-paid`

Jika endpoint tidak muncul di docs, berarti ada masalah dengan kode.

### 3. Test Endpoint Manual
Gunakan curl atau Postman untuk test:

```bash
# Pastikan sudah login dulu dan dapat token
curl -X POST "http://localhost:8001/api/clients/69197d07244e42d29f93a534/bill" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### 4. Cek Log Backend
Saat klik tombol "Buat Tagihan", cek log backend. Seharusnya muncul:
```
INFO: Generating bill for client_id: 69197d07244e42d29f93a534 (type: <class 'str'>)
INFO: Client found by id field: True/False
```

Jika tidak muncul log sama sekali, berarti request tidak sampai ke endpoint.

### 5. Cek Client ID
Pastikan client ID yang dikirim valid:
- Format: 24 karakter hex (ObjectId MongoDB)
- Atau string ID yang sudah ada di database

### 6. Cek Authentication
Pastikan token JWT valid dan tidak expired. Cek di browser console:
```javascript
localStorage.getItem('token')
```

## Endpoint yang Tersedia

1. `POST /api/clients/{client_id}/bill` - Buat tagihan bulanan
2. `POST /api/clients/{client_id}/mark-paid` - Tandai pembayaran sebagai lunas
3. `POST /api/clients/{client_id}/sync-bytes` - Sync byte usage
4. `POST /api/clients/{client_id}/sync-pppoe` - Sync ke PPPoE

## Jika Masih Error

1. Cek apakah backend server berjalan di port 8001
2. Cek apakah ada error di console backend
3. Cek apakah MongoDB connection berfungsi
4. Cek apakah JWT token valid

