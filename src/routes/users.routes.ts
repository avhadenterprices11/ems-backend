import { Router } from 'express';
import { UsersController } from '../controllers/users.controller';

const router = Router();
const usersController = new UsersController();

// User Statistics
router.get('/stats', (req, res) => usersController.getUserStats(req, res));

// User Listing
router.get('/', (req, res) => usersController.getUsers(req, res));

// Single User CRUD
router.get('/:id', (req, res) => usersController.getUserById(req, res));
router.post('/', (req, res) => usersController.createUser(req, res));
router.put('/:id', (req, res) => usersController.updateUser(req, res));
router.delete('/:id', (req, res) => usersController.deleteUser(req, res));

export default router;
