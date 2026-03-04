# Panduan Deploy ke VPS

## Prasyarat
- VPS dengan Ubuntu/Debian
- Domain (opsional, bisa pakai IP)
- Node.js akan diinstall di VPS
- Supabase sudah disetup (cloud)

---

## Opsi 1: Deploy dengan Nginx + PM2 (Recommended)

### 1. Setup VPS

```bash
# Update package
sudo apt update && sudo apt upgrade -y

# Install Node.js (v18 LTS)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Git
sudo apt install -y git

# Install Nginx
sudo apt install -y nginx

# Install PM2 (process manager)
sudo npm install -g pm2
```

### 2. Clone Project

```bash
# Buat directory untuk project
sudo mkdir -p /var/www/kasir1
sudo chown $USER:$USER /var/www/kasir1

# Clone atau upload project
cd /var/www/kasir1
git clone <your-repo-url> .
# ATAU upload file via SCP/FTP
```

### 3. Install Dependencies

```bash
cd /var/www/kasir1
npm install
```

### 4. Setup Environment Variables

```bash
# Buat file .env
nano .env
```

Isi dengan:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 5. Build untuk Production

```bash
npm run build
```

Output akan ada di folder `dist/`

### 6. Setup Nginx

```bash
# Buat config Nginx
sudo nano /etc/nginx/sites-available/kasir1
```

Isi dengan:
```nginx
server {
    listen 80;
    server_name your-domain.com;  # Ganti dengan domain atau IP

    root /var/www/kasir1/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript application/json;
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/kasir1 /etc/nginx/sites-enabled/

# Test config
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### 7. Setup PM2 (Optional - untuk dev server)

Jika ingin menjalankan dev server dengan PM2:

```bash
# Start dengan PM2
pm2 start npm --name "kasir1" -- run dev

# Save PM2 config
pm2 save

# Setup PM2 startup
pm2 startup
```

### 8. Setup SSL dengan Let's Encrypt (Recommended)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal sudah otomatis
```

---

## Opsi 2: Deploy dengan Docker

### 1. Buat Dockerfile

```dockerfile
# Build stage
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### 2. Buat nginx.conf untuk Docker

```nginx
server {
    listen 80;
    server_name localhost;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript application/json;
}
```

### 3. Build dan Run Docker

```bash
# Build image
docker build -t kasir1 .

# Run container
docker run -d -p 80:80 --name kasir1-app kasir1
```

### 4. Docker Compose (Optional)

```yaml
version: '3.8'

services:
  kasir1:
    build: .
    ports:
      - "80:80"
    restart: unless-stopped
    environment:
      - VITE_SUPABASE_URL=${VITE_SUPABASE_URL}
      - VITE_SUPABASE_ANON_KEY=${VITE_SUPABASE_ANON_KEY}
```

```bash
# Build .env file
cp .env.example .env
# Edit .env dengan credentials Anda

# Run dengan docker-compose
docker-compose up -d
```

---

## Opsi 3: Deploy dengan Vercel/Netlify (Paling Mudah)

### Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

### Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Deploy
netlify deploy --prod
```

---

## Firewall Setup

```bash
# Allow HTTP
sudo ufw allow 80/tcp

# Allow HTTPS
sudo ufw allow 443/tcp

# Allow SSH
sudo ufw allow 22/tcp

# Enable firewall
sudo ufw enable
```

---

## Monitoring & Maintenance

### Log Files

```bash
# Nginx access log
sudo tail -f /var/log/nginx/access.log

# Nginx error log
sudo tail -f /var/log/nginx/error.log

# PM2 logs
pm2 logs kasir1
```

### Restart Services

```bash
# Restart Nginx
sudo systemctl restart nginx

# Restart PM2 app
pm2 restart kasir1

# Restart Docker container
docker restart kasir1-app
```

### Update Application

```bash
cd /var/www/kasir1

# Pull latest changes
git pull

# Install new dependencies
npm install

# Rebuild
npm run build

# Reload (Nginx akan otomatis serve file baru)
sudo systemctl reload nginx
```

---

## Troubleshooting

### 1. Blank Page setelah Deploy
- Cek console browser untuk error
- Pastikan `.env` file sudah ada dengan values yang benar
- Cek Nginx error log: `sudo tail -f /var/log/nginx/error.log`

### 2. 404 Not Found
- Pastikan `try_files $uri $uri/ /index.html;` ada di Nginx config
- Build folder harus `dist/` bukan `build/`

### 3. CORS Error
- Pastikan Supabase URL dan Anon Key benar
- Cek RLS policies di Supabase

### 4. Connection Refused
- Cek firewall: `sudo ufw status`
- Pastikan Nginx running: `sudo systemctl status nginx`

---

## Security Best Practices

1. **Enable HTTPS** - Gunakan Let's Encrypt SSL
2. **Setup Firewall** - Hanya buka port yang diperlukan
3. **Update Regularly** - `sudo apt update && sudo apt upgrade`
4. **Use SSH Keys** - Jangan pakai password untuk SSH
5. **Fail2Ban** - Install untuk proteksi brute force:
   ```bash
   sudo apt install -y fail2ban
   sudo systemctl enable fail2ban
   ```

---

## Cost Estimate (VPS)

| Provider | Spec/Month | Price |
|----------|-----------|-------|
| DigitalOcean | 1GB/1CPU | $6 |
| Linode | 1GB/1CPU | $5 |
| Vultr | 1GB/1CPU | $6 |
| Hetzner | 2GB/1CPU | €5 |

---

## Checklist Deploy

- [ ] VPS sudah running
- [ ] Domain pointing ke IP VPS
- [ ] Node.js installed
- [ ] Nginx installed
- [ ] Project uploaded
- [ ] `.env` file configured
- [ ] Build completed
- [ ] Nginx configured
- [ ] SSL certificate installed
- [ ] Firewall configured
- [ ] Test login & transaksi
- [ ] Backup setup

---

Selamat deploy! 🚀


  ✦ The user is asking about running this React web application on Android mobile devices locally without hosting/VPS. Let me think about the options available:

     1. - Convert the React app to an Android APK using tools like Capacitor, Cordova, or WebView
     2. - Run a local Node.js server on Android (using Termux) and access via browser
     3. TWA/PWA - Make it a Progressive Web App that can be installed
     4. - Rewrite using React Native (major effort)

    The easiest options for running without hosting/VPS on Android:

     1. Capacitor/Cordova - Wrap the web app into an APK
     2. PWA (Progressive Web App) - Can work offline and be installed
     3. Termux + Node.js - Run locally on Android

    Let me provide these options to the user without making any changes since plan mode is active.
  ✦ Ya, aplikasi ini bisa berjalan di Android tanpa hosting/VPS! Ada beberapa cara:

    Opsi 1: Convert ke APK (Paling Recommended)

    Menggunakan Capacitor atau Cordova untuk wrap aplikasi React menjadi APK Android.

    Kelebihan:
     - Jadi aplikasi native Android (.apk)
     - Bisa diinstall seperti app biasa
     - Bisa akses hardware (camera untuk barcode scanner, printer bluetooth)
     - Tidak perlu internet setelah install
     - Gratis

    Tools:
     - CapacitorJS (modern, recommended)
     - Apache Cordova (klasik)

    ---

    Opsi 2: Progressive Web App (PWA)

    Ubah aplikasi jadi PWA yang bisa di-"install" ke home screen Android.

    Kelebihan:
     - Mudah implementasi
     - Bisa kerja offline
     - Tidak perlu Play Store

    Kekurangan:
     - Masih butuh browser (Chrome)
     - Akses hardware terbatas

    ---

    Opsi 3: Termux + Node.js

    Jalankan server Node.js langsung di Android menggunakan Termux.

    Kelebihan:
     - Benar-benar lokal di device
     - Development langsung di Android

    Kekurangan:
     - Ribet setup
     - Harus jalankan server manual setiap kali mau pakai
     - Baterai lebih boros

    ---

    Rekomendasi Saya: Capacitor (Opsi 1)

    Ini yang paling praktis untuk use case Anda. Hasilnya APK yang bisa diinstall di semua Android.

    Apakah Anda ingin saya buatkan setup untuk convert aplikasi ini ke APK menggunakan Capacitor?

    Saya akan:
     1. Install Capacitor
     2. Konfigurasi untuk Android
     3. Build aplikasi
     4. Generate APK file

    Setelah itu Anda bisa install APK langsung ke HP Android atau tablet tanpa perlu hosting/VPS sama sekali.
