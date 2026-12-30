import type {
  AdminUser,
  CatalogResponse,
  Category,
  Product,
  StoreSettings,
} from './types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body !== undefined && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(init?.headers ?? {}),
    },
  });

  let data: unknown = null;
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }

  if (!res.ok) {
    const errMsg =
      (data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : null) ?? 'No pudimos cargar los datos en este momento. Intenta de nuevo en unos segundos.';
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return data as T;
}

export const api = {
  getCatalog: () => requestJson<CatalogResponse>('/api/catalog'),

  // Auth
  login: (username: string, password: string) =>
    requestJson<{ user: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: () =>
    requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => requestJson<{ user: AdminUser }>('/api/auth/me'),

  // Admin products
  getAdminProducts: () => requestJson<{ products: Product[] }>('/api/admin/products'),
  createProduct: (payload: Record<string, unknown>) =>
    requestJson<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProduct: (id: number, payload: Record<string, unknown>) =>
    requestJson<{ product: Product }>(`/api/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  quickPatchProduct: (id: number, payload: Record<string, unknown>) =>
    requestJson<{ product: Product }>(`/api/admin/products/${id}/quick`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id: number) =>
    requestJson<{ ok: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' }),

  // Admin images
  uploadProductImages: (productId: number, formData: FormData) =>
    requestJson<{ product: Product }>(`/api/admin/products/${productId}/images`, {
      method: 'POST',
      body: formData,
    }),
  replaceImage: (imageId: number, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return requestJson<{ product: Product }>(`/api/admin/images/${imageId}/replace`, {
      method: 'PUT',
      body: fd,
    });
  },
  updateImageMeta: (
    imageId: number,
    payload: { variant_id?: number | null; alt_text?: string; is_primary?: boolean }
  ) =>
    requestJson<{ product: Product }>(`/api/admin/images/${imageId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  reorderImages: (productId: number, imageIds: number[]) =>
    requestJson<{ product: Product }>(`/api/admin/products/${productId}/images/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ imageIds }),
    }),
  deleteImage: (imageId: number) =>
    requestJson<{ product: Product }>(`/api/admin/images/${imageId}`, {
      method: 'DELETE',
    }),

  // Admin categories
  getAdminCategories: () => requestJson<{ categories: Category[] }>('/api/admin/categories'),
  createCategory: (payload: Record<string, unknown>) =>
    requestJson<{ categories: Category[] }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCategory: (id: number, payload: Record<string, unknown>) =>
    requestJson<{ categories: Category[] }>(`/api/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id: number) =>
    requestJson<{ categories: Category[] }>(`/api/admin/categories/${id}`, {
      method: 'DELETE',
    }),

  // Admin settings & password
  getAdminSettings: () => requestJson<{ settings: StoreSettings }>('/api/admin/settings'),
  updateAdminSettings: (payload: Record<string, string>) =>
    requestJson<{ settings: StoreSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    requestJson<{ ok: boolean }>('/api/admin/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};
