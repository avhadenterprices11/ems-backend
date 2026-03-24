import { Router } from 'express';
import { IntegrationsController } from '../controllers/integrations.controller';

const router = Router();
const integrationsController = new IntegrationsController();

// Global Integrations
router.get('/global', (req, res) => integrationsController.getGlobalIntegrations(req, res));
router.post('/global', (req, res) => integrationsController.upsertGlobalIntegration(req, res));
router.post('/global/test-email', (req, res) => integrationsController.testEmailConnection(req, res));

// Event-specific Integrations
router.get('/event/:eventId', (req, res) => integrationsController.getEventIntegrations(req, res));
router.post('/event/:eventId', (req, res) => integrationsController.upsertEventIntegration(req, res));
router.post('/event/:eventId/save-all', (req, res) => integrationsController.saveAllEventIntegrations(req, res));

// Generic actions
router.post('/test-connection/:configId', (req, res) => integrationsController.testConnection(req, res));
router.delete('/:configId', (req, res) => integrationsController.deleteIntegration(req, res));

export default router;
