import type { Request, Response, NextFunction } from 'express';
import { HttpError } from '../errors/http-error.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'El JSON del body no es válido' });
      return;
    }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
}

