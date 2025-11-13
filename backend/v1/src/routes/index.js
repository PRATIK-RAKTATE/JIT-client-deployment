import { Router } from 'express';

const router = Router();

// Health-check or root welcome (optional; you already have /health globally)
router.get('/', (_req, res) => {
  res.json({ message: 'Welcome to Agriculture API v1' });
});



export default router;
