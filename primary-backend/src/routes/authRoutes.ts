import { Router } from 'express';
import { getUserProfile, getTokens } from '../controllers/authController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

router.get('/profile', authMiddleware, getUserProfile);
router.post('/tokens', authMiddleware, getTokens)

export default router;