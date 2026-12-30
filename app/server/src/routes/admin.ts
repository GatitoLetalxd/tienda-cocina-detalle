import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { getSettingsMap, runTransaction, slugify, toPlain } from '../db/connection.js';
import {
  SESSION_COOKIE_NAME,
  getSessionAdmin,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from '../services/auth.js';
import { fetchCategories, fetchProductById, fetchProducts } from '../services/catalog.js';
import { deleteImageFiles, processAndSaveImage } from '../services/images.js';
import type { AppConfig, ProductImageRow } from '../types.js';

declare module 'fastify' {
  interface FastifyRequest {
    adminUser?: { id: number; username: string };
  }
}

const variantInputSchema = z.object({
  id: z.number().int().positive().optional(),
  label: z.string().trim().min(1, 'Cada opción necesita un nombre.').max(120),
  sku: z.string().trim().max(80).default(''),
  dimensions_label: z.string().trim().max(80).default(''),
  price_retail_cents: z.number().int().min(0).default(0),
  price_dozen_cents: z.number().int().min(0).nullable().optional(),
  price_case_cents: z.number().int().min(0).nullable().optional(),
  stock_qty: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
  sort_order: z.number().int().default(0),
});

const productInputSchema = z.object({
  category_id: z.number().int().positive().nullable().optional(),
  slug: z.string().trim().max(100).optional(),
  name: z.string().trim().min(2, 'El nombre del producto es obligatorio.').max(160),
  subtitle: z.string().trim().max(220).default(''),
  description: z.string().trim().max(4000).default(''),
  material: z.string().trim().max(160).default(''),
  presentation: z.string().trim().max(200).default(''),
  dimensions_label: z.string().trim().max(160).default(''),
  sku: z.string().trim().max(80).default(''),
  price_retail_cents: z.number().int().min(0).default(0),
  price_dozen_cents: z.number().int().min(0).nullable().optional(),
  price_case_cents: z.number().int().min(0).nullable().optional(),
  case_units: z.number().int().positive().nullable().optional(),
  stock_qty: z.number().int().min(0).default(0),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  sort_order: z.number().int().default(0),
  variants: z.array(variantInputSchema).optional(),
});

const quickPatchSchema = z
  .object({
    price_retail_cents: z.number().int().min(0).optional(),
    stock_qty: z.number().int().min(0).optional(),
    is_active: z.boolean().optional(),
    is_featured: z.boolean().optional(),
  })
  .refine((val) => Object.keys(val).length > 0, {
    message: 'No se recibieron campos para actualizar.',
  });

const imagePatchSchema = z.object({
  variant_id: z.number().int().positive().nullable().optional(),
  alt_text: z.string().trim().max(240).optional(),
  is_primary: z.boolean().optional(),
});

const reorderSchema = z.object({
  imageIds: z.array(z.number().int().positive()).min(1),
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'El nombre de la categoría es obligatorio.').max(100),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(500).default(''),
  sort_order: z.number().int().default(0),
  is_active: z.boolean().default(true),
});

const settingsSchema = z.record(z.string().max(1000));

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Ingresa tu contraseña actual.'),
  newPassword: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres.').max(200),
});

const ALLOWED_SETTINGS_KEYS = new Set([
  'store_name',
  'store_tagline',
  'whatsapp_primary',
  'whatsapp_secondary',
  'location_label',
  'delivery_pm_note',
  'shipping_province_note',
  'pickup_note',
  'show_wholesale_prices',
]);

function parsePositiveInt(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function isUniqueConstraintError(err: unknown): boolean {
  const msg = String((err as Error)?.message ?? '');
  return msg.includes('UNIQUE constraint failed');
}

function sanitizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(0, 15);
}

export async function registerAdminRoutes(
  fastify: FastifyInstance,
  db: DatabaseSync,
  config: AppConfig
): Promise<void> {
  fastify.register(async (adminScope) => {
    adminScope.addHook('preHandler', async (request: FastifyRequest, reply: FastifyReply) => {
      const token = request.cookies[SESSION_COOKIE_NAME];
      const admin = getSessionAdmin(db, token);
      if (!admin) {
        return reply.code(401).send({ error: 'Acceso no autorizado. Inicia sesión primero.' });
      }
      request.adminUser = admin;
    });

    // --- PRODUCTS ---
    adminScope.get('/api/admin/products', async () => {
      return { products: fetchProducts(db, false) };
    });

    adminScope.post('/api/admin/products', async (request, reply) => {
      const parsed = productInputSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
      }

      const data = parsed.data;
      const slug = slugify(data.slug && data.slug.length > 0 ? data.slug : data.name);
      if (!slug) {
        return reply.code(400).send({ error: 'Escribe un nombre válido para el producto.' });
      }

      try {
        const productId = runTransaction(db, () => {
          const res = db
            .prepare(
              `INSERT INTO products (
                category_id, slug, name, subtitle, description, material, presentation,
                dimensions_label, sku, price_retail_cents, price_dozen_cents, price_case_cents,
                case_units, stock_qty, is_featured, is_active, sort_order
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
              data.category_id ?? null,
              slug,
              data.name,
              data.subtitle,
              data.description,
              data.material,
              data.presentation,
              data.dimensions_label,
              data.sku,
              data.price_retail_cents,
              data.price_dozen_cents ?? null,
              data.price_case_cents ?? null,
              data.case_units ?? null,
              data.stock_qty,
              data.is_featured ? 1 : 0,
              data.is_active ? 1 : 0,
              data.sort_order
            );
          const id = Number(res.lastInsertRowid);

          if (data.variants && data.variants.length > 0) {
            const insertVariant = db.prepare(
              `INSERT INTO product_variants (
                product_id, label, sku, dimensions_label, price_retail_cents,
                price_dozen_cents, price_case_cents, stock_qty, is_active, sort_order
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            );
            data.variants.forEach((v, idx) => {
              insertVariant.run(
                id,
                v.label,
                v.sku,
                v.dimensions_label,
                v.price_retail_cents,
                v.price_dozen_cents ?? null,
                v.price_case_cents ?? null,
                v.stock_qty,
                v.is_active ? 1 : 0,
                v.sort_order ?? idx
              );
            });
          }

          return id;
        });

        const product = fetchProductById(db, productId);
        return reply.code(201).send({ product });
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          return reply.code(409).send({ error: 'Ya existe un producto con ese nombre. Usa uno distinto.' });
        }
        throw err;
      }
    });

    adminScope.put<{ Params: { id: string } }>('/api/admin/products/:id', async (request, reply) => {
      const productId = parsePositiveInt(request.params.id);
      if (!productId) {
        return reply.code(400).send({ error: 'No encontramos el producto seleccionado.' });
      }

      const existing = db.prepare('SELECT id, slug FROM products WHERE id = ?').get(productId);
      if (!existing) {
        return reply.code(404).send({ error: 'Producto no encontrado.' });
      }

      const parsed = productInputSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
      }

      const data = parsed.data;
      const slug = slugify(data.slug && data.slug.length > 0 ? data.slug : data.name);
      if (!slug) {
        return reply.code(400).send({ error: 'Escribe un nombre válido para el producto.' });
      }

      try {
        runTransaction(db, () => {
          db.prepare(
            `UPDATE products SET
              category_id = ?, slug = ?, name = ?, subtitle = ?, description = ?,
              material = ?, presentation = ?, dimensions_label = ?, sku = ?,
              price_retail_cents = ?, price_dozen_cents = ?, price_case_cents = ?,
              case_units = ?, stock_qty = ?, is_featured = ?, is_active = ?,
              sort_order = ?, updated_at = datetime('now')
             WHERE id = ?`
          ).run(
            data.category_id ?? null,
            slug,
            data.name,
            data.subtitle,
            data.description,
            data.material,
            data.presentation,
            data.dimensions_label,
            data.sku,
            data.price_retail_cents,
            data.price_dozen_cents ?? null,
            data.price_case_cents ?? null,
            data.case_units ?? null,
            data.stock_qty,
            data.is_featured ? 1 : 0,
            data.is_active ? 1 : 0,
            data.sort_order,
            productId
          );

          if (data.variants !== undefined) {
            const currentRows = db
              .prepare('SELECT id FROM product_variants WHERE product_id = ?')
              .all(productId) as Array<{ id: number }>;
            const currentIds = new Set(currentRows.map((r) => Number(r.id)));
            const keptIds = new Set<number>();

            const updateVar = db.prepare(
              `UPDATE product_variants SET
                label = ?, sku = ?, dimensions_label = ?, price_retail_cents = ?,
                price_dozen_cents = ?, price_case_cents = ?, stock_qty = ?,
                is_active = ?, sort_order = ?, updated_at = datetime('now')
               WHERE id = ? AND product_id = ?`
            );
            const insertVar = db.prepare(
              `INSERT INTO product_variants (
                product_id, label, sku, dimensions_label, price_retail_cents,
                price_dozen_cents, price_case_cents, stock_qty, is_active, sort_order
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            );

            data.variants.forEach((v, idx) => {
              if (v.id && currentIds.has(v.id)) {
                updateVar.run(
                  v.label,
                  v.sku,
                  v.dimensions_label,
                  v.price_retail_cents,
                  v.price_dozen_cents ?? null,
                  v.price_case_cents ?? null,
                  v.stock_qty,
                  v.is_active ? 1 : 0,
                  v.sort_order ?? idx,
                  v.id,
                  productId
                );
                keptIds.add(v.id);
              } else {
                const inserted = insertVar.run(
                  productId,
                  v.label,
                  v.sku,
                  v.dimensions_label,
                  v.price_retail_cents,
                  v.price_dozen_cents ?? null,
                  v.price_case_cents ?? null,
                  v.stock_qty,
                  v.is_active ? 1 : 0,
                  v.sort_order ?? idx
                );
                keptIds.add(Number(inserted.lastInsertRowid));
              }
            });

            const deleteVar = db.prepare('DELETE FROM product_variants WHERE id = ? AND product_id = ?');
            for (const existingId of currentIds) {
              if (!keptIds.has(existingId)) {
                deleteVar.run(existingId, productId);
              }
            }
          }
        });

        return { product: fetchProductById(db, productId) };
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          return reply.code(409).send({ error: 'Ya existe otro producto con ese nombre. Usa uno distinto.' });
        }
        throw err;
      }
    });

    adminScope.patch<{ Params: { id: string } }>('/api/admin/products/:id/quick', async (request, reply) => {
      const productId = parsePositiveInt(request.params.id);
      if (!productId) {
        return reply.code(400).send({ error: 'No encontramos el producto seleccionado.' });
      }

      const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
      if (!existing) {
        return reply.code(404).send({ error: 'Producto no encontrado.' });
      }

      const parsed = quickPatchSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
      }

      const sets: string[] = [];
      const values: Array<number | string> = [];
      if (parsed.data.price_retail_cents !== undefined) {
        sets.push('price_retail_cents = ?');
        values.push(parsed.data.price_retail_cents);
      }
      if (parsed.data.stock_qty !== undefined) {
        sets.push('stock_qty = ?');
        values.push(parsed.data.stock_qty);
      }
      if (parsed.data.is_active !== undefined) {
        sets.push('is_active = ?');
        values.push(parsed.data.is_active ? 1 : 0);
      }
      if (parsed.data.is_featured !== undefined) {
        sets.push('is_featured = ?');
        values.push(parsed.data.is_featured ? 1 : 0);
      }
      sets.push("updated_at = datetime('now')");
      values.push(productId);

      db.prepare(`UPDATE products SET ${sets.join(', ')} WHERE id = ?`).run(...values);
      return { product: fetchProductById(db, productId) };
    });

    adminScope.delete<{ Params: { id: string } }>('/api/admin/products/:id', async (request, reply) => {
      const productId = parsePositiveInt(request.params.id);
      if (!productId) {
        return reply.code(400).send({ error: 'No encontramos el producto seleccionado.' });
      }

      const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
      if (!existing) {
        return reply.code(404).send({ error: 'Producto no encontrado.' });
      }

      const images = db
        .prepare('SELECT file_full, file_thumb FROM product_images WHERE product_id = ?')
        .all(productId) as Array<{ file_full: string; file_thumb: string }>;

      db.prepare('DELETE FROM products WHERE id = ?').run(productId);

      await Promise.all(
        images.map((img) => deleteImageFiles(config.uploadsDir, img.file_full, img.file_thumb))
      );

      return { ok: true };
    });

    // --- IMAGES ---
    adminScope.post<{ Params: { id: string } }>('/api/admin/products/:id/images', async (request, reply) => {
      const productId = parsePositiveInt(request.params.id);
      if (!productId) {
        return reply.code(400).send({ error: 'No encontramos el producto seleccionado.' });
      }

      const product = db.prepare('SELECT id, name, slug FROM products WHERE id = ?').get(productId);
      if (!product) {
        return reply.code(404).send({ error: 'Producto no encontrado.' });
      }
      const productRow = toPlain<{ id: number; name: string; slug: string }>(product);

      const parts = request.parts();
      const uploadedBuffers: Array<{ buffer: Buffer; filename: string }> = [];
      let variantIdRaw: string | undefined;
      let altText = '';
      let makePrimary = false;

      for await (const part of parts) {
        if (part.type === 'file') {
          const buffer = await part.toBuffer();
          if (buffer.length > config.maxUploadBytes) {
            return reply.code(413).send({
              error: `La imagen supera el límite permitido (${Math.round(config.maxUploadBytes / 1024 / 1024)} MB).`,
            });
          }
          uploadedBuffers.push({ buffer, filename: part.filename || 'imagen' });
        } else {
          const val = String(part.value ?? '').trim();
          if (part.fieldname === 'variant_id') variantIdRaw = val;
          if (part.fieldname === 'alt_text') altText = val.slice(0, 240);
          if (part.fieldname === 'is_primary') makePrimary = val === 'true' || val === '1';
        }
      }

      if (uploadedBuffers.length === 0) {
        return reply.code(400).send({ error: 'No se envió ninguna imagen.' });
      }

      let variantId: number | null = null;
      if (variantIdRaw && variantIdRaw !== 'null' && variantIdRaw !== '') {
        const parsedVar = parsePositiveInt(variantIdRaw);
        if (!parsedVar) {
          return reply.code(400).send({ error: 'No encontramos la opción seleccionada.' });
        }
        const varExists = db
          .prepare('SELECT id FROM product_variants WHERE id = ? AND product_id = ?')
          .get(parsedVar, productId);
        if (!varExists) {
          return reply.code(400).send({ error: 'La opción elegida no corresponde a este producto.' });
        }
        variantId = parsedVar;
      }

      const savedPairs: Array<{ fileFull: string; fileThumb: string }> = [];
      try {
        for (const item of uploadedBuffers) {
          const saved = await processAndSaveImage(item.buffer, config.uploadsDir, productRow.slug.slice(0, 16));
          savedPairs.push({ fileFull: saved.fileFull, fileThumb: saved.fileThumb });
        }
      } catch (err) {
        await Promise.all(
          savedPairs.map((pair) => deleteImageFiles(config.uploadsDir, pair.fileFull, pair.fileThumb))
        );
        return reply.code(400).send({ error: (err as Error).message || 'No se pudo procesar la imagen.' });
      }

      runTransaction(db, () => {
        const stats = toPlain<{ total: number; max_sort: number | null }>(
          db
            .prepare('SELECT COUNT(*) AS total, MAX(sort_order) AS max_sort FROM product_images WHERE product_id = ?')
            .get(productId)
        );
        const startOrder = (stats.max_sort ?? -1) + 1;
        const shouldSetFirstPrimary = makePrimary || stats.total === 0;

        if (shouldSetFirstPrimary) {
          db.prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = ?').run(productId);
        }

        const insertImg = db.prepare(
          `INSERT INTO product_images (
            product_id, variant_id, file_full, file_thumb, alt_text, is_primary, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        );

        savedPairs.forEach((pair, idx) => {
          insertImg.run(
            productId,
            variantId,
            pair.fileFull,
            pair.fileThumb,
            altText || productRow.name,
            shouldSetFirstPrimary && idx === 0 ? 1 : 0,
            startOrder + idx
          );
        });
      });

      return reply.code(201).send({ product: fetchProductById(db, productId) });
    });

    adminScope.put<{ Params: { imageId: string } }>(
      '/api/admin/images/:imageId/replace',
      async (request, reply) => {
        const imageId = parsePositiveInt(request.params.imageId);
        if (!imageId) {
          return reply.code(400).send({ error: 'No encontramos la foto seleccionada.' });
        }

        const existingRaw = db.prepare('SELECT * FROM product_images WHERE id = ?').get(imageId);
        if (!existingRaw) {
          return reply.code(404).send({ error: 'Imagen no encontrada.' });
        }
        const existing = toPlain<ProductImageRow>(existingRaw);

        const filePart = await request.file();
        if (!filePart) {
          return reply.code(400).send({ error: 'No se envió la nueva imagen.' });
        }

        const buffer = await filePart.toBuffer();
        if (buffer.length > config.maxUploadBytes) {
          return reply.code(413).send({
            error: `La imagen supera el límite permitido (${Math.round(config.maxUploadBytes / 1024 / 1024)} MB).`,
          });
        }

        let saved;
        try {
          saved = await processAndSaveImage(buffer, config.uploadsDir, `p${existing.product_id}`);
        } catch (err) {
          return reply.code(400).send({ error: (err as Error).message || 'Imagen inválida.' });
        }

        db.prepare('UPDATE product_images SET file_full = ?, file_thumb = ? WHERE id = ?').run(
          saved.fileFull,
          saved.fileThumb,
          imageId
        );

        await deleteImageFiles(config.uploadsDir, existing.file_full, existing.file_thumb);

        return { product: fetchProductById(db, existing.product_id) };
      }
    );

    adminScope.patch<{ Params: { imageId: string } }>('/api/admin/images/:imageId', async (request, reply) => {
      const imageId = parsePositiveInt(request.params.imageId);
      if (!imageId) {
        return reply.code(400).send({ error: 'No encontramos la foto seleccionada.' });
      }

      const existingRaw = db.prepare('SELECT * FROM product_images WHERE id = ?').get(imageId);
      if (!existingRaw) {
        return reply.code(404).send({ error: 'Imagen no encontrada.' });
      }
      const existing = toPlain<ProductImageRow>(existingRaw);

      const parsed = imagePatchSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
      }

      if (parsed.data.variant_id !== undefined && parsed.data.variant_id !== null) {
        const varExists = db
          .prepare('SELECT id FROM product_variants WHERE id = ? AND product_id = ?')
          .get(parsed.data.variant_id, existing.product_id);
        if (!varExists) {
          return reply.code(400).send({ error: 'La opción elegida no corresponde a este producto.' });
        }
      }

      runTransaction(db, () => {
        if (parsed.data.is_primary) {
          db.prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = ?').run(existing.product_id);
        }

        const nextVariantId =
          parsed.data.variant_id !== undefined ? parsed.data.variant_id : existing.variant_id;
        const nextAlt = parsed.data.alt_text !== undefined ? parsed.data.alt_text : existing.alt_text;
        const nextPrimary =
          parsed.data.is_primary !== undefined ? (parsed.data.is_primary ? 1 : 0) : existing.is_primary;

        db.prepare(
          'UPDATE product_images SET variant_id = ?, alt_text = ?, is_primary = ? WHERE id = ?'
        ).run(nextVariantId, nextAlt, nextPrimary, imageId);
      });

      return { product: fetchProductById(db, existing.product_id) };
    });

    adminScope.put<{ Params: { id: string } }>(
      '/api/admin/products/:id/images/reorder',
      async (request, reply) => {
        const productId = parsePositiveInt(request.params.id);
        if (!productId) {
          return reply.code(400).send({ error: 'No encontramos el producto seleccionado.' });
        }

        const parsed = reorderSchema.safeParse(request.body);
        if (!parsed.success) {
          return reply.code(400).send({ error: 'Lista de imágenes inválida.' });
        }

        runTransaction(db, () => {
          const updateSort = db.prepare(
            'UPDATE product_images SET sort_order = ? WHERE id = ? AND product_id = ?'
          );
          parsed.data.imageIds.forEach((imgId, idx) => {
            updateSort.run(idx, imgId, productId);
          });
        });

        return { product: fetchProductById(db, productId) };
      }
    );

    adminScope.delete<{ Params: { imageId: string } }>(
      '/api/admin/images/:imageId',
      async (request, reply) => {
        const imageId = parsePositiveInt(request.params.imageId);
        if (!imageId) {
          return reply.code(400).send({ error: 'No encontramos la foto seleccionada.' });
        }

        const existingRaw = db.prepare('SELECT * FROM product_images WHERE id = ?').get(imageId);
        if (!existingRaw) {
          return reply.code(404).send({ error: 'Imagen no encontrada.' });
        }
        const existing = toPlain<ProductImageRow>(existingRaw);

        runTransaction(db, () => {
          db.prepare('DELETE FROM product_images WHERE id = ?').run(imageId);
          if (existing.is_primary) {
            const next = db
              .prepare(
                'SELECT id FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1'
              )
              .get(existing.product_id);
            if (next) {
              const nextId = toPlain<{ id: number }>(next).id;
              db.prepare('UPDATE product_images SET is_primary = 1 WHERE id = ?').run(nextId);
            }
          }
        });

        await deleteImageFiles(config.uploadsDir, existing.file_full, existing.file_thumb);

        return { product: fetchProductById(db, existing.product_id) };
      }
    );

    // --- CATEGORIES ---
    adminScope.get('/api/admin/categories', async () => {
      return { categories: fetchCategories(db, false) };
    });

    adminScope.post('/api/admin/categories', async (request, reply) => {
      const parsed = categorySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
      }
      const slug = slugify(parsed.data.slug && parsed.data.slug.length > 0 ? parsed.data.slug : parsed.data.name);
      if (!slug) {
        return reply.code(400).send({ error: 'Nombre de categoría inválido.' });
      }
      try {
        db.prepare(
          'INSERT INTO categories (slug, name, description, sort_order, is_active) VALUES (?, ?, ?, ?, ?)'
        ).run(slug, parsed.data.name, parsed.data.description, parsed.data.sort_order, parsed.data.is_active ? 1 : 0);
        return reply.code(201).send({ categories: fetchCategories(db, false) });
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          return reply.code(409).send({ error: 'Ya existe una categoría con ese nombre.' });
        }
        throw err;
      }
    });

    adminScope.put<{ Params: { id: string } }>('/api/admin/categories/:id', async (request, reply) => {
      const categoryId = parsePositiveInt(request.params.id);
      if (!categoryId) {
        return reply.code(400).send({ error: 'No encontramos la categoría seleccionada.' });
      }
      const existing = db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId);
      if (!existing) {
        return reply.code(404).send({ error: 'Categoría no encontrada.' });
      }
      const parsed = categorySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
      }
      const slug = slugify(parsed.data.slug && parsed.data.slug.length > 0 ? parsed.data.slug : parsed.data.name);
      try {
        db.prepare(
          `UPDATE categories SET slug = ?, name = ?, description = ?, sort_order = ?, is_active = ?, updated_at = datetime('now')
           WHERE id = ?`
        ).run(
          slug,
          parsed.data.name,
          parsed.data.description,
          parsed.data.sort_order,
          parsed.data.is_active ? 1 : 0,
          categoryId
        );
        return { categories: fetchCategories(db, false) };
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          return reply.code(409).send({ error: 'Ya existe otra categoría con ese nombre.' });
        }
        throw err;
      }
    });

    adminScope.delete<{ Params: { id: string } }>('/api/admin/categories/:id', async (request, reply) => {
      const categoryId = parsePositiveInt(request.params.id);
      if (!categoryId) {
        return reply.code(400).send({ error: 'No encontramos la categoría seleccionada.' });
      }
      db.prepare('DELETE FROM categories WHERE id = ?').run(categoryId);
      return { categories: fetchCategories(db, false) };
    });

    // --- SETTINGS ---
    adminScope.get('/api/admin/settings', async () => {
      return { settings: getSettingsMap(db) };
    });

    adminScope.put('/api/admin/settings', async (request, reply) => {
      const parsed = settingsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Formato de configuración inválido.' });
      }

      const upsert = db.prepare(
        `INSERT INTO store_settings (key, value, updated_at)
         VALUES (?, ?, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
      );

      runTransaction(db, () => {
        for (const [key, rawVal] of Object.entries(parsed.data)) {
          if (!ALLOWED_SETTINGS_KEYS.has(key)) continue;
          const value =
            key === 'whatsapp_primary' || key === 'whatsapp_secondary'
              ? sanitizePhone(rawVal)
              : key === 'show_wholesale_prices'
                ? rawVal === '1' || rawVal === 'true'
                  ? '1'
                  : '0'
                : rawVal.trim();
          upsert.run(key, value);
        }
      });

      return { settings: getSettingsMap(db) };
    });

    // --- PASSWORD ---
    adminScope.post('/api/admin/change-password', async (request, reply) => {
      const parsed = changePasswordSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
      }
      const adminId = request.adminUser!.id;
      const userRaw = db.prepare('SELECT id, password_hash FROM admin_users WHERE id = ?').get(adminId);
      if (!userRaw) {
        return reply.code(404).send({ error: 'Usuario no encontrado.' });
      }
      const user = toPlain<{ id: number; password_hash: string }>(userRaw);
      if (!verifyPassword(parsed.data.currentPassword, user.password_hash)) {
        return reply.code(401).send({ error: 'La contraseña actual no es correcta.' });
      }

      const nextHash = hashPassword(parsed.data.newPassword);
      const currentTokenHash = hashSessionToken(request.cookies[SESSION_COOKIE_NAME] || '');
      runTransaction(db, () => {
        db.prepare("UPDATE admin_users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
          nextHash,
          adminId
        );
        db.prepare('DELETE FROM admin_sessions WHERE admin_user_id = ? AND token_hash != ?').run(
          adminId,
          currentTokenHash
        );
      });
      return { ok: true };
    });
  });
}
