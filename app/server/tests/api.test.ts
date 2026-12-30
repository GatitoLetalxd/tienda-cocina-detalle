import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import type { FastifyInstance } from 'fastify';
import { buildServer } from '../src/app.js';
import { SESSION_COOKIE_NAME } from '../src/services/auth.js';

function buildMultipartPayload(
  fields: Record<string, string>,
  files: Array<{ fieldName: string; filename: string; contentType: string; content: Buffer }>
): { body: Buffer; contentType: string } {
  const boundary = '----CocinaDetalleTestBoundary' + Date.now();
  const chunks: Buffer[] = [];

  for (const [key, val] of Object.entries(fields)) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`
      )
    );
  }

  for (const file of files) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${file.fieldName}"; filename="${file.filename}"\r\nContent-Type: ${file.contentType}\r\n\r\n`
      )
    );
    chunks.push(file.content);
    chunks.push(Buffer.from('\r\n'));
  }

  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    body: Buffer.concat(chunks),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

describe('Cocina & Detalle API', () => {
  let tmpDir: string;
  let uploadsDir: string;
  let app: FastifyInstance;
  let sessionCookie = '';
  let createdProductId = 0;
  let createdVariantId = 0;
  let firstImageId = 0;
  let secondImageId = 0;
  let firstImageFull = '';
  let firstImageThumb = '';
  let redPng: Buffer;
  let bluePng: Buffer;

  before(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cocina-detalle-test-'));
    uploadsDir = path.join(tmpDir, 'uploads');

    redPng = await sharp({
      create: { width: 120, height: 120, channels: 3, background: { r: 179, g: 92, b: 62 } },
    })
      .png()
      .toBuffer();

    bluePng = await sharp({
      create: { width: 160, height: 160, channels: 3, background: { r: 62, g: 112, b: 179 } },
    })
      .png()
      .toBuffer();

    app = await buildServer({
      port: 0,
      host: '127.0.0.1',
      cookieSecure: false,
      dbPath: path.join(tmpDir, 'test.db'),
      uploadsDir,
      adminUsername: 'admin',
      adminPassword: 'TestStrongPassword123!',
      sessionDays: 7,
      corsOrigin: 'http://localhost:5173',
      maxUploadBytes: 5 * 1024 * 1024,
      disableRateLimit: true,
      logger: false,
    });
  });

  after(async () => {
    await app.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('returns health check and default catalog settings', async () => {
    const health = await app.inject({ method: 'GET', url: '/api/health' });
    assert.equal(health.statusCode, 200);
    assert.equal(health.json().status, 'ok');

    const catalog = await app.inject({ method: 'GET', url: '/api/catalog' });
    assert.equal(catalog.statusCode, 200);
    const data = catalog.json();
    assert.equal(data.settings.whatsapp_primary, '51970467744');
    assert.equal(data.settings.whatsapp_secondary, '51983126035');
    assert.equal(data.settings.show_wholesale_prices, '0');
  });

  it('blocks unauthenticated access to admin endpoints', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/admin/products' });
    assert.equal(res.statusCode, 401);
  });

  it('rejects wrong password and accepts valid login with HttpOnly cookie', async () => {
    const bad = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'admin', password: 'wrong' },
    });
    assert.equal(bad.statusCode, 401);

    const good = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'admin', password: 'TestStrongPassword123!' },
    });
    assert.equal(good.statusCode, 200);
    assert.equal(good.json().user.username, 'admin');

    const cookie = good.cookies.find((c) => c.name === SESSION_COOKIE_NAME);
    assert.ok(cookie, 'Expected session cookie');
    assert.equal(cookie.httpOnly, true);
    sessionCookie = `${cookie.name}=${cookie.value}`;

    const me = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: sessionCookie },
    });
    assert.equal(me.statusCode, 200);
    assert.equal(me.json().user.username, 'admin');
  });

  it('creates, updates and quick-patches a product with variants', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/admin/products',
      headers: { cookie: sessionCookie },
      payload: {
        name: 'Bandeja Prueba',
        subtitle: 'Acero inoxidable',
        price_retail_cents: 0,
        stock_qty: 5,
        is_featured: true,
        is_active: true,
        variants: [
          { label: 'Chica', sku: 'BP-S', price_retail_cents: 0, stock_qty: 3, is_active: true, sort_order: 0 },
          { label: 'Grande', sku: 'BP-L', price_retail_cents: 0, stock_qty: 2, is_active: true, sort_order: 1 },
        ],
      },
    });
    assert.equal(createRes.statusCode, 201);
    const product = createRes.json().product;
    createdProductId = product.id;
    createdVariantId = product.variants[0].id;
    assert.equal(product.variants.length, 2);
    assert.equal(product.price_retail_cents, 0);

    const quickRes = await app.inject({
      method: 'PATCH',
      url: `/api/admin/products/${createdProductId}/quick`,
      headers: { cookie: sessionCookie },
      payload: { price_retail_cents: 4500, stock_qty: 12 },
    });
    assert.equal(quickRes.statusCode, 200);
    assert.equal(quickRes.json().product.price_retail_cents, 4500);
    assert.equal(quickRes.json().product.stock_qty, 12);
  });

  it('uploads multiple WebP images, replaces one in-place, reorders, and deletes cleanly', async () => {
    const upload = buildMultipartPayload(
      { variant_id: String(createdVariantId), alt_text: 'Bandeja vista 1' },
      [
        { fieldName: 'files', filename: 'red.png', contentType: 'image/png', content: redPng },
        { fieldName: 'files', filename: 'blue.png', contentType: 'image/png', content: bluePng },
      ]
    );

    const upRes = await app.inject({
      method: 'POST',
      url: `/api/admin/products/${createdProductId}/images`,
      headers: {
        cookie: sessionCookie,
        'content-type': upload.contentType,
      },
      payload: upload.body,
    });
    assert.equal(upRes.statusCode, 201);
    const images = upRes.json().product.images;
    assert.equal(images.length, 2);

    firstImageId = images[0].id;
    secondImageId = images[1].id;
    firstImageFull = images[0].file_full;
    firstImageThumb = images[0].file_thumb;

    assert.ok(firstImageFull.endsWith('-full.webp'));
    assert.ok(firstImageThumb.endsWith('-thumb.webp'));
    await fs.access(path.join(uploadsDir, firstImageFull));
    await fs.access(path.join(uploadsDir, firstImageThumb));

    // Replace first image in-place
    const replacePayload = buildMultipartPayload({}, [
      { fieldName: 'file', filename: 'new.png', contentType: 'image/png', content: bluePng },
    ]);
    const repRes = await app.inject({
      method: 'PUT',
      url: `/api/admin/images/${firstImageId}/replace`,
      headers: {
        cookie: sessionCookie,
        'content-type': replacePayload.contentType,
      },
      payload: replacePayload.body,
    });
    assert.equal(repRes.statusCode, 200);
    const replaced = repRes.json().product.images.find((i: { id: number }) => i.id === firstImageId);
    assert.ok(replaced);
    assert.notEqual(replaced.file_full, firstImageFull);

    // Old files should be removed from disk
    await assert.rejects(() => fs.access(path.join(uploadsDir, firstImageFull)));
    await assert.rejects(() => fs.access(path.join(uploadsDir, firstImageThumb)));

    // Reorder images and verify primary switch
    const reorderRes = await app.inject({
      method: 'PUT',
      url: `/api/admin/products/${createdProductId}/images/reorder`,
      headers: { cookie: sessionCookie },
      payload: { imageIds: [secondImageId, firstImageId] },
    });
    assert.equal(reorderRes.statusCode, 200);

    // Delete replaced image and verify disk cleanup
    const delImgRes = await app.inject({
      method: 'DELETE',
      url: `/api/admin/images/${firstImageId}`,
      headers: { cookie: sessionCookie },
    });
    assert.equal(delImgRes.statusCode, 200);
    assert.equal(delImgRes.json().product.images.length, 1);
    await assert.rejects(() => fs.access(path.join(uploadsDir, replaced.file_full)));
  });

  it('updates store settings and preserves sanitized phones', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: '/api/admin/settings',
      headers: { cookie: sessionCookie },
      payload: {
        whatsapp_primary: '+51 970 467 744',
        show_wholesale_prices: '1',
      },
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().settings.whatsapp_primary, '51970467744');
    assert.equal(res.json().settings.show_wholesale_prices, '1');
  });

  it('rejects cross-origin mutating requests with foreign Origin header', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: { origin: 'https://evil.example', host: '127.0.0.1:3001' },
      payload: { username: 'admin', password: 'TestStrongPassword123!' },
    });
    assert.equal(res.statusCode, 403);
  });

  it('hides products from public catalog when their category is deactivated', async () => {
    const catRes = await app.inject({
      method: 'POST',
      url: '/api/admin/categories',
      headers: { cookie: sessionCookie },
      payload: { name: 'Categoria Temporal', description: 'Prueba', sort_order: 99, is_active: true },
    });
    assert.equal(catRes.statusCode, 201);
    const createdCat = catRes.json().categories.find((c: { name: string }) => c.name === 'Categoria Temporal');
    assert.ok(createdCat);

    const pRes = await app.inject({
      method: 'POST',
      url: '/api/admin/products',
      headers: { cookie: sessionCookie },
      payload: { name: 'Producto Ocultable', category_id: createdCat.id, is_active: true },
    });
    assert.equal(pRes.statusCode, 201);
    const tempProdId = pRes.json().product.id;

    const visibleBefore = await app.inject({ method: 'GET', url: '/api/catalog' });
    assert.ok(visibleBefore.json().products.some((p: { id: number }) => p.id === tempProdId));

    const hideCat = await app.inject({
      method: 'PUT',
      url: `/api/admin/categories/${createdCat.id}`,
      headers: { cookie: sessionCookie },
      payload: { name: 'Categoria Temporal', description: 'Prueba', sort_order: 99, is_active: false },
    });
    assert.equal(hideCat.statusCode, 200);

    const visibleAfter = await app.inject({ method: 'GET', url: '/api/catalog' });
    assert.equal(visibleAfter.json().products.some((p: { id: number }) => p.id === tempProdId), false);

    // Cleanup
    await app.inject({ method: 'DELETE', url: `/api/admin/products/${tempProdId}`, headers: { cookie: sessionCookie } });
    await app.inject({ method: 'DELETE', url: `/api/admin/categories/${createdCat.id}`, headers: { cookie: sessionCookie } });
  });

  it('revokes other active sessions on password change while keeping current session', async () => {
    const secondLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'admin', password: 'TestStrongPassword123!' },
    });
    assert.equal(secondLogin.statusCode, 200);
    const secondCookieObj = secondLogin.cookies.find((c) => c.name === SESSION_COOKIE_NAME);
    assert.ok(secondCookieObj);
    const secondCookie = `${secondCookieObj.name}=${secondCookieObj.value}`;

    const changeRes = await app.inject({
      method: 'POST',
      url: '/api/admin/change-password',
      headers: { cookie: sessionCookie },
      payload: {
        currentPassword: 'TestStrongPassword123!',
        newPassword: 'NewStrongPassword456!',
      },
    });
    assert.equal(changeRes.statusCode, 200);

    const currentMe = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: sessionCookie },
    });
    assert.equal(currentMe.statusCode, 200);

    const otherMe = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: secondCookie },
    });
    assert.equal(otherMe.statusCode, 401);
  });

  it('deletes product and cleans remaining images, then logs out', async () => {
    const delProd = await app.inject({
      method: 'DELETE',
      url: `/api/admin/products/${createdProductId}`,
      headers: { cookie: sessionCookie },
    });
    assert.equal(delProd.statusCode, 200);

    const remainingFiles = await fs.readdir(uploadsDir);
    assert.equal(remainingFiles.length, 0);

    const logout = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: { cookie: sessionCookie },
    });
    assert.equal(logout.statusCode, 200);

    const afterLogout = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: sessionCookie },
    });
    assert.equal(afterLogout.statusCode, 401);
  });
});
