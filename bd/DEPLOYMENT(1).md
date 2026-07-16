# ShopNear Backend Deployment Guide (AWS EC2)

> Complete deployment guide for juniors and interns.

------------------------------------------------------------------------

# 1. Launch EC2

-   AMI: Ubuntu Server 24.04 LTS
-   Instance: t3.micro
-   Storage: 20 GB
-   Key Pair: RSA (.pem)

Security Group Inbound Rules:

  Port   Purpose
  ------ ------------------------
  22     SSH
  80     HTTP
  443    HTTPS
  3000   Temporary testing only

Launch the instance.

------------------------------------------------------------------------

# 2. Connect to EC2

``` powershell
ssh -i "C:\Users\<USER>\.ssh\<KEY>.pem" ubuntu@<PUBLIC_IP>
```

------------------------------------------------------------------------

# 3. Update Server

``` bash
sudo apt update
sudo apt upgrade -y
```

------------------------------------------------------------------------

# 4. Install Git

``` bash
sudo apt install git -y
git --version
```

------------------------------------------------------------------------

# 5. Configure GitHub SSH

Generate key:

``` bash
ssh-keygen -t ed25519 -C "your-email@example.com"
```

Show public key:

``` bash
cat ~/.ssh/id_ed25519.pub
```

Add the key to GitHub: Settings → SSH and GPG Keys → New SSH Key

Test:

``` bash
ssh -T git@github.com
```

Expected:

    Hi <username>! You've successfully authenticated.

------------------------------------------------------------------------

# 6. Clone Repository

``` bash
git clone git@github.com:<ORG>/<REPO>.git
cd <REPO>/bd
```

------------------------------------------------------------------------

# 7. Install Node.js 22

``` bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v
npm -v
```

------------------------------------------------------------------------

# 8. Install Google Chrome (Puppeteer)

``` bash
wget https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
sudo apt install -y ./google-chrome-stable_current_amd64.deb
google-chrome --version
```

------------------------------------------------------------------------

# 9. Install MongoDB 8

``` bash
curl -fsSL https://pgp.mongodb.com/server-8.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-8.0.gpg --dearmor

echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-8.0.gpg ] https://repo.mongodb.org/apt/ubuntu noble/mongodb-org/8.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-8.0.list

sudo apt update
sudo apt install -y mongodb-org

sudo systemctl enable mongod
sudo systemctl start mongod

sudo systemctl status mongod
mongosh --version
```

------------------------------------------------------------------------

# 10. Configure Environment

Copy the provided `.env` into the backend folder.

Example:

``` env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/shopnear
NODE_ENV=development
```

------------------------------------------------------------------------

# 11. Install Dependencies

Because Puppeteer uses the system Chrome:

``` bash
PUPPETEER_SKIP_DOWNLOAD=true npm install
```

------------------------------------------------------------------------

# 12. Seed Database

> WARNING: `npm run seed` deletes existing Users, Shops, Products and
> Inventory.

``` bash
npm run seed
npm run create-indexes
node scripts/seed-service-categories.js
node scripts/backfill-services.js
```

------------------------------------------------------------------------

# 13. Test Backend

``` bash
npm start
```

Health check:

``` bash
curl http://localhost:3000/api/v1/health
```

Expected:

``` json
{
  "status":"success"
}
```

------------------------------------------------------------------------

# 14. Install PM2

``` bash
sudo npm install -g pm2

pm2 start server.js --name shopnear-backend

pm2 status

pm2 save

pm2 startup
```

Run the command printed by `pm2 startup`, then:

``` bash
pm2 save
```

------------------------------------------------------------------------

# 15. Install Nginx

``` bash
sudo apt update
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

------------------------------------------------------------------------

# 16. Configure Nginx

Create:

``` bash
sudo nano /etc/nginx/sites-available/shopnear-backend
```

Configuration:

``` nginx
server {
    listen 80;
    server_name shopnear-bd.kodeneurons.in;

    client_max_body_size 100M;

    location / {
        proxy_pass http://127.0.0.1:3000;

        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Enable:

``` bash
sudo ln -s /etc/nginx/sites-available/shopnear-backend /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

------------------------------------------------------------------------

# 17. DNS

Create an A record:

    Host: shopnear-bd
    Points To: <EC2_PUBLIC_IP>

------------------------------------------------------------------------

# 18. SSL

``` bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d shopnear-bd.kodeneurons.in
```

Choose redirect HTTP → HTTPS.

Test:

``` bash
curl https://shopnear-bd.kodeneurons.in/api/v1/health
```

------------------------------------------------------------------------

# Future Updates

SSH into server:

``` bash
ssh -i "C:\Users\<USER>\.ssh\<KEY>.pem" ubuntu@<PUBLIC_IP>
```

Update:

``` bash
cd ~/ShopNear

git pull origin main

cd bd

PUPPETEER_SKIP_DOWNLOAD=true npm install

pm2 restart shopnear-backend

pm2 status

pm2 logs shopnear-backend
```

If only source code changed:

``` bash
pm2 restart shopnear-backend
```

------------------------------------------------------------------------

# Useful Commands

## PM2

``` bash
pm2 list
pm2 status
pm2 logs shopnear-backend
pm2 restart shopnear-backend
pm2 stop shopnear-backend
pm2 delete shopnear-backend
```

## Nginx

``` bash
sudo nginx -t
sudo systemctl restart nginx
sudo systemctl reload nginx
sudo systemctl status nginx
```

## MongoDB

``` bash
sudo systemctl status mongod
sudo systemctl restart mongod
mongosh
```

## Check Ports

``` bash
sudo ss -tulpn
sudo lsof -i :3000
```

## Check Logs

``` bash
pm2 logs
journalctl -u nginx
journalctl -u mongod
```

------------------------------------------------------------------------

# Troubleshooting

## Port 3000 already in use

``` bash
sudo lsof -i :3000
kill -9 <PID>
```

## MongoDB not starting

``` bash
sudo systemctl restart mongod
sudo systemctl status mongod
```

## Nginx test

``` bash
sudo nginx -t
```

## Backend Health

``` bash
curl http://localhost:3000/api/v1/health
```

------------------------------------------------------------------------

# Deployment Checklist

-   [ ] EC2 Created
-   [ ] Security Group Configured
-   [ ] Git Installed
-   [ ] GitHub SSH Working
-   [ ] Repository Cloned
-   [ ] Node.js Installed
-   [ ] MongoDB Installed
-   [ ] Chrome Installed
-   [ ] npm Packages Installed
-   [ ] Database Seeded
-   [ ] PM2 Running
-   [ ] Nginx Running
-   [ ] Domain Configured
-   [ ] SSL Installed
-   [ ] Health Endpoint Working
