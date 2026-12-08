import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ApiError } from '../api/client';
import { countCartItems, getCart } from '../api/cartApi';
import { ApiProduct, fetchShopProducts } from '../api/shopApi';

// The signed-in user's bag from the server, joined with the product list so every
// line has a name, picture and the price of its size + colour.

export type CartLine = {
  id: string; // the cart row id
  productId: string;
  name: string;
  image?: string;
  size: string;
  color: string; // e.g. "#000000"
  qty: number;
  price: number; // unit price of this size + colour
};

let catalogueCache: ApiProduct[] | null = null; // the product list, loaded once

// The server may answer with the list itself or wrap it; accept both.
function rowsOf(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    for (const key of ['items', 'cart', 'cartItems', 'products', 'data']) {
      if (Array.isArray(data[key])) return data[key];
    }
  }
  return [];
}

function numberOf(data: any): number | null {
  if (typeof data === 'number') return data;
  if (typeof data === 'string' && data.trim() !== '' && !isNaN(Number(data))) return Number(data);
  if (data && typeof data === 'object') {
    for (const key of ['count', 'total', 'totalItems', 'cartCount', 'items']) {
      if (typeof data[key] === 'number') return data[key];
    }
  }
  return null;
}

// "M-#FF0000" -> size "M", colour "#FF0000"
function parseVariantKey(key: string) {
  const cut = key.lastIndexOf('-#');
  return {
    size: (cut > 0 ? key.slice(0, cut) : key.split('-')[0]).trim(),
    color: cut > 0 ? key.slice(cut + 1) : key.split('-').slice(1).join('-'),
  };
}

const firstUsableImage = (p?: ApiProduct): string | undefined =>
  (p?.images ?? [])
    .map(i => i.url)
    .find(u => u && !/\.svg(\?|$)/i.test(u));

const productIdOf = (r: any): string =>
  String(
    (r.product_id && typeof r.product_id === 'object'
      ? r.product_id._id ?? r.product_id.id
      : r.product_id ?? r.productId) ?? '',
  );

function toLines(rows: any[], catalogue: ApiProduct[]): CartLine[] {
  return rows.map(r => {
    const joined = r.product_id && typeof r.product_id === 'object' ? r.product_id : r.product;
    const productId = productIdOf(r);
    const prod = catalogue.find(p => p._id === productId);
    const size = String(r.size ?? '');
    const color = String(r.color ?? '');
    const match = Object.entries(prod?.variant_prices ?? {})
      .map(([k, v]) => ({ ...parseVariantKey(k), v }))
      .find(x => x.size === size && x.color.toLowerCase() === color.toLowerCase());
    const image = firstUsableImage(prod) ?? firstUsableImage(joined);
    return {
      id: String(r.id ?? r._id ?? r.cart_id ?? r.cartId ?? r.cart_item_id ?? r.cartItemId ?? ''),
      productId,
      name: prod?.name ?? joined?.name ?? r.name ?? 'Product',
      image: image ? encodeURI(image) : undefined,
      size,
      color,
      qty: Number(r.quantity ?? r.qty ?? 1) || 1,
      price: Number(
        match?.v.selling_price ?? r.price ?? joined?.selling_price ?? prod?.selling_price ?? 0,
      ),
    };
  });
}

export async function loadServerCart(token: string): Promise<{ lines: CartLine[]; count: number }> {
  const [cart, counted] = await Promise.all([
    getCart(token),
    countCartItems(token).catch(() => null),
  ]);
  const rows = rowsOf(cart);
  // Reload the product list only when a product in the bag is not in it yet.
  const known = !!catalogueCache && rows.every(r => catalogueCache!.some(p => p._id === productIdOf(r)));
  if (!known) {
    catalogueCache = await fetchShopProducts().catch(() => catalogueCache);
  }
  const lines = toLines(rows, catalogueCache ?? []);
  const itemQty = lines.reduce((n, l) => n + l.qty, 0);
  return { lines, count: numberOf(counted) ?? itemQty };
}

// For any screen that needs the bag: reloads each time the screen comes into view.
export function useServerCart(accessToken: string | null) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion(v => v + 1), []);

  useFocusEffect(
    useCallback(() => {
      if (!accessToken) {
        return;
      }
      let cancelled = false;
      setLoading(true);
      setError(null);
      loadServerCart(accessToken)
        .then(r => {
          if (!cancelled) {
            setLines(r.lines);
            setCount(r.count);
          }
        })
        .catch((e: unknown) => {
          if (!cancelled) {
            setError(
              e instanceof ApiError && e.status === 401
                ? 'Your session has expired. Please sign in again.'
                : e instanceof Error
                  ? e.message
                  : 'Could not load your bag.',
            );
          }
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
      return () => {
        cancelled = true;
      };
    }, [accessToken, version]),
  );

  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  return { lines, count, subtotal, loading, error, reload };
}