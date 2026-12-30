import type { FastifyInstance } from 'fastify';
import type { DatabaseSync } from 'node:sqlite';
import { getSettingsMap } from '../db/connection.js';
import { fetchCategories, fetchProductBySlug, fetchProducts } from '../services/catalog.js';

export async function registerPublicRoutes(fastify: FastifyInstance, db: DatabaseSync): Promise<void> {
  fastify.get('/api/health', async () => {
    return { status: 'ok', service: 'cocina-detalle-api', timestamp: new Date().toISOString() };
  });

  fastify.get('/api/catalog', async (_request, reply) => {
    const categories = fetchCategories(db, true);
    const products = fetchProducts(db, true);
    const settings = getSettingsMap(db);
    reply.header('Cache-Control', 'public, max-age=15');
    return { categories, products, settings };
  });

  fastify.get<{ Params: { slug: string } }>('/api/products/:slug', async (request, reply) => {
    const product = fetchProductBySlug(db, request.params.slug, true);
    if (!product) {
      return reply.code(404).send({ error: 'Producto no encontrado.' });
    }
    return { product };
  });
}
