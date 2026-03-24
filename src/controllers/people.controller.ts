import { Request, Response } from 'express';
import { PeopleService } from '../services/people.service';

const peopleService = new PeopleService();

export class PeopleController {
  /**
   * Get unified profile for a person
   */
  async getPersonProfile(req: Request, res: Response) {
    try {
      const { email } = req.params;
      if (!email) {
        return res.status(400).json({ message: 'Email is required' });
      }

      const result = await peopleService.getPersonProfile(email);
      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Error fetching person profile:', error);
      return res.status(500).json({ message: 'Failed to fetch person profile' });
    }
  }

  /**
   * Resolve email from record ID
   */
  async resolveEmail(req: Request, res: Response) {
    try {
      const { type, id } = req.params;
      if (!type || !id) {
        return res.status(400).json({ message: 'Type and ID are required' });
      }

      const result = await peopleService.resolveEmail(type, id);
      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Error resolving email:', error);
      if (error.message.includes('not found')) {
        return res.status(404).json({ message: error.message });
      }
      return res.status(500).json({ message: 'Failed to resolve email' });
    }
  }

  /**
   * Update person profile (metadata)
   */
  async updatePersonProfile(req: Request, res: Response) {
    try {
      const { email } = req.params;
      const data = req.body;

      if (!email) {
        return res.status(400).json({ message: 'Email is required' });
      }

      await peopleService.updatePersonProfile(email, data);
      return res.status(200).json({ message: 'Profile updated successfully' });
    } catch (error: any) {
      console.error('Error updating person profile:', error);
      if (error.message.includes('not found')) {
        return res.status(404).json({ message: error.message });
      }
      return res.status(500).json({ message: error.message || 'Failed to update profile' });
    }
  }

  /**
   * Create a new person profile
   */
  async createPersonProfile(req: Request, res: Response) {
    try {
      const data = req.body;
      if (!data.email) {
        return res.status(400).json({ message: 'Email is required' });
      }

      const result = await peopleService.createPersonProfile(data);
      return res.status(201).json(result);
    } catch (error: any) {
      console.error('Detailed error creating person profile:', error);
      if (error.message.includes('already exists')) {
        return res.status(400).json({ message: error.message });
      }
      return res.status(500).json({ 
        message: 'Failed to create person profile',
        error: error.message,
        detail: error.detail || error.hint
      });
    }
  }

  /**
   * Get all registrations (global)
   */
  async getGlobalRegistrations(req: Request, res: Response) {
    try {
      const { status, payment_status, search, page, limit, sort_by, sort_order, start_date, end_date } = req.query;

      const result = await peopleService.getGlobalRegistrations({
        status: status as string,
        payment_status: payment_status as string,
        search: search as string,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
        sort_by: sort_by as string,
        sort_order: sort_order as 'asc' | 'desc',
        start_date: start_date as string,
        end_date: end_date as string,
      });

      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Error fetching global registrations:', error);
      return res.status(500).json({ message: 'Failed to fetch registrations' });
    }
  }

  /**
   * Get global registration stats
   */
  async getGlobalRegistrationStats(req: Request, res: Response) {
    try {
      const stats = await peopleService.getGlobalRegistrationStats();
      return res.status(200).json(stats);
    } catch (error: any) {
      console.error('Error fetching global registration stats:', error);
      return res.status(500).json({ message: 'Failed to fetch registration stats' });
    }
  }
}
