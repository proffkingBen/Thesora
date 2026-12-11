import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../../lib/prisma.js';

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function presentUser(user) {
  return {
    id: user.id,
    fullName: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function registerUser({ fullName, email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw httpError(409, 'Email already in use');

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: { name: fullName, email, passwordHash },
    select: { id: true, name: true, email: true, createdAt: true },
  });
  return presentUser(user);
}

export async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw httpError(401, 'Invalid email or password');

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

  return { token, user: presentUser(user) };
}
export async function getUserById(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, createdAt: true },
  });
  if (!user) throw httpError(404, 'User not found');
  return presentUser(user);
}