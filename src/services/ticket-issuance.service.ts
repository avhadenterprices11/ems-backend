import db from '../database/db';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';
import { BadgeDesignService, BadgeDesign } from './badge-design.service';
import { BookingService, Booking } from './booking.service';
import { S3Service } from './s3.service';
import { AuthService } from './auth.service';
import { EmailSendingService } from './email-sending.service';
import { generateTicketEmailHtml } from '../templates/ticket-email.template';

export interface IssuedTicket {
  id: number;
  ticket_number: string;
  unique_code: string;
  user_id: number | null;
  event_id: number;
  booking_id: number | null;
  registration_id: number | null;
  ticket_type_id: number | null;
  holder_name: string;
  holder_email: string | null;
  holder_phone: string | null;
  holder_company: string | null;
  holder_job_title: string | null;
  qr_payload: string;
  qr_image_url: string | null;
  badge_design_id: number | null;
  status: string;
  is_checked_in: boolean;
  checked_in_at: string | null;
  checkin_method: string | null;
  checkin_location: string | null;
  checkin_device_id: string | null;
  unit_price: number | null;
  total_price: number | null;
  currency: string;
  quantity: number;
  payment_status: string;
  payment_method: string | null;
  payment_reference: string | null;
  notes: string | null;
  expires_at: string | null;
  is_transferable: boolean;
  transferred_from_id: number | null;
  transferred_at: string | null;
  is_group_ticket: boolean;
  entries_used: number;
  metadata: any;
  issued_at: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
  // Joined
  ticket_type_name?: string;
  badge_design?: BadgeDesign;
  booking_code?: string;
  event_name?: string;
}

export interface IssueTicketInput {
  event_id: number;
  user_id?: number | null;
  booking_id?: number | null;
  registration_id?: number | null;
  order_reference?: string | null;
  ticket_type_id?: number | null;
  holder_name: string;
  holder_email?: string | null;
  holder_phone?: string | null;
  holder_company?: string | null;
  holder_job_title?: string | null;
  unit_price?: number;
  total_price?: number;
  currency?: string;
  quantity?: number;
  payment_status?: string;
  payment_method?: string;
  payment_reference?: string;
  is_group_ticket?: boolean;
  metadata?: any;
}

export interface IssuedTicketListParams {
  event_id: number;
  booking_id?: number;
  status?: string;
  is_checked_in?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CheckinByCodeInput {
  event_id: number;
  code: string;
  device_id?: number;
  device_name?: string;
  location?: string;
}

export interface CheckinResult {
  success: boolean;
  message: string;
  ticket?: IssuedTicket;
}

export class TicketIssuanceService {
  private badgeDesignService: BadgeDesignService;
  private s3Service: S3Service;
  private authService: AuthService;
  private emailService: EmailSendingService;

  constructor() {
    this.badgeDesignService = new BadgeDesignService();
    this.s3Service = new S3Service();
    this.authService = new AuthService();
    this.emailService = new EmailSendingService();
  }

  generateUniqueCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  generateTicketNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `TK-${timestamp}-${random}`;
  }

  generateQRPayload(ticketId: number, eventId: number, uniqueCode: string): string {
    const data = `${eventId}-${ticketId}-${uniqueCode}`;
    const checksum = this.simpleChecksum(data);
    return `${data}-${checksum}`;
  }

  async generateAndUploadQRImage(qrPayload: string, ticketNumber: string): Promise<string> {
    try {
      const qrBuffer = await QRCode.toBuffer(qrPayload, {
        type: 'png',
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff'
        },
        errorCorrectionLevel: 'M'
      });

      const fileName = `qr-codes/${ticketNumber}.png`;
      const imageUrl = await this.s3Service.uploadBuffer(qrBuffer, fileName, 'image/png');
      
      return imageUrl;
    } catch (error) {
      console.error('Failed to generate/upload QR image:', error);
      throw error;
    }
  }

  private simpleChecksum(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36).toUpperCase().substring(0, 4);
  }

  validateQRPayload(payload: string): { valid: boolean; eventId?: number; ticketId?: number; uniqueCode?: string } {
    const parts = payload.split('-');
    if (parts.length !== 4) {
      return { valid: false };
    }

    const [eventIdStr, ticketIdStr, uniqueCode, checksum] = parts;
    const eventId = parseInt(eventIdStr, 10);
    const ticketId = parseInt(ticketIdStr, 10);

    if (isNaN(eventId) || isNaN(ticketId)) {
      return { valid: false };
    }

    const expectedChecksum = this.simpleChecksum(`${eventId}-${ticketIdStr}-${uniqueCode}`);
    if (checksum !== expectedChecksum) {
      return { valid: false };
    }

    return { valid: true, eventId, ticketId, uniqueCode };
  }

  async issueTicket(input: IssueTicketInput): Promise<IssuedTicket> {
    let uniqueCode = this.generateUniqueCode();
    let ticketNumber = this.generateTicketNumber();

    let attempts = 0;
    while (attempts < 10) {
      const existing = await db('issued_tickets')
        .where('unique_code', uniqueCode)
        .first();
      if (!existing) break;
      uniqueCode = this.generateUniqueCode();
      attempts++;
    }

    const badgeDesign = await this.badgeDesignService.getDesignForTicket(
      input.event_id,
      input.ticket_type_id || undefined
    );

    // Resolve user_id (optional now)
    let userId = input.user_id || null;
    if (!userId && input.holder_email) {
      try {
        const user = await this.authService.findOrCreateUserByEmail(input.holder_email, {
          first_name: input.holder_name.split(' ')[0],
          last_name: input.holder_name.split(' ').slice(1).join(' ')
        });
        userId = Number(user.id);
      } catch (err) {
        console.warn('Failed to find/create user for ticket issuance, continuing as guest:', err);
      }
    }

    const [ticket] = await db('issued_tickets')
      .insert({
        ticket_number: ticketNumber,
        unique_code: uniqueCode,
        user_id: userId,
        event_id: input.event_id,
        booking_id: input.booking_id || null,
        registration_id: input.registration_id || null,
        order_reference: input.order_reference || null,
        ticket_type_id: input.ticket_type_id || null,
        holder_name: input.holder_name,
        holder_email: input.holder_email || null,
        holder_phone: input.holder_phone || null,
        holder_company: input.holder_company || null,
        holder_job_title: input.holder_job_title || null,
        qr_payload: '', 
        qr_image_url: null,
        badge_design_id: badgeDesign?.id || null,
        status: 'valid',
        is_checked_in: false,
        unit_price: input.unit_price || 0,
        total_price: input.total_price || input.unit_price || 0,
        currency: input.currency || 'USD',
        payment_status: input.payment_status || 'pending',
        payment_method: input.payment_method || null,
        payment_reference: input.payment_reference || null,
        is_group_ticket: input.is_group_ticket || false,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null
      })
      .returning('*');

    const qrPayload = this.generateQRPayload(ticket.id, input.event_id, uniqueCode);

    let qrImageUrl: string | null = null;
    try {
      qrImageUrl = await this.generateAndUploadQRImage(qrPayload, ticketNumber);
    } catch (error) {
      console.error('Failed to generate QR image, continuing without:', error);
    }

    const [updated] = await db('issued_tickets')
      .where('id', ticket.id)
      .update({ 
        qr_payload: qrPayload,
        qr_image_url: qrImageUrl,
        updated_at: db.fn.now()
      })
      .returning('*');

    if (input.ticket_type_id) {
      await db('tickets')
        .where('id', input.ticket_type_id)
        .increment('sold_count', 1);
    }

    // Also insert into event_attendees for the "All Attendees" listing
    await db('event_attendees').insert({
      event_id: input.event_id,
      registration_id: input.registration_id || null,
      ticket_id: input.ticket_type_id || null,
      attendee_name: input.holder_name,
      attendee_email: input.holder_email || null,
      qr_code_value: uniqueCode, // Use the same unique code for mapping
      checkin_status: 'not_checked_in',
      created_at: db.fn.now(),
      updated_at: db.fn.now()
    }).catch(err => {
      console.warn('Failed to insert into event_attendees, listing might be out of sync:', err);
    });

    // Fire-and-forget: send ticket confirmation email with QR + badge
    this.sendTicketEmail(updated, input.event_id, badgeDesign, qrPayload).catch(err => {
      console.error('[TicketIssuance] Background email send failed:', err);
    });

    return {
      ...updated,
      id: updated.id
    };
  }

  /**
   * Send ticket confirmation email with QR code and badge image.
   * Fire-and-forget — errors are logged but don't affect ticket issuance.
   */
  private async sendTicketEmail(
    ticket: any,
    eventId: number,
    badgeDesign: BadgeDesign | null,
    qrPayload: string
  ): Promise<void> {
    try {
      const holderEmail = ticket.holder_email;
      if (!holderEmail) {
        console.log('[TicketIssuance] No holder email, skipping notification');
        return;
      }

      // Check if email is available for this event
      const emailAvail = await this.emailService.isEmailAvailable(eventId);
      if (!emailAvail.available) {
        console.log(`[TicketIssuance] Email not available: ${emailAvail.error}`);
        return;
      }

      // Fetch event details
      const event = await db('events').where('id', eventId).first();
      const eventName = event?.name || 'Event';
      const eventDate = event?.start_date
        ? new Date(event.start_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
        : 'TBD';
      const eventTime = event?.start_date
        ? new Date(event.start_date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : 'TBD';
      const venueName = event?.venue_name || event?.location || 'TBD';

      // Fetch ticket type name
      let ticketTypeName = 'General Admission';
      if (ticket.ticket_type_id) {
        const ticketType = await db('tickets').where('id', ticket.ticket_type_id).first();
        ticketTypeName = ticketType?.name || 'General Admission';
      }

      // Generate QR code buffer for attachment
      const qrBuffer = await QRCode.toBuffer(qrPayload, {
        type: 'png',
        width: 300,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
        errorCorrectionLevel: 'M'
      });

      // Generate badge image if design is available
      let badgeBuffer: Buffer | null = null;
      if (badgeDesign) {
        try {
          badgeBuffer = await this.badgeDesignService.generateBadgeImage(
            badgeDesign,
            {
              name: ticket.holder_name,
              company: ticket.holder_company || undefined,
              jobTitle: ticket.holder_job_title || undefined,
              ticketType: ticketTypeName
            },
            qrBuffer
          );
        } catch (err) {
          console.warn('[TicketIssuance] Badge image generation failed, sending email without badge:', err);
        }
      }

      // Build HTML email
      const qrCid = 'qr-code-image';
      const badgeCid = 'badge-image';

      const html = generateTicketEmailHtml({
        holderName: ticket.holder_name,
        eventName,
        eventDate,
        eventTime,
        venueName,
        ticketNumber: ticket.ticket_number,
        uniqueCode: ticket.unique_code,
        ticketType: ticketTypeName,
        qrImageCid: qrCid,
        badgeImageCid: badgeBuffer ? badgeCid : undefined
      });

      // Build attachments
      const attachments: Array<{ filename: string; content: string | Buffer; contentType?: string; cid?: string }> = [
        {
          filename: `qr-${ticket.ticket_number}.png`,
          content: qrBuffer,
          contentType: 'image/png',
          cid: qrCid
        }
      ];

      if (badgeBuffer) {
        attachments.push({
          filename: `badge-${ticket.ticket_number}.png`,
          content: badgeBuffer,
          contentType: 'image/png',
          cid: badgeCid
        });
      }

      // Send the email
      const result = await this.emailService.sendEmail(
        {
          to: holderEmail,
          subject: `🎫 Your Ticket for ${eventName} — ${ticket.ticket_number}`,
          html,
          attachments
        },
        eventId
      );

      if (result.success) {
        console.log(`[TicketIssuance] Confirmation email sent to ${holderEmail} (${result.provider})`);
      } else {
        console.warn(`[TicketIssuance] Email failed: ${result.error}`);
      }
    } catch (error) {
      console.error('[TicketIssuance] sendTicketEmail error (non-blocking):', error);
    }
  }

  async issueTicketsForBooking(booking: Booking): Promise<IssuedTicket[]> {
    if (!booking.items || booking.items.length === 0) {
      return [];
    }

    const issuedTickets: IssuedTicket[] = [];

    for (const item of booking.items) {
      if (item.item_type !== 'ticket') continue;

      for (let i = 0; i < item.quantity; i++) {
        const ticket = await this.issueTicket({
          event_id: booking.event_id,
          booking_id: booking.id,
          ticket_type_id: item.ticket_id,
          holder_name: booking.customer_name,
          holder_email: booking.customer_email,
          holder_phone: booking.customer_phone,
          unit_price: item.unit_price,
          total_price: item.total_price,
          currency: booking.currency,
          payment_status: booking.payment_status,
          payment_method: booking.payment_method || undefined,
          payment_reference: booking.payment_reference || undefined
        });
        issuedTickets.push(ticket);
      }
    }

    return issuedTickets;
  }

  async getIssuedTickets(params: IssuedTicketListParams): Promise<{ tickets: IssuedTicket[]; total: number; page: number; limit: number }> {
    const { event_id, booking_id, status, is_checked_in, search, page = 1, limit = 20 } = params;
    const offset = (page - 1) * limit;

    let query = db('issued_tickets as it')
      .leftJoin('tickets as t', 'it.ticket_type_id', 't.id')
      .leftJoin('bookings as b', 'it.booking_id', 'b.id')
      .leftJoin('events as e', 'it.event_id', 'e.id')
      .select(
        'it.*',
        't.name as ticket_type_name',
        'b.booking_code',
        'e.name as event_name'
      )
      .where('it.event_id', event_id)
      .andWhere('it.is_deleted', false);

    if (booking_id) {
      query = query.andWhere('it.booking_id', booking_id);
    }

    if (status) {
      query = query.andWhere('it.status', status);
    }

    if (is_checked_in !== undefined) {
      query = query.andWhere('it.is_checked_in', is_checked_in);
    }

    if (search) {
      query = query.andWhere(function() {
        this.where('it.ticket_number', 'like', `%${search}%`)
          .orWhere('it.unique_code', 'like', `%${search}%`)
          .orWhere('it.holder_name', 'like', `%${search}%`)
          .orWhere('it.holder_email', 'like', `%${search}%`);
      });
    }

    const countQuery = query.clone().clearSelect().count('it.id as count').first();
    const countResult = await countQuery;
    const total = parseInt((countResult as any)?.count || '0', 10);

    const tickets = await query
      .orderBy('it.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    const formattedTickets = tickets.map(t => ({
      ...t,
      id: t.id,
      user_id: t.user_id || null,
      booking_id: t.booking_id || null,
      ticket_type_id: t.ticket_type_id || null,
      badge_design_id: t.badge_design_id || null
    }));

    return { tickets: formattedTickets, total, page, limit };
  }

  async getIssuedTicketById(ticketId: string): Promise<IssuedTicket | null> {
    const ticket = await db('issued_tickets as it')
      .leftJoin('tickets as t', 'it.ticket_type_id', 't.id')
      .leftJoin('bookings as b', 'it.booking_id', 'b.id')
      .leftJoin('events as e', 'it.event_id', 'e.id')
      .select(
        'it.*',
        't.name as ticket_type_name',
        'b.booking_code',
        'e.name as event_name'
      )
      .where('it.id', ticketId)
      .andWhere('it.is_deleted', false)
      .first();

    if (!ticket) return null;

    return {
      ...ticket,
      id: ticket.id.toString(),
      user_id: ticket.user_id ? ticket.user_id.toString() : null,
      booking_id: ticket.booking_id ? ticket.booking_id.toString() : null,
      ticket_type_id: ticket.ticket_type_id ? ticket.ticket_type_id.toString() : null,
      badge_design_id: ticket.badge_design_id ? ticket.badge_design_id.toString() : null
    };
  }

  async getIssuedTicketByCode(uniqueCode: string): Promise<IssuedTicket | null> {
    const ticket = await db('issued_tickets as it')
      .leftJoin('tickets as t', 'it.ticket_type_id', 't.id')
      .leftJoin('bookings as b', 'it.booking_id', 'b.id')
      .leftJoin('events as e', 'it.event_id', 'e.id')
      .select(
        'it.*',
        't.name as ticket_type_name',
        'b.booking_code',
        'e.name as event_name'
      )
      .where('it.unique_code', uniqueCode.toUpperCase())
      .andWhere('it.is_deleted', false)
      .first();

    if (!ticket) return null;

    return {
      ...ticket,
      id: ticket.id.toString(),
      user_id: ticket.user_id ? ticket.user_id.toString() : null,
      booking_id: ticket.booking_id ? ticket.booking_id.toString() : null,
      ticket_type_id: ticket.ticket_type_id ? ticket.ticket_type_id.toString() : null,
      badge_design_id: ticket.badge_design_id ? ticket.badge_design_id.toString() : null
    };
  }

  async getIssuedTicketByQRPayload(qrPayload: string): Promise<IssuedTicket | null> {
    const ticket = await db('issued_tickets as it')
      .leftJoin('tickets as t', 'it.ticket_type_id', 't.id')
      .leftJoin('bookings as b', 'it.booking_id', 'b.id')
      .leftJoin('events as e', 'it.event_id', 'e.id')
      .select(
        'it.*',
        't.name as ticket_type_name',
        'b.booking_code',
        'e.name as event_name'
      )
      .where('it.qr_payload', qrPayload)
      .andWhere('it.is_deleted', false)
      .first();

    if (!ticket) return null;

    return {
      ...ticket,
      id: ticket.id.toString(),
      user_id: ticket.user_id ? ticket.user_id.toString() : null,
      booking_id: ticket.booking_id ? ticket.booking_id.toString() : null,
      ticket_type_id: ticket.ticket_type_id ? ticket.ticket_type_id.toString() : null,
      badge_design_id: ticket.badge_design_id ? ticket.badge_design_id.toString() : null
    };
  }

  async checkinByCode(input: CheckinByCodeInput): Promise<CheckinResult> {
    const { event_id, code, device_id, device_name, location } = input;

    let ticket: IssuedTicket | null = null;
    
    if (code.length === 6) {
      ticket = await this.getIssuedTicketByCode(code);
    }

    if (!ticket) {
      ticket = await this.getIssuedTicketByQRPayload(code);
    }

    if (!ticket) {
      const parsed = this.validateQRPayload(code);
      if (parsed.valid && parsed.uniqueCode) {
        ticket = await this.getIssuedTicketByCode(parsed.uniqueCode);
      }
    }

    if (!ticket) {
      return { success: false, message: 'Invalid ticket code or QR code' };
    }

    if (ticket.event_id !== event_id) {
      return { success: false, message: 'Ticket does not belong to this event' };
    }

    if (ticket.status === 'cancelled') {
      return { success: false, message: 'This ticket has been cancelled' };
    }

    if (ticket.is_checked_in) {
      return { 
        success: false, 
        message: `Already checked in at ${new Date(ticket.checked_in_at!).toLocaleString()}`,
        ticket 
      };
    }

    let deviceId = device_id;
    if (!deviceId && device_name) {
      deviceId = await this.getOrCreateDevice(event_id, device_name, location);
    }

    const checkinMethod = code.length === 6 ? 'code' : 'qr';

    const [updated] = await db('issued_tickets')
      .where('id', ticket.id)
      .update({
        is_checked_in: true,
        checked_in_at: db.fn.now(),
        checkin_method: checkinMethod,
        checkin_location: location || null,
        checkin_device_id: deviceId || null,
        status: 'used',
        updated_at: db.fn.now()
      })
      .returning('*');

    if (deviceId) {
      await db('event_checkin_devices')
        .where('id', deviceId)
        .update({
          total_scans: db.raw('total_scans + 1'),
          last_seen_at: db.fn.now(),
          status: 'online',
          updated_at: db.fn.now()
        });
    }

    await db('event_activity_logs').insert({
      event_id,
      actor_type: 'system',
      action_type: 'ticket_checkin',
      description: `${ticket.holder_name} checked in via ${checkinMethod}`,
      metadata: JSON.stringify({ 
        ticket_id: ticket.id, 
        ticket_number: ticket.ticket_number,
        location,
        method: checkinMethod
      })
    });

    return { 
      success: true, 
      message: 'Check-in successful',
      ticket: { ...ticket, ...updated, id: updated.id.toString() }
    };
  }

  async undoCheckin(ticketId: string): Promise<CheckinResult> {
    const ticket = await this.getIssuedTicketById(ticketId);

    if (!ticket) {
      return { success: false, message: 'Ticket not found' };
    }

    if (!ticket.is_checked_in) {
      return { success: false, message: 'Ticket is not checked in' };
    }

    const [updated] = await db('issued_tickets')
      .where('id', ticketId)
      .update({
        is_checked_in: false,
        checked_in_at: null,
        checkin_method: null,
        checkin_location: null,
        checkin_device_id: null,
        status: 'valid',
        updated_at: db.fn.now()
      })
      .returning('*');

    await db('event_activity_logs').insert({
      event_id: ticket.event_id,
      actor_type: 'admin',
      action_type: 'undo_checkin',
      description: `Check-in undone for ${ticket.holder_name}`,
      metadata: JSON.stringify({ ticket_id: ticketId, ticket_number: ticket.ticket_number })
    });

    return { 
      success: true, 
      message: 'Check-in undone successfully',
      ticket: { ...ticket, ...updated, id: updated.id.toString() }
    };
  }

  private async getOrCreateDevice(eventId: number, deviceName: string, location?: string): Promise<number> {
    let device = await db('event_checkin_devices')
      .where('event_id', eventId)
      .andWhere('device_name', deviceName)
      .first();

    if (!device) {
      [device] = await db('event_checkin_devices')
        .insert({
          event_id: eventId,
          device_name: deviceName,
          device_type: 'scanner',
          location: location || null,
          status: 'online'
        })
        .returning('*');
    }

    return device.id;
  }

  async cancelTicket(ticketId: string): Promise<IssuedTicket | null> {
    const existingTicket = await this.getIssuedTicketById(ticketId);

    const [updated] = await db('issued_tickets')
      .where('id', ticketId)
      .update({
        status: 'cancelled',
        updated_at: db.fn.now()
      })
      .returning('*');

    if (updated && existingTicket?.ticket_type_id && existingTicket.status !== 'cancelled') {
      await db('tickets')
        .where('id', existingTicket.ticket_type_id)
        .decrement('sold_count', 1);
    }

    return updated ? this.getIssuedTicketById(updated.id.toString()) : null;
  }

  async getCheckinStats(eventId: number): Promise<{
    total_issued: number;
    total_checked_in: number;
    total_not_checked_in: number;
    checkin_percentage: number;
    by_ticket_type: { ticket_type: string; checked_in: number; total: number }[];
  }> {
    const overallStats = await db('issued_tickets')
      .where('event_id', eventId)
      .andWhere('is_deleted', false)
      .andWhere('status', '!=', 'cancelled')
      .select(
        db.raw('COUNT(*) as total'),
        db.raw("COUNT(*) FILTER (WHERE is_checked_in = true) as checked_in")
      )
      .first();

    const total = parseInt(overallStats?.total || '0', 10);
    const checkedIn = parseInt(overallStats?.checked_in || '0', 10);

    const byTicketType = await db('issued_tickets as it')
      .leftJoin('tickets as t', 'it.ticket_type_id', 't.id')
      .where('it.event_id', eventId)
      .andWhere('it.is_deleted', false)
      .andWhere('it.status', '!=', 'cancelled')
      .select(
        db.raw("COALESCE(t.name, 'General') as ticket_type"),
        db.raw('COUNT(*) as total'),
        db.raw("COUNT(*) FILTER (WHERE it.is_checked_in = true) as checked_in")
      )
      .groupBy('t.name');

    return {
      total_issued: total,
      total_checked_in: checkedIn,
      total_not_checked_in: total - checkedIn,
      checkin_percentage: total > 0 ? (checkedIn / total) * 100 : 0,
      by_ticket_type: byTicketType.map((row: any) => ({
        ticket_type: row.ticket_type,
        checked_in: parseInt(row.checked_in, 10),
        total: parseInt(row.total, 10)
      }))
    };
  }
}
