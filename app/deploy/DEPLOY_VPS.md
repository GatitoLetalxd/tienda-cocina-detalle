# Guía de Despliegue en VPS — Cocina & Detalle

Esta guía despliega **Cocina & Detalle** en un VPS compartido (presupuesto `<= 1 GB RAM` y `2 vCPU`) usando **Nginx** (frontend estático + imágenes WebP) y **PM2** (1 proceso Node.js + Fastify + SQLite integrado `node:sqlite`), funcionando primero **por IP pública (HTTP)** hasta que adquieras un dominio.

## 1. Requisitos en el servidor

- Ubuntu 22.04 / 24.04 (o Debian 12)
- **Node.js 22.5+ o Node.js 24 LTS** (requerido para el módulo nativo `node:sqlite`)
- Nginx y PM2 (`npm install -g pm2`)

```bash
node -v   # Verificar v22.5+ o v24+
sudo apt update && sudo apt install -y nginx sqlite3
sudo npm install -g pm2
```

## 2. Clonar el proyecto desde GitHub

```bash
sudo mkdir -p /var/www/cocina-detalle
sudo chown -R $USER:$USER /var/www/cocina-detalle
git clone https://github.com/GatitoLetalxd/tienda-cocina-detalle.git /var/www/cocina-detalle
```

Si ya cargaste precios y stock localmente en `tienda.db`, puedes subir tu base de datos y las imágenes WebP ya generadas con `scp`:

```powershell
scp "D:\Programacion y Proyectos\TiendaProductos\app\server\data\tienda.db" usuario@TU_IP_VPS:/var/www/cocina-detalle/app/server/data/
scp -r "D:\Programacion y Proyectos\TiendaProductos\app\server\uploads" usuario@TU_IP_VPS:/var/www/cocina-detalle/app/server/
```

## 3. Configurar e instalar el backend

```bash
cd /var/www/cocina-detalle/app/server
npm ci
cp .env.example .env
nano .env
```

Ajusta en `.env`:

```env
PORT=3001
HOST=127.0.0.1
COOKIE_SECURE=false        # Mantener en false mientras uses HTTP con IP
DB_PATH=./data/tienda.db
UPLOADS_DIR=./uploads
ADMIN_USERNAME=admin
ADMIN_PASSWORD=TU_CLAVE_MUY_SEGURA_DE_16_CARACTERES
SESSION_DAYS=7
CORS_ORIGIN=http://TU_IP_VPS
MAX_UPLOAD_MB=12
```

> **Importante:** cambia `ADMIN_PASSWORD` antes de iniciar por primera vez. El panel `/admin` solo crea el usuario inicial si la tabla `admin_users` está vacía.

Compila el backend:

```bash
npm run build
```

Para poblar la base de datos inicial en el VPS tienes dos opciones:
- **Opción A (recomendada):** copiar `data/tienda.db` y `uploads/` ya generados localmente (ahorra CPU en el VPS).
- **Opción B:** subir `Fotos_Editadas_Para_Web/` y correr `npm run seed -- --source /ruta/Fotos_Editadas_Para_Web`.

## 4. Compilar el frontend

```bash
cd /var/www/cocina-detalle/app/client
npm ci
npm run build
```

Esto genera `/var/www/cocina-detalle/app/client/dist`.

## 5. Arrancar backend con PM2 (bajo consumo RAM)

```bash
sudo mkdir -p /var/log/pm2
sudo chown -R $USER:$USER /var/log/pm2
pm2 start /var/www/cocina-detalle/app/deploy/ecosystem.config.cjs
pm2 save
pm2 startup
```

El proceso queda limitado con `--max-old-space-size=160` y `max_memory_restart: '200M'` (~60–110 MB típicos).

Verifica:

```bash
curl http://127.0.0.1:3001/api/health
```

## 6. Configurar Nginx (IP primero, sin dominio)

```bash
sudo cp /var/www/cocina-detalle/app/deploy/nginx-cocina-detalle.conf /etc/nginx/sites-available/cocina-detalle
sudo ln -sf /etc/nginx/sites-available/cocina-detalle /etc/nginx/sites-enabled/cocina-detalle
# Si este VPS ya tiene otros proyectos en server_name _, edita server_name o puerto según corresponda
sudo nginx -t
sudo systemctl reload nginx
```

Abre en tu navegador:
- Tienda: `http://TU_IP_VPS/`
- Panel administrador: `http://TU_IP_VPS/admin`

## 7. Respaldo automático de SQLite (cron diario)

```bash
chmod +x /var/www/cocina-detalle/app/deploy/backup-sqlite.sh
crontab -e
```

Agrega esta línea para respaldar cada día a las 03:30 AM (retiene 14 días):

```cron
30 3 * * * /var/www/cocina-detalle/app/deploy/backup-sqlite.sh >> /var/log/cocina-detalle-backup.log 2>&1
```

También recuerda respaldar periódicamente la carpeta `/var/www/cocina-detalle/app/server/uploads/`.

## 8. Cuando compres tu dominio (activar HTTPS)

1. Apunta los registros DNS `A` (`@` y `www`) a `TU_IP_VPS`.
2. Actualiza `server_name tudominio.com www.tudominio.com;` en `/etc/nginx/sites-available/cocina-detalle`.
3. Ejecuta:
   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d tudominio.com -d www.tudominio.com
   ```
4. Edita `/var/www/cocina-detalle/app/server/.env`:
   - `COOKIE_SECURE=true`
   - `CORS_ORIGIN=https://tudominio.com`
5. Reinicia el backend:
   ```bash
   pm2 restart cocina-detalle-api --update-env
   ```
