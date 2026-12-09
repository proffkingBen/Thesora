import { z } from 'zod';
import { registerUser, loginUser, getUserById } from './auth.service.js';

const email = z.string().trim().toLowerCase().email();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email,
  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1),
});

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function validate(schema, body, res) {
  const result = schema.safeParse(body);
  if (!result.success) {
    res.status(400).json({
      error: 'Validation failed',
      details: result.error.issues.map((i) => i.message),
    });
    return null;
  }
  return result.data;
}

export async function register(req, res) {
  const data = validate(registerSchema, req.body, res);
  if (!data) return;
  const user = await registerUser(data);
  res.status(201).json({ user });
}

export async function login(req, res) {
  const data = validate(loginSchema, req.body, res);
  if (!data) return;
  const { token, user } = await loginUser(data);
  res.cookie('token', token, cookieOptions);
  res.json({ user });
}
export async function me(req, res) {
  const user = await getUserById(req.userId);
  res.json({ user });
}

export function logout(req, res) {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
  res.json({ message: 'Logged out' });
}