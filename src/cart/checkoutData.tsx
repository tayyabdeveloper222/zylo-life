export type Address = {
  id: string;
  label: string; // HOME ATELIER
  name: string;
  line1: string;
  line2: string;
  isDefault?: boolean;
};

export type Courier = {
  id: string;
  name: string;
  eta: string;
  minDays: number; // for the delivery estimate
  maxDays: number;
  note: string;
  price: number;
};

// TODO: load the user's saved addresses from the API.
export const ADDRESSES: Address[] = [
  { id: 'a1', label: 'HOME ATELIER', name: 'Camille Laurent', line1: '428 Rue Saint-Honoré, Apt 4B', line2: '75001 Paris, France', isDefault: true },
  { id: 'a2', label: 'STUDIO', name: 'Camille Laurent', line1: '12 Rue de Rivoli, 3rd Floor', line2: '75004 Paris, France' },
];

// TODO: load shipping options from the API.
export const COURIERS: Courier[] = [
  { id: 'standard', name: 'Standard Express', eta: '2–3 days', minDays: 2, maxDays: 3, note: '2–3 business days • Carbon-neutral', price: 0 },
  { id: 'express', name: 'Express Courier', eta: 'next day', minDays: 1, maxDays: 1, note: 'Next day guaranteed dispatch', price: 15 },
];

// TODO: from the logged-in user.
export const CONTACT = { email: 'c.laurent@paris.com', phone: '+33 6 12 34 56 78' };

// TODO: load the saved card from the payment provider. Never store full card numbers
// or CVV yourself; use the provider's SDK (Stripe, etc.) to collect and tokenize them.
export const SAVED_CARD = { brand: 'MASTERCARD', last4: '4821', holder: 'Camille Laurent', exp: '09/27' };