import { Router } from 'express';
import { getAllUserIntegrations, disconnectIntegration, getAllUserTokens, getUserToken } from '../controllers/integrationController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

router.get('/integrations', authMiddleware, getAllUserIntegrations);
router.delete('/deleteIntegration', authMiddleware, disconnectIntegration);
router.get('/tokens', authMiddleware, getAllUserTokens);
router.get('/tokens/:integrationName', authMiddleware, getUserToken);

export default router;
