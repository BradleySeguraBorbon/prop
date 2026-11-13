import { Router } from 'express';

import { requireAuth, type AuthLocals } from '../middleware/auth.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});

// Prueba la autenticación: devuelve el usuario del token
healthRouter.get('/me', requireAuth, (_req, res) => {
  const { userId } = res.locals as AuthLocals;
  res.json({ userId });
});
