import { Router } from 'express';
import { FormController } from '../controllers/forms.controller';

const router = Router();
const formController = new FormController();

// Form Statistics
router.get('/stats', (req, res) => formController.stats(req, res));

// Bulk Actions
router.post('/bulk-action', (req, res) => formController.bulkAction(req, res));

// Form CRUD
router.get('/', (req, res) => formController.list(req, res));
router.get('/:id', (req, res) => formController.getById(req, res));
router.post('/', (req, res) => formController.create(req, res));
router.put('/:id', (req, res) => formController.update(req, res));
router.delete('/:id', (req, res) => formController.delete(req, res));

export default router;
