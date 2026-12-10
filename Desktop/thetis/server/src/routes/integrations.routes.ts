import { Router } from 'express';
import { getIntegrationsStatus, runAiJobMatch } from '../controllers/integrations.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);
router.get('/status', getIntegrationsStatus);
router.post('/ai-match', runAiJobMatch);

export default router;
