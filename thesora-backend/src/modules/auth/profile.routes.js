import { Router } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    if (fullName.length < 2) {
      return res.status(400).json({ message: 'Enter your full name' });
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { name: fullName },
      select: { id: true, name: true, email: true, createdAt: true },
    });

    return res.json({
      user: {
        id: user.id,
        fullName: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 8 ||
      Buffer.byteLength(newPassword, 'utf8') > 72
    ) {
      return res.status(400).json({ message: 'Use a new password of 8 to 72 bytes' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      return res.status(400).json({ message: 'Your current password is incorrect' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(newPassword, 12) },
    });

    return res.json({ message: 'Password updated' });
  } catch (error) {
    return next(error);
  }
});

export default router;
