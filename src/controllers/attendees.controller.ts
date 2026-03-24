import { Request, Response } from 'express';
import { AttendeesService } from '../services/attendees.service';

const attendeesService = new AttendeesService();

export class AttendeesController {
  // Helper to extract eventId from params or query
  private getEventId(req: Request): number | null {
    const eventIdParam = req.params.eventId || req.query.eventId;
    if (!eventIdParam) return null;
    const eventId = parseInt(eventIdParam as string, 10);
    return isNaN(eventId) ? null : eventId;
  }

  // Get attendees list (issued tickets for the event)
  async getAttendees(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      const { is_checked_in, search, page, limit, sort_by, sort_order, start_date, end_date } = req.query;

      // Support legacy checkin_status=checked_in / not_checked_in query param
      let checkedInFilter: boolean | undefined;
      if (is_checked_in !== undefined) {
        checkedInFilter = is_checked_in === 'true';
      } else if (req.query.checkin_status === 'checked_in') {
        checkedInFilter = true;
      } else if (req.query.checkin_status === 'not_checked_in') {
        checkedInFilter = false;
      }

      const result = await attendeesService.getAttendees({
        event_id: eventId || undefined,
        is_checked_in: checkedInFilter,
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
      console.error('Error fetching attendees:', error);
      return res.status(500).json({ message: 'Failed to fetch attendees' });
    }
  }

  // Get single attendee (issued ticket) by ID
  async getAttendeeById(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      const attendeeId = parseInt(req.params.attendeeId, 10);

      if (!eventId || isNaN(attendeeId)) {
        return res.status(400).json({ message: 'Valid Event ID and Attendee ID are required' });
      }

      const attendee = await attendeesService.getAttendeeById(eventId, attendeeId);

      if (!attendee) {
        return res.status(404).json({ message: 'Attendee not found' });
      }

      return res.status(200).json(attendee);
    } catch (error: any) {
      console.error('Error fetching attendee:', error);
      return res.status(500).json({ message: 'Failed to fetch attendee' });
    }
  }

  // Get check-in metrics
  async getCheckinMetrics(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);

      const metrics = await attendeesService.getCheckinMetrics(eventId || undefined);
      return res.status(200).json(metrics);
    } catch (error: any) {
      console.error('Error fetching check-in metrics:', error);
      return res.status(500).json({ message: 'Failed to fetch metrics' });
    }
  }

  // Manual check-in by issued ticket ID
  async manualCheckin(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      const attendeeId = parseInt(req.params.attendeeId, 10);

      if (!eventId || isNaN(attendeeId)) {
        return res.status(400).json({ message: 'Valid Event ID and Attendee ID are required' });
      }

      const { location } = req.body;
      const result = await attendeesService.manualCheckin(eventId, attendeeId, location);

      if (!result.success) {
        return res.status(400).json({ message: result.message });
      }

      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Error processing manual check-in:', error);
      return res.status(500).json({ message: 'Failed to process check-in' });
    }
  }

  // Undo check-in
  async undoCheckin(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      const attendeeId = parseInt(req.params.attendeeId, 10);

      if (!eventId || isNaN(attendeeId)) {
        return res.status(400).json({ message: 'Valid Event ID and Attendee ID are required' });
      }

      const result = await attendeesService.undoCheckin(eventId, attendeeId);

      if (!result.success) {
        return res.status(400).json({ message: result.message });
      }

      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Error undoing check-in:', error);
      return res.status(500).json({ message: 'Failed to undo check-in' });
    }
  }

  // Mark as No Show
  async markAsNoShow(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      const attendeeId = parseInt(req.params.attendeeId, 10);
      if (!eventId || isNaN(attendeeId)) {
        return res.status(400).json({ message: 'Valid Event ID and Attendee ID are required' });
      }

      const result = await attendeesService.markAsNoShow(eventId, attendeeId);
      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Error marking as no-show:', error);
      return res.status(500).json({ message: 'Failed to mark as no-show' });
    }
  }

  // Get active scanner devices
  async getActiveDevices(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      if (!eventId) {
        return res.status(400).json({ message: 'Event ID is required' });
      }

      const devices = await attendeesService.getActiveDevices(eventId);
      return res.status(200).json(devices);
    } catch (error: any) {
      console.error('Error fetching devices:', error);
      return res.status(500).json({ message: 'Failed to fetch devices' });
    }
  }

  // Get location stats
  async getLocationStats(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      if (!eventId) {
        return res.status(400).json({ message: 'Event ID is required' });
      }

      const locations = await attendeesService.getLocationStats(eventId);
      return res.status(200).json(locations);
    } catch (error: any) {
      console.error('Error fetching location stats:', error);
      return res.status(500).json({ message: 'Failed to fetch location stats' });
    }
  }

  // Create new attendee
  async createAttendee(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      if (!eventId) {
        return res.status(400).json({ message: 'Event ID is required' });
      }

      const { attendee_name, attendee_email, ticket_id } = req.body;
      if (!attendee_name) {
        return res.status(400).json({ message: 'Attendee name is required' });
      }

      const attendee = await attendeesService.createAttendee(eventId, {
        attendee_name,
        attendee_email,
        ticket_id: ticket_id ? parseInt(ticket_id, 10) : undefined,
      });

      return res.status(201).json(attendee);
    } catch (error: any) {
      console.error('Error creating attendee:', error);
      return res.status(500).json({ message: error.message || 'Failed to create attendee' });
    }
  }

  // Sync attendees from registrations/tickets
  async syncAttendees(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      if (!eventId) {
        return res.status(400).json({ message: 'Event ID is required' });
      }

      const result = await attendeesService.syncAttendees(eventId);
      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Error syncing attendees:', error);
      return res.status(500).json({ message: 'Failed to sync attendees' });
    }
  }

  // QR Check-in for attendees table
  async qrCheckin(req: Request, res: Response) {
    try {
      const eventId = this.getEventId(req);
      if (!eventId) {
        return res.status(400).json({ message: 'Event ID is required' });
      }

      const { qr_code, location, device_name } = req.body;
      if (!qr_code) {
        return res.status(400).json({ message: 'QR code is required' });
      }

      const result = await attendeesService.qrCheckin(eventId, {
        qr_code,
        location,
        device_name,
      });

      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Error processing QR check-in:', error);
      return res.status(500).json({ message: 'Failed to process QR check-in' });
    }
  }

  // Update device status
  async updateDeviceStatus(req: Request, res: Response) {
    try {
      const deviceId = parseInt(req.params.deviceId, 10);
      if (isNaN(deviceId)) {
        return res.status(400).json({ message: 'Invalid device ID' });
      }

      const { status, battery_level } = req.body;
      if (!status) {
        return res.status(400).json({ message: 'Status is required' });
      }

      const device = await attendeesService.updateDeviceStatus(deviceId, status, battery_level);
      return res.status(200).json(device);
    } catch (error: any) {
      console.error('Error updating device status:', error);
      return res.status(500).json({ message: 'Failed to update device status' });
    }
  }
}
