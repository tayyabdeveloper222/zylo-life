import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { ADDRESSES, Address, COURIERS, Courier } from './checkoutData';

export type CartItem = {
  id: string;
  name: string;
  color: string;
  size: string;
  price: number; // unit price
  qty: number;
  image?: string; // TODO: image URL from the API
  tint: string;
};

export type PaymentMethod = 'card' | 'cod' | 'apple' | 'klarna';

// TODO: replace with the cart API response (or start empty and add from Shop / Detail).
const INITIAL_ITEMS: CartItem[] = [
  { id: 'p1', name: 'Sculpted Cashmere Blazer', color: 'Noir Charcoal', size: 'Size M (EU 38)', price: 680, qty: 1, tint: '#4A4744' },
  { id: 'p5', name: 'Minimalist Loafers', color: 'Calfskin Black', size: 'Size 41', price: 295, qty: 1, tint: '#CFC8BC' },
];

type CartValue = {
  // cart
  items: CartItem[];
  count: number;
  subtotal: number;
  discountPct: number;
  discount: number;
  afterDiscount: number; // subtotal - discount (what the Cart page shows)
  shipping: number;
  total: number; // afterDiscount + shipping (what checkout steps show)
  changeQty: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  applyVoucher: (code: string) => { ok: boolean; message: string };
  // checkout choices
  address: Address;
  courier: Courier;
  method: PaymentMethod;
  setAddressId: (id: string) => void;
  setCourierId: (id: string) => void;
  setMethod: (m: PaymentMethod) => void;
};

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(INITIAL_ITEMS);
  const [discountPct, setDiscountPct] = useState(0);
  const [addressId, setAddressId] = useState(ADDRESSES[0].id);
  const [courierId, setCourierId] = useState(COURIERS[0].id);
  const [method, setMethod] = useState<PaymentMethod>('card');

  const changeQty = useCallback((id: string, delta: number) => {
    setItems(list =>
      list.map(i => (i.id === id ? { ...i, qty: Math.min(10, Math.max(1, i.qty + delta)) } : i)),
    );
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems(list => list.filter(i => i.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setDiscountPct(0);
  }, []);

  const applyVoucher = useCallback((code: string) => {
    // TODO: validate the code with the API. "ZYLO10" is only a demo code.
    if (code.trim().toUpperCase() === 'ZYLO10') {
      setDiscountPct(10);
      return { ok: true, message: 'Voucher applied: 10% off' };
    }
    setDiscountPct(0);
    return { ok: false, message: 'That code is not valid.' };
  }, []);

  const value = useMemo<CartValue>(() => {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
    const discount = (subtotal * discountPct) / 100;
    const afterDiscount = subtotal - discount;
    const address = ADDRESSES.find(a => a.id === addressId) ?? ADDRESSES[0];
    const courier = COURIERS.find(c => c.id === courierId) ?? COURIERS[0];
    return {
      items,
      count,
      subtotal,
      discountPct,
      discount,
      afterDiscount,
      shipping: courier.price,
      total: afterDiscount + courier.price,
      changeQty,
      removeItem,
      clearCart,
      applyVoucher,
      address,
      courier,
      method,
      setAddressId,
      setCourierId,
      setMethod,
    };
  }, [items, discountPct, addressId, courierId, method, changeQty, removeItem, clearCart, applyVoucher]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside <CartProvider>');
  }
  return ctx;
}