import { request } from './client';

// Only this file knows the field names the products endpoint uses.
export type ApiVariant = {
  marked_price: number;
  discount: number;
  selling_price: number;
  sku: string;
};

export type ApiProduct = {
  _id: string;
  name: string;
  description?: string;
  category?: string[];
  brand?: { _id: string; name: string } | null;
  variant_prices?: Record<string, ApiVariant>; // key looks like "M-#FF0000" (size-colour)
  details?: { title: string; description: string }[];
  images?: { url: string; key: string }[];
  rating?: number;
  reviewCount?: number;
  SKU?: string;
  sizes?: { size: string; quantity: number }[]; // stock; repeats once per colour
  selling_price?: number;
  createdAt?: string;
  active?: boolean;
};

const PAGE_SIZE = 50;
const MAX_PAGES = 10; // safety stop

// GET /products/getAllShopProducts?page=1&limit=50
// Keeps asking for the next page until the server returns a short page.
export async function fetchShopProducts(): Promise<ApiProduct[]> {
  const all: ApiProduct[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const rows = await request<ApiProduct[]>(
      `/products/getAllShopProducts?page=${page}&limit=${PAGE_SIZE}`,
    );
    const list = Array.isArray(rows) ? rows : [];
    all.push(...list);
    if (list.length < PAGE_SIZE) {
      break;
    }
  }
  return all;
}