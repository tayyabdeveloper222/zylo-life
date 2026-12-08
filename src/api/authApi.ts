import { request } from './client';

// Only this file knows the field names the backend uses.
export type ApiUser = {
  _id: string;
  email: string;
  name: string;
  countryCode?: string;
  phone?: string;
  role?: string;
  isVerified?: boolean;
};

export type Session = {
  user: ApiUser;
  accessToken: string;
  refreshToken: string;
};

// POST /user/login
export function login(email: string, password: string): Promise<Session> {
  return request<Session>('/user/login', { method: 'POST', body: { email, password } });
}

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  countryCode?: string; // e.g. "+91"
  phone?: string; // digits only, e.g. "9889519303"
};

// POST /user/register
// If the backend expects different field names, change them ONLY here.
export function register(input: RegisterInput): Promise<unknown> {
  const body: Record<string, string> = {
    name: input.name,
    email: input.email,
    password: input.password,
  };
  if (input.phone) {
    body.countryCode = input.countryCode ?? '';
    body.phone = input.phone;
  }
  return request<unknown>('/user/register', { method: 'POST', body });
}

// POST /user/sendResetPasswordOtp  – emails a one-time code to the user.
// If the backend expects different field names, change them ONLY here.
export function sendResetPasswordOtp(email: string): Promise<unknown> {
  return request<unknown>('/user/sendResetPasswordOtp', { method: 'POST', body: { email } });
}

// POST /user/verifyOtp  – step 2 of the reset flow: checks the code before the
// new-password screen opens. A wrong code makes the server answer with an error,
// which the Verify screen shows. Field names live only here.
export async function verifyResetPasswordOtp(email: string, otp: string): Promise<void> {
  await request<unknown>('/user/verifyOtp', { method: 'POST', body: { email, otp } });
}

export type ResetPasswordInput = {
  email: string;
  newPassword: string;
  // The code was already checked by /user/verifyOtp. Pass it only if the backend
  // still needs it here; when it is left out, the field is not sent at all.
  otp?: string;
};

// POST /user/resetPassword  – saves the new password.
export function resetPassword(input: ResetPasswordInput): Promise<unknown> {
  const body: Record<string, string> = { email: input.email, newPassword: input.newPassword };
  if (input.otp) {
    body.otp = input.otp;
  }
  return request<unknown>('/user/resetPassword', { method: 'POST', body });
}