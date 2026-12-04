import { Router } from 'express';
import health from './health.js';
import whoami from './whoami.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({ message: 'Hello from Express' });
});

router.use(health);
router.use(whoami);

export default router;
