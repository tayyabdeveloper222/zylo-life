import { request } from './client';

// Only this file knows the field names the cart endpoints use.
export type AddToCartInput = {
  productId: string;
  size: string;
  color: string; // e.g. "#000000"
  quantity: number;
};

// POST /cart/addToCart  (needs the login token)
export function addToCart(input: AddToCartInput, token: string): Promise<unknown> {
  return request<unknown>('/cart/addToCart', {
    method: 'POST',
    token,
    body: {
      productId: input.productId,
      size: input.size,
      color: input.color,
      quantity: input.quantity,
    },
  });
}

// GET /cart/getCart  – every item in the signed-in user's bag.
export function getCart(token: string): Promise<unknown> {
  return request<unknown>('/cart/getCart', { token });
}

// GET /cart/countCartItems  – the number for the bag badge.
export function countCartItems(token: string): Promise<unknown> {
  return request<unknown>('/cart/countCartItems', { token });
}

// The three calls below are NOT confirmed yet: check each URL and body in Postman
// (Update Cart Item, Delete Cart Item, Clear Cart) and change them here only.

// PATCH /cart/updateCartItem/:id
export function updateCartItem(id: string, quantity: number, token: string): Promise<unknown> {
  return request<unknown>(`/cart/updateCartItem/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: { quantity },
  });
}

// DELETE /cart/deleteCartItem/:id
export function deleteCartItem(id: string, token: string): Promise<unknown> {
  return request<unknown>(`/cart/deleteCartItem/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

// DELETE /cart/clearCart
export function clearCart(token: string): Promise<unknown> {
  return request<unknown>('/cart/clearCart', { method: 'DELETE', token });
}