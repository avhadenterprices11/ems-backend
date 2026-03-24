import { Request, Response } from 'express';
import { FormService } from '../services/forms.service';
import { CreateFormDto, UpdateFormDto } from '../dtos/forms.dto';

export class FormController {
  private formService: FormService;

  constructor() {
    this.formService = new FormService();
  }

  async list(req: Request, res: Response): Promise<void> {
    try {
      const { search, status, type, page, limit, pageSize } = req.query;
      const result = await this.formService.getForms({
        search: search as string,
        status: status as string,
        type: type as string,
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : (pageSize ? parseInt(pageSize as string, 10) : undefined),
      });
      res.status(200).json(result);
    } catch (error) {
      console.error('Error fetching forms:', error);
      res.status(500).json({ message: 'Failed to fetch forms' });
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const form = await this.formService.getFormById(parseInt(id, 10));
      if (!form) {
        res.status(404).json({ message: 'Form not found' });
        return;
      }
      res.status(200).json(form);
    } catch (error) {
      console.error('Error fetching form details:', error);
      res.status(500).json({ message: 'Failed to fetch form details' });
    }
  }

  async stats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.formService.getFormStats();
      res.status(200).json(stats);
    } catch (error) {
      console.error('Error fetching form stats:', error);
      res.status(500).json({ message: 'Failed to fetch form stats' });
    }
  }

  async create(req: Request, res: Response): Promise<void> {
    try {
      const input = req.body as CreateFormDto;
      const result = await this.formService.createForm(input);
      res.status(201).json(result);
    } catch (error: any) {
      console.error('Error creating form:', error.message || error);
      res.status(500).json({ message: 'Failed to create form', error: error.message });
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const input = req.body as UpdateFormDto;
      const result = await this.formService.updateForm(parseInt(id, 10), input);
      res.status(200).json(result);
    } catch (error) {
      console.error('Error updating form:', error);
      res.status(500).json({ message: 'Failed to update form' });
    }
  }

  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await this.formService.deleteForm(parseInt(id, 10));
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting form:', error);
      res.status(500).json({ message: 'Failed to delete form' });
    }
  }

  async bulkAction(req: Request, res: Response): Promise<void> {
    try {
      const { formIds, action } = req.body;
      if (!formIds || !Array.isArray(formIds) || !action) {
        res.status(400).json({ message: 'Invalid bulk action request' });
        return;
      }
      await this.formService.bulkAction(formIds, action);
      res.status(200).json({ success: true });
    } catch (error) {
      console.error('Error performing bulk action:', error);
      res.status(500).json({ message: 'Failed to perform bulk action' });
    }
  }
}
