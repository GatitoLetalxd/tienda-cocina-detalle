import type { DatabaseSync } from 'node:sqlite';
import { toPlain, toPlainList } from '../db/connection.js';
import type {
  CategoryDTO,
  CategoryRow,
  ProductDTO,
  ProductImageRow,
  ProductRow,
  ProductVariantRow,
} from '../types.js';

export function buildImageUrl(filename: string): string {
  return `/uploads/${filename}`;
}

export function fetchCategories(db: DatabaseSync, onlyActive: boolean): CategoryDTO[] {
  const whereClause = onlyActive ? 'WHERE c.is_active = 1' : '';
  const rows = toPlainList<CategoryRow & { product_count: number }>(
    db
      .prepare(
        `SELECT c.*,
           (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id ${onlyActive ? 'AND p.is_active = 1' : ''}) AS product_count
         FROM categories c
         ${whereClause}
         ORDER BY c.sort_order ASC, c.name ASC`
      )
      .all()
  );
  return rows.map((row) => ({
    ...row,
    is_active: Boolean(row.is_active),
  }));
}

export function hydrateProducts(
  db: DatabaseSync,
  rows: Array<ProductRow & { category_name: string | null; category_slug: string | null }>,
  onlyActiveVariants: boolean
): ProductDTO[] {
  if (rows.length === 0) return [];

  const productIds = rows.map((r) => r.id);
  const placeholders = productIds.map(() => '?').join(',');

  const variantWhere = onlyActiveVariants ? 'AND is_active = 1' : '';
  const variantRows = toPlainList<ProductVariantRow>(
    db
      .prepare(
        `SELECT * FROM product_variants
         WHERE product_id IN (${placeholders}) ${variantWhere}
         ORDER BY sort_order ASC, id ASC`
      )
      .all(...productIds)
  );

  const imageRows = toPlainList<ProductImageRow>(
    db
      .prepare(
        `SELECT * FROM product_images
         WHERE product_id IN (${placeholders})
         ORDER BY is_primary DESC, sort_order ASC, id ASC`
      )
      .all(...productIds)
  );

  const variantsByProduct = new Map<number, ProductDTO['variants']>();
  for (const v of variantRows) {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push({ ...v, is_active: Boolean(v.is_active) });
    variantsByProduct.set(v.product_id, list);
  }

  const imagesByProduct = new Map<number, ProductDTO['images']>();
  for (const img of imageRows) {
    const list = imagesByProduct.get(img.product_id) ?? [];
    list.push({
      ...img,
      is_primary: Boolean(img.is_primary),
      url_full: buildImageUrl(img.file_full),
      url_thumb: buildImageUrl(img.file_thumb),
    });
    imagesByProduct.set(img.product_id, list);
  }

  return rows.map((row) => ({
    ...row,
    is_featured: Boolean(row.is_featured),
    is_active: Boolean(row.is_active),
    variants: variantsByProduct.get(row.id) ?? [],
    images: imagesByProduct.get(row.id) ?? [],
  }));
}

export function fetchProducts(db: DatabaseSync, onlyActive: boolean): ProductDTO[] {
  const whereClause = onlyActive
    ? 'WHERE p.is_active = 1 AND (p.category_id IS NULL OR c.is_active = 1)'
    : '';
  const rows = toPlainList<ProductRow & { category_name: string | null; category_slug: string | null }>(
    db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         ${whereClause}
         ORDER BY p.is_featured DESC, p.sort_order ASC, p.id ASC`
      )
      .all()
  );
  return hydrateProducts(db, rows, onlyActive);
}

export function fetchProductById(db: DatabaseSync, id: number): ProductDTO | null {
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    )
    .get(id);
  if (!row) return null;
  const plain = toPlain<ProductRow & { category_name: string | null; category_slug: string | null }>(row);
  return hydrateProducts(db, [plain], false)[0] ?? null;
}

export function fetchProductBySlug(db: DatabaseSync, slug: string, onlyActive: boolean): ProductDTO | null {
  const activeClause = onlyActive
    ? 'AND p.is_active = 1 AND (p.category_id IS NULL OR c.is_active = 1)'
    : '';
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? ${activeClause}`
    )
    .get(slug);
  if (!row) return null;
  const plain = toPlain<ProductRow & { category_name: string | null; category_slug: string | null }>(row);
  return hydrateProducts(db, [plain], onlyActive)[0] ?? null;
}
