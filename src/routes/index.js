import { Router } from 'express';
import health from './health.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({ message: 'Hello from Express' });
});

router.use(health);

export default router;
