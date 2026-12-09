import { ApiError, request } from './client';

// What the backend stores for one address. Each row has two ids (`id` and `_id`).
export type Address = {
  id: string;
  altId: string; // the other id, tried if the first one is not accepted
  firstName: string;
  lastName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
};

export type AddressInput = Omit<Address, 'id' | 'altId'>;

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v));

function toAddress(raw: unknown): Address | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const r = raw as Record<string, unknown>;
  const id = str(r.id || r._id);
  if (!id || r.line1 === undefined) {
    return null;
  }
  const other = str(r._id) && str(r._id) !== id ? str(r._id) : str(r.id) !== id ? str(r.id) : '';
  return {
    id,
    altId: other,
    firstName: str(r.firstName),
    lastName: str(r.lastName),
    phone: str(r.phone),
    line1: str(r.line1),
    line2: str(r.line2),
    city: str(r.city),
    state: str(r.state),
    pincode: str(r.pincode),
    isDefault: r.isDefault === true,
  };
}

// Finds the list of addresses inside any answer: the array itself, or a field of it
// (user.addresses, data.addresses ...). Returns null when there is no address list.
function findList(data: unknown, depth = 0): Address[] | null {
  if (depth > 3 || !data || typeof data !== 'object') {
    return null;
  }
  if (Array.isArray(data)) {
    const rows = data.map(toAddress);
    if (data.length > 0 && rows.every(Boolean)) {
      return rows as Address[];
    }
    return data.length === 0 ? [] : null;
  }
  const obj = data as Record<string, unknown>;
  for (const key of ['addresses', 'address', 'user']) {
    if (key in obj) {
      const found = findList(obj[key], depth + 1);
      if (found) {
        return found;
      }
    }
  }
  return null;
}

// Add / update / delete answer with the full list in most backends. When they do not,
// the caller reloads the list.
export const listFrom = (data: unknown): Address[] | null => findList(data);

// TODO: confirm the path and that the list lives in this answer ("Current User").
export async function fetchAddresses(token: string): Promise<Address[]> {
  const data = await request<unknown>('/user/currentUser', { method: 'POST', token });
  if (__DEV__) {
    console.log('currentUser answer:', JSON.stringify(data)?.slice(0, 600));
  }
  return findList(data) ?? [];
}

export async function addAddress(input: AddressInput, token: string): Promise<Address[] | null> {
  const data = await request<unknown>('/user/addAddresses', { method: 'POST', body: input, token });
  return findList(data);
}

// The backend may expect either of the two ids. Try `id` first, then `_id`.
async function withIds<T>(a: Address, run: (id: string) => Promise<T>): Promise<T> {
  try {
    return await run(a.id);
  } catch (e) {
    if (a.altId && e instanceof ApiError && e.status !== 0 && e.status !== 401) {
      return run(a.altId);
    }
    throw e;
  }
}

export async function updateAddress(
  a: Address,
  input: AddressInput,
  token: string,
): Promise<Address[] | null> {
  const data = await withIds(a, id =>
    request<unknown>(`/user/updateAddresses/${id}`, { method: 'PATCH', body: input, token }),
  );
  return findList(data);
}

export async function deleteAddress(a: Address, token: string): Promise<Address[] | null> {
  const data = await withIds(a, id =>
    request<unknown>(`/user/deleteAddresses/${id}`, { method: 'DELETE', token }),
  );
  return findList(data);
}