// One small wrapper around fetch(). Every API call in the app goes through it.
export const API_BASE_URL = 'https://khushnuma-backend.vercel.app/api/v1';

const TIMEOUT_MS = 15000;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null; // sent as "Authorization: Bearer <token>"
};

// The backend wraps every answer as { statusCode, data, message, success }.
type Envelope<T> = { statusCode: number; data: T; message: string; success: boolean };

export async function request<T>(path: string, opts: Options = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: opts.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('Could not reach the server. Please check your internet connection.');
  } finally {
    clearTimeout(timer);
  }

  let json: Partial<Envelope<T>> | null = null;
  try {
    json = (await res.json()) as Partial<Envelope<T>>;
  } catch {
    json = null; // the server answered with something that is not JSON
  }

  if (!res.ok || json?.success === false) {
    throw new ApiError(json?.message || `Something went wrong (${res.status}).`, res.status);
  }
  return json?.data as T;
}