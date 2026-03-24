import { Request, Response } from 'express';
import { UsersService, CreateUserInput, UpdateUserInput } from '../services/users.service';

const usersService = new UsersService();

export class UsersController {
  async getUsers(req: Request, res: Response) {
    try {
      const { search, role, record_status, page, limit, sort_by, sort_order, start_date, end_date } = req.query;

      const result = await usersService.getUsers({
        search: search as string,
        role: role as string,
        record_status: record_status as string,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
        sort_by: sort_by as string,
        sort_order: sort_order as 'asc' | 'desc',
        start_date: start_date as string,
        end_date: end_date as string,
      });

      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      return res.status(500).json({ message: 'Failed to fetch users' });
    }
  }

  async getUserById(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid User ID' });
      }

      const user = await usersService.getUserById(id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      return res.status(200).json(user);
    } catch (error: any) {
      console.error('Error fetching user:', error);
      return res.status(500).json({ message: 'Failed to fetch user' });
    }
  }

  async createUser(req: Request, res: Response) {
    try {
      const { first_name, last_name, email, password, role, phone, organization, job_title } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      // In a real app, we would hash the password here
      // For now, assuming password_hash is provided or handled simply
      const input: CreateUserInput = {
        first_name,
        last_name,
        email: email.toLowerCase(),
        password_hash: password, // Simplified for now
        role: role || 'user',
        phone,
        organization,
        job_title,
        is_active: true
      };

      const user = await usersService.createUser(input);
      return res.status(201).json(user);
    } catch (error: any) {
      console.error('Error creating user:', error);
      if (error.message.includes('unique constraint')) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      return res.status(500).json({ message: 'Failed to create user' });
    }
  }

  async updateUser(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid User ID' });
      }

      const user = await usersService.updateUser(id, req.body);
      return res.status(200).json(user);
    } catch (error: any) {
      console.error('Error updating user:', error);
      if (error.message === 'User not found') {
        return res.status(404).json({ message: error.message });
      }
      if (error.message === 'Email already in use') {
        return res.status(400).json({ message: error.message });
      }
      return res.status(500).json({ message: 'Failed to update user' });
    }
  }

  async deleteUser(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid User ID' });
      }

      await usersService.deleteUser(id);
      return res.status(200).json({ message: 'User deleted successfully' });
    } catch (error: any) {
      console.error('Error deleting user:', error);
      if (error.message === 'User not found') {
        return res.status(404).json({ message: error.message });
      }
      return res.status(500).json({ message: 'Failed to delete user' });
    }
  }

  async getUserStats(req: Request, res: Response) {
    try {
      const stats = await usersService.getUserStats();
      return res.status(200).json(stats);
    } catch (error: any) {
      console.error('Error fetching user stats:', error);
      return res.status(500).json({ message: 'Failed to fetch user stats' });
    }
  }
}
