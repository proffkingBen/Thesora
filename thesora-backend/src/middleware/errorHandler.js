import multer from 'multer';
import { z } from 'zod';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || (err instanceof multer.MulterError ? 400 : err instanceof z.ZodError ? 400 : 500);
  if (status === 500) console.error(err);
  return res.status(status).json({
    message: status === 500 ? 'Something went wrong' : err.message,
  });
}