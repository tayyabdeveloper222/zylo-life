export type OrderItem = {
  id: string;
  name: string;
  color: string;
  size: string;
  qty: number;
  price: number; // unit price
  image?: string;
  tint: string;
};

// A snapshot of the order, passed to the confirmation screen
// (the cart is emptied as soon as the order is placed).
export type Order = {
  reference: string; // TODO: comes from the API
  placedAt: number; // ms timestamp
  items: OrderItem[];
  total: number;
  courierName: string;
  shippingPrice: number;
  deliveryFrom: number; // ms timestamp
  deliveryTo: number; // ms timestamp
  paymentLabel: string; // "Mastercard • • 4821"
  address: { name: string; line1: string; line2: string };
};