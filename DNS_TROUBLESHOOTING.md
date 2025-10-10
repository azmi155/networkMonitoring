# 🔧 DNS Resolution & Connection Troubleshooting Guide

## Error: "Name or service not known"

Jika Anda melihat error ini di logs:
```
ERROR:__main__:Failed to connect to Mikrotik id9.tunnel.my.id:13003: [Errno -2] Name or service not known
```

Sistem sekarang sudah dilengkapi dengan **automatic retry, DNS caching, dan fallback mechanisms**.

---

## 🚀 Fitur DNS Resolution yang Sudah Diimplementasikan

### 1. **Automatic Retry with Exponential Backoff**
- DNS lookup akan di-retry 3x sebelum fail
- Delay 1 detik antara retry
- Logs untuk setiap attempt

**Log Example:**
```
WARNING:server:DNS resolution attempt 1 failed for id9.tunnel.my.id, retrying...
INFO:server:DNS resolved and cached: id9.tunnel.my.id -> 8.215.35.152
INFO:server:✓ Successfully connected to Mikrotik at 8.215.35.152:13003
```

---

### 2. **DNS Caching (5 minutes TTL)**
- Hasil DNS lookup di-cache selama 5 menit
- Mengurangi DNS failures untuk repeated connections
- Cache otomatis expire dan refresh

**Benefits:**
- ✅ Faster subsequent connections
- ✅ Reduced DNS server load
- ✅ More reliable connections
- ✅ Fallback to stale cache if DNS fails

**Cache Status:**
```bash
# Check DNS cache via health endpoint
curl http://localhost:8001/api/health

Response:
{
  "dns_cache": {
    "size": 3,
    "ttl_seconds": 300,
    "entries": ["id9.tunnel.my.id", "router.example.com"]
  }
}
```

---

### 3. **IP Detection & Bypass**
- Sistem otomatis detect jika input adalah IP address
- Bypass DNS lookup untuk IP langsung
- Lebih cepat untuk IP-based connections

**Code Logic:**
```python
# Check if host is IP
socket.inet_aton(host)  # Valid IP? Skip DNS
```

---

### 4. **Stale Cache Fallback**
- Jika DNS lookup gagal, gunakan cached IP lama
- Berguna saat DNS server temporary down
- Warning di logs untuk monitoring

**Log Example:**
```
ERROR:server:DNS resolution failed for id9.tunnel.my.id after 3 attempts
WARNING:server:Using stale DNS cache for id9.tunnel.my.id: 8.215.35.152
INFO:server:✓ Successfully connected to Mikrotik at 8.215.35.152:13003
```

---

## 🔍 Troubleshooting Steps

### Step 1: Check DNS Resolution Locally

**Test dari server:**
```bash
# Using nslookup
nslookup id9.tunnel.my.id

# Using dig
dig id9.tunnel.my.id

# Using host
host id9.tunnel.my.id

# Using ping
ping -c 1 id9.tunnel.my.id
```

**Expected Output:**
```
Server:		8.8.8.8
Address:	8.8.8.8#53

Non-authoritative answer:
Name:	id9.tunnel.my.id
Address: 8.215.35.152
```

---

### Step 2: Check Network Connectivity

**Test connection to resolved IP:**
```bash
# Test if port is open
telnet 8.215.35.152 13003

# Or using nc
nc -zv 8.215.35.152 13003

# Or using curl for API port
curl -v telnet://8.215.35.152:13003
```

**Expected Output:**
```
Connection to 8.215.35.152 13003 port [tcp/*] succeeded!
```

---

### Step 3: Verify DNS Server Configuration

**Check system DNS:**
```bash
# Check /etc/resolv.conf
cat /etc/resolv.conf

# Should contain valid nameservers
nameserver 8.8.8.8
nameserver 8.8.4.4
```

**If missing or wrong:**
```bash
# Temporary fix
echo "nameserver 8.8.8.8" | sudo tee -a /etc/resolv.conf
echo "nameserver 8.8.4.4" | sudo tee -a /etc/resolv.conf

# Restart networking
sudo systemctl restart systemd-resolved
```

---

### Step 4: Clear DNS Cache (if needed)

**Backend API Method:**
```bash
curl -X POST "http://localhost:8001/api/devices/clear-dns-cache" \
  -H "Authorization: Bearer YOUR_TOKEN"

Response:
{
  "message": "DNS cache cleared successfully",
  "entries_cleared": 5
}
```

**System DNS Cache:**
```bash
# For systemd-resolved
sudo systemd-resolve --flush-caches

# For nscd
sudo /etc/init.d/nscd restart

# For dnsmasq
sudo /etc/init.d/dnsmasq restart
```

---

### Step 5: Check Backend Logs

**View DNS resolution logs:**
```bash
# Real-time logs
tail -f /var/log/supervisor/backend.err.log | grep -E "DNS|Resolved|connect"

# Last 50 DNS-related logs
tail -n 100 /var/log/supervisor/backend.err.log | grep -E "DNS|Resolved"
```

**What to look for:**
- ✅ `INFO:server:Resolved id9.tunnel.my.id to 8.215.35.152`
- ✅ `INFO:server:✓ Successfully connected to Mikrotik`
- ❌ `ERROR:server:DNS resolution failed`
- ⚠️ `WARNING:server:Using stale DNS cache`

---

## 🛠️ Common Issues & Solutions

### Issue 1: DNS Timeout

**Symptoms:**
```
WARNING:server:DNS resolution attempt 1 failed, retrying...
ERROR:server:DNS resolution failed after 3 attempts
```

**Solutions:**
1. **Check DNS server availability:**
   ```bash
   ping 8.8.8.8
   ```

2. **Try alternative DNS:**
   ```bash
   # Google DNS
   nameserver 8.8.8.8
   nameserver 8.8.4.4
   
   # Cloudflare DNS
   nameserver 1.1.1.1
   nameserver 1.0.0.1
   ```

3. **Check firewall rules:**
   ```bash
   sudo iptables -L -n | grep 53
   ```

---

### Issue 2: Intermittent DNS Failures

**Symptoms:**
- Sometimes connects, sometimes fails
- Random "name or service not known" errors

**Solutions:**
1. **DNS cache helps! (Already implemented)**
   - Stale cache fallback active
   - 5-minute TTL reduces lookups

2. **Check network stability:**
   ```bash
   # Monitor packet loss
   mtr -c 100 id9.tunnel.my.id
   
   # Check DNS consistency
   for i in {1..10}; do nslookup id9.tunnel.my.id; sleep 1; done
   ```

3. **Use local DNS cache (optional):**
   ```bash
   # Install dnsmasq
   sudo apt-get install dnsmasq
   
   # Configure as local cache
   sudo systemctl enable dnsmasq
   sudo systemctl start dnsmasq
   ```

---

### Issue 3: Connection Works but Slow

**Symptoms:**
- DNS resolves successfully
- Connection established but takes 10-15 seconds

**Solutions:**
1. **DNS already cached (check TTL):**
   ```bash
   curl http://localhost:8001/api/health
   # Check dns_cache.size > 0
   ```

2. **Network latency check:**
   ```bash
   ping -c 10 8.215.35.152
   # Check avg round-trip time
   ```

3. **Increase connection timeout (already set to 15s):**
   - Backend timeout: 15 seconds
   - Sufficient for most tunnel/VPN scenarios

---

### Issue 4: Device Shows Offline Despite Working DNS

**Symptoms:**
- DNS resolves: ✅
- Device shows offline: ❌

**Solutions:**
1. **Check RouterOS API service:**
   ```
   # Login to Mikrotik
   /ip service print
   
   # Ensure API is enabled
   /ip service set api disabled=no
   /ip service set api-ssl disabled=no
   ```

2. **Verify credentials:**
   - Username correct?
   - Password correct?
   - User has API access?

3. **Check firewall rules:**
   ```
   /ip firewall filter print
   # Ensure API port not blocked
   ```

4. **Test manual connection:**
   ```bash
   # Using telnet
   telnet id9.tunnel.my.id 13003
   ```

---

## 📊 Monitoring & Alerts

### Backend Health Check

**Endpoint:**
```bash
GET /api/health
```

**Response includes DNS cache status:**
```json
{
  "status": "online",
  "database": "connected",
  "dns_cache": {
    "size": 3,
    "ttl_seconds": 300,
    "entries": ["id9.tunnel.my.id", "router.example.com", "mikrotik.local"]
  },
  "version": "1.0.1"
}
```

**Setup Monitoring:**
```bash
# Check every 5 minutes
*/5 * * * * curl -s http://localhost:8001/api/health | jq '.dns_cache.size'
```

---

### Log Monitoring

**Setup alerting for DNS failures:**
```bash
# Create alert script
cat > /usr/local/bin/dns-alert.sh << 'EOF'
#!/bin/bash
ERROR_COUNT=$(grep "DNS resolution failed" /var/log/supervisor/backend.err.log | tail -n 100 | wc -l)
if [ $ERROR_COUNT -gt 10 ]; then
  echo "DNS failures detected: $ERROR_COUNT in last 100 logs"
  # Send notification (email, Telegram, etc.)
fi
EOF

chmod +x /usr/local/bin/dns-alert.sh

# Add to crontab
*/10 * * * * /usr/local/bin/dns-alert.sh
```

---

## 🎯 Best Practices

### 1. Use Static IP When Possible
- For local network devices, use IP directly
- Avoids DNS dependency
- Faster connections

### 2. Regular DNS Cache Health Check
```bash
# Weekly cache clear (during maintenance window)
0 2 * * 0 curl -X POST http://localhost:8001/api/devices/clear-dns-cache
```

### 3. Monitor DNS Resolution Time
- Normal: < 100ms
- Acceptable: < 1000ms
- Issue: > 2000ms

### 4. Backup DNS Servers
- Primary: 8.8.8.8 (Google)
- Secondary: 1.1.1.1 (Cloudflare)
- Tertiary: Local router DNS

### 5. Document Working IPs
Keep list of resolved IPs for critical devices:
```
id9.tunnel.my.id = 8.215.35.152
router.example.com = 192.168.1.1
mikrotik-main.local = 10.0.0.1
```

---

## 🔐 Security Considerations

### DNS Hijacking Prevention
1. Use DNSSEC when available
2. Monitor for IP changes
3. Alert on unexpected resolutions

### DNS Cache Poisoning
- 5-minute TTL limits exposure
- Regular cache refresh
- Verify connections after DNS changes

---

## 📈 Performance Optimization

### Current Implementation:
- ✅ 3 retry attempts
- ✅ 5-minute DNS cache
- ✅ Stale cache fallback
- ✅ IP address bypass
- ✅ 15-second connection timeout

### Future Enhancements:
- Background DNS refresh before cache expiry
- Multiple DNS server fallback
- Geographic DNS server selection
- DNS resolution metrics dashboard

---

## 🆘 Emergency Procedures

### If All DNS Fails:

1. **Use IP directly in device config:**
   ```
   Instead of: id9.tunnel.my.id:13003
   Use: 8.215.35.152:13003
   ```

2. **Add to /etc/hosts (temporary):**
   ```bash
   echo "8.215.35.152 id9.tunnel.my.id" | sudo tee -a /etc/hosts
   ```

3. **Restart backend:**
   ```bash
   sudo supervisorctl restart backend
   ```

4. **Clear all caches:**
   ```bash
   curl -X POST http://localhost:8001/api/devices/clear-dns-cache
   sudo systemd-resolve --flush-caches
   ```

---

**Version**: 1.0.1  
**Last Updated**: 2025-10-10  
**DNS Cache TTL**: 300 seconds (5 minutes)  
**Max Retry Attempts**: 3  
**Connection Timeout**: 15 seconds  
**Status**: ✅ Production Ready with Auto-Recovery
