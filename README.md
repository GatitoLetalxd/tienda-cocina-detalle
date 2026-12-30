# Cocina & Detalle

Tienda online y panel de administración (`/admin`) para **Cocina & Detalle** (menaje, vasos, tazas, chops y asaderas de acero inoxidable), con delivery en **Puerto Maldonado**, envíos a provincias en **Perú** y pedidos directos por **WhatsApp**.

## Estructura del proyecto

- `app/client/` — Tienda pública y panel `/admin` (React 19 + Vite + Tailwind v4). Incluye los 18 recursos gráficos optimizados en `app/client/public/brand/`.
- `app/server/` — API REST ligera (Node.js 22.5+/24 + Fastify + `node:sqlite` + `sharp`), pruebas automáticas y script de carga inicial (`seed`).
- `app/deploy/` — Configuración para VPS compartido de bajos recursos (Nginx, PM2, script de respaldo SQLite y guía paso a paso).
- `Fotos_Editadas_Para_Web/` — Las 41 fotos editadas del catálogo usadas por el script de carga inicial para generar las imágenes WebP en el servidor.

## Inicio rápido en local

Requisitos: **Node.js 22.5+ o Node.js 24 LTS**.

### 1. Backend (`http://127.0.0.1:3001`)

```powershell
cd app/server
npm ci
copy .env.example .env
# Edita ADMIN_PASSWORD en .env con una clave segura
npm run seed
npm run dev
```

Pruebas y compilación:

```powershell
npm test
npm run build
```

### 2. Frontend (`http://localhost:5173` y `/admin`)

```powershell
cd app/client
npm ci
npm run dev
```

Compilación de producción:

```powershell
npm run build
```

## Despliegue en VPS

Consulta la guía completa en [`app/deploy/DEPLOY_VPS.md`](app/deploy/DEPLOY_VPS.md), pensada para desplegar en un VPS compartido (`<= 1 GB RAM`) con Nginx (archivos estáticos e imágenes) y PM2 (backend Node.js + SQLite), iniciando por IP pública (`http://<IP_VPS>`) y lista para activar HTTPS con Certbot cuando agregues un dominio.
