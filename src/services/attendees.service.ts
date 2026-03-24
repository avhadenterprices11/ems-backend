import db from '../database/db';

// ── Interfaces ──────────────────────────────────────────────────────────────

export interface Attendee {
  id: number;
  event_id: number;
  registration_id?: number | null;
  booking_id: number;
  ticket_type_id?: number | null;
  holder_name: string;
  holder_email?: string | null;
  holder_phone?: string | null;
  holder_company?: string | null;
  holder_job_title?: string | null;
  ticket_number: string;
  unique_code: string;
  qr_payload: string;
  qr_image_url?: string | null;
  status: string;
  is_checked_in: boolean;
  checked_in_at?: string | null;
  checkin_method?: string | null;
  checkin_location?: string | null;
  checkin_device_id?: number | null;
  payment_status?: string | null;
  issued_at: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
  // Joined fields
  ticket_name?: string;
  device_name?: string;
  event_name?: string;
}

export interface CheckinLog {
  id: number;
  event_id: number;
  issued_ticket_id: number;
  device_id?: number | null;
  location?: string | null;
  action: string;
  timestamp: string;
  metadata?: any;
}

export interface CheckinDevice {
  id: number;
  event_id: number;
  device_name: string;
  device_type?: string;
  location?: string;
  total_scans: number;
  last_seen_at?: string;
  battery_level?: number;
  status: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
}

export interface CheckinMetrics {
  total_registrations: number; // For attendees card
  total_checked_in: number;
  total_not_checked_in: number;
  checkin_percentage: number;
  peak_checkin_time?: string;
  last_checkin_time?: string;
  last_checkin_ago?: string;
  no_show_count?: number;
  no_show_rate?: number;
}

export interface LocationStats {
  location: string;
  checkin_count: number;
  last_checkin?: string;
  last_checkin_ago?: string;
}

export interface AttendeeListParams {
  event_id?: number;
  is_checked_in?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  start_date?: string;
  end_date?: string;
}

export interface QRCheckinInput {
  qr_code: string;
  location?: string;
  device_name?: string;
}

export interface CheckinResult {
  success: boolean;
  message: string;
  attendee?: Attendee;
  already_checked_in?: boolean;
}

// ── Service ──────────────────────────────────────────────────────────────────

export class AttendeesService {
  // Get attendees list (issued tickets) with filters
  async getAttendees(params: AttendeeListParams): Promise<{ attendees: Attendee[]; total: number; page: number; limit: number }> {
    const { 
      event_id, 
      is_checked_in, 
      search, 
      page = 1, 
      limit = 20,
      sort_by = 'created_at',
      sort_order = 'desc',
      start_date,
      end_date
    } = params;
    const offset = (page - 1) * limit;

    let query = db('event_attendees as ea')
      .leftJoin('tickets as t', 'ea.ticket_id', 't.id')
      .leftJoin('event_checkin_devices as d', 'ea.checkin_device_id', 'd.id')
      .leftJoin('events as e', 'ea.event_id', 'e.id')
      .select(
        'ea.id',
        'ea.event_id',
        'ea.registration_id',
        db.raw('NULL as booking_id'),
        'ea.ticket_id',
        'ea.attendee_name',
        'ea.attendee_email',
        'ea.qr_code_value',
        'ea.checkin_status',
        'ea.checkin_time',
        'ea.checkin_source',
        'ea.checkin_location',
        'ea.checkin_device_id',
        'ea.created_at',
        'ea.updated_at',
        'ea.is_deleted',
        't.name as ticket_name',
        'd.device_name',
        'e.name as event_name'
      )
      .where('ea.is_deleted', false);

    if (event_id) {
      query = query.andWhere('ea.event_id', event_id);
    }

    if (is_checked_in !== undefined) {
      if (is_checked_in) {
        query = query.andWhere('ea.checkin_status', 'checked_in');
      } else {
        query = query.andWhere('ea.checkin_status', '!=', 'checked_in');
      }
    }

    if (search) {
      query = query.andWhere(function () {
        this.where('ea.attendee_name', 'ilike', `%${search}%`)
          .orWhere('ea.attendee_email', 'ilike', `%${search}%`)
          .orWhere('ea.qr_code_value', 'ilike', `%${search}%`);
      });
    }
    
    if (start_date) {
      query = query.where('ea.created_at', '>=', start_date);
    }
    
    if (end_date) {
      query = query.where('ea.created_at', '<=', end_date);
    }

    const countQuery = query.clone().clearSelect().count('ea.id as count').first();
    const countResult = await countQuery;
    const total = parseInt((countResult as any)?.count || '0', 10);

    // Dynamic sorting
    const sortFieldMap: Record<string, string> = {
      'name': 'ea.attendee_name',
      'email': 'ea.attendee_email',
      'status': 'ea.checkin_status',
      'created_at': 'ea.created_at',
      'event': 'e.name',
      'ticket': 't.name'
    };
    
    const dbSortField = sortFieldMap[sort_by] || 'ea.created_at';

    const attendees = await query
      .orderBy(dbSortField, sort_order)
      .limit(limit)
      .offset(offset);

    return { attendees, total, page, limit };
  }

  // Get single attendee (issued ticket) by ID
  async getAttendeeById(eventId: number, attendeeId: number): Promise<Attendee | null> {
    const attendee = await db('event_attendees as ea')
      .leftJoin('tickets as t', 'ea.ticket_id', 't.id')
      .leftJoin('event_checkin_devices as d', 'ea.checkin_device_id', 'd.id')
      .select(
        'ea.*',
        'ea.attendee_name as holder_name',
        'ea.attendee_email as holder_email',
        'ea.qr_code_value as unique_code',
        'ea.checkin_status as status',
        'ea.checkin_time as checked_in_at',
        'ea.checkin_source as checkin_method',
        't.name as ticket_name',
        'd.device_name'
      )
      .where('ea.id', attendeeId)
      .andWhere('ea.event_id', eventId)
      .andWhere('ea.is_deleted', false)
      .first();

    return attendee || null;
  }

  // Manual check-in by issued ticket ID
  async manualCheckin(
    eventId: number,
    ticketId: number,
    location?: string
  ): Promise<{ success: boolean; message: string; attendee?: Attendee }> {
    const ticket = await this.getAttendeeById(eventId, ticketId);

    if (!ticket) {
      return { success: false, message: 'Ticket not found' };
    }

    if (ticket.is_checked_in) {
      return { success: false, message: 'Already checked in' };
    }

    if (ticket.status === 'cancelled') {
      return { success: false, message: 'Ticket is cancelled' };
    }

    const [updated] = await db('event_attendees')
      .where('id', ticketId)
      .andWhere('event_id', eventId)
      .update({
        checkin_status: 'checked_in',
        checkin_time: db.fn.now(),
        checkin_source: 'manual',
        checkin_location: location || null,
        updated_at: db.fn.now(),
      })
      .returning('*');

    await db('event_checkin_logs').insert({
      event_id: eventId,
      issued_ticket_id: ticketId, // Keeping this field name for logs compatibility
      location: location || null,
      action: 'checkin',
      metadata: JSON.stringify({ source: 'admin', table: 'event_attendees' }),
    });

    await db('event_activity_logs').insert({
      event_id: eventId,
      actor_type: 'admin',
      action_type: 'manual_checkin',
      description: `${ticket.holder_name} manually checked in by admin`,
      metadata: JSON.stringify({ issued_ticket_id: ticketId }),
    });

    return { success: true, message: 'Manual check-in successful', attendee: updated };
  }

  // Undo check-in
  async undoCheckin(
    eventId: number,
    ticketId: number
  ): Promise<{ success: boolean; message: string; attendee?: Attendee }> {
    const ticket = await this.getAttendeeById(eventId, ticketId);

    if (!ticket) {
      return { success: false, message: 'Ticket not found' };
    }

    if (!ticket.is_checked_in) {
      return { success: false, message: 'Ticket is not checked in' };
    }

    const [updated] = await db('event_attendees')
      .where('id', ticketId)
      .andWhere('event_id', eventId)
      .update({
        checkin_status: 'not_checked_in',
        checkin_time: null,
        checkin_source: null,
        checkin_location: null,
        checkin_device_id: null,
        updated_at: db.fn.now(),
      })
      .returning('*');

    await db('event_checkin_logs').insert({
      event_id: eventId,
      issued_ticket_id: ticketId,
      action: 'undo',
      metadata: JSON.stringify({ previous_status: 'checked_in' }),
    });

    await db('event_activity_logs').insert({
      event_id: eventId,
      actor_type: 'admin',
      action_type: 'undo_checkin',
      description: `Check-in undone for ${ticket.holder_name}`,
      metadata: JSON.stringify({ issued_ticket_id: ticketId }),
    });

    return { success: true, message: 'Check-in undone successfully', attendee: updated };
  }

  // Mark as No Show
  async markAsNoShow(eventId: number, ticketId: number): Promise<{ success: boolean; message: string; attendee?: Attendee }> {
    const ticket = await this.getAttendeeById(eventId, ticketId);
    if (!ticket) return { success: false, message: 'Attendee not found' };

    const [updated] = await db('event_attendees')
      .where('id', ticketId)
      .andWhere('event_id', eventId)
      .update({
        checkin_status: 'no_show',
        updated_at: db.fn.now(),
      })
      .returning('*');

    return { success: true, message: 'Marked as No Show', attendee: updated };
  }

  // Live check-in metrics
  async getCheckinMetrics(eventId?: number): Promise<CheckinMetrics> {
    let query = db('event_attendees').where('is_deleted', false);
    if (eventId) query = query.where('event_id', eventId);

    const counts = await query
      .select(
        db.raw('COUNT(*) as total'),
        db.raw("COUNT(*) FILTER (WHERE checkin_status = 'checked_in') as checked_in"),
        db.raw("COUNT(*) FILTER (WHERE checkin_status != 'checked_in') as not_checked_in")
      )
      .first();

    const total = parseInt(counts?.total || '0', 10);
    const checkedIn = parseInt(counts?.checked_in || '0', 10);
    const notCheckedIn = parseInt(counts?.not_checked_in || '0', 10);

    // No-show count
    const noShowResult = await db('event_attendees')
      .where('event_id', eventId)
      .where('checkin_status', 'no_show')
      .where('is_deleted', false)
      .count('id as count')
      .first();
    const noShowCount = parseInt((noShowResult as any)?.count || '0', 10);

    // Last check-in
    let lastQuery = db('event_attendees').where('checkin_status', 'checked_in');
    if (eventId) lastQuery = lastQuery.where('event_id', eventId);
    const lastCheckin = await lastQuery.orderBy('checkin_time', 'desc').first();

    // Peak check-in hour
    let peakQuery = db('event_attendees')
      .where('checkin_status', 'checked_in')
      .whereNotNull('checkin_time');
    if (eventId) peakQuery = peakQuery.where('event_id', eventId);

    const peakTime = await peakQuery
      .select(db.raw("date_trunc('hour', checkin_time) as hour"))
      .groupBy(db.raw("date_trunc('hour', checkin_time)"))
      .orderByRaw('COUNT(*) desc')
      .first();

    let peakCheckinTime: string | undefined;
    if (peakTime?.hour) {
      const date = new Date(peakTime.hour);
      const nextHour = new Date(date.getTime() + 60 * 60 * 1000);
      peakCheckinTime = `${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} - ${nextHour.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
    }

    let lastCheckinAgo: string | undefined;
    if (lastCheckin?.checkin_time) {
      const diff = Date.now() - new Date(lastCheckin.checkin_time).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) lastCheckinAgo = 'Just now';
      else if (mins < 60) lastCheckinAgo = `${mins} mins ago`;
      else lastCheckinAgo = `${Math.floor(mins / 60)} hours ago`;
    }

    return {
      total_registrations: total,
      total_checked_in: checkedIn,
      total_not_checked_in: notCheckedIn,
      checkin_percentage: total > 0 ? (checkedIn / total) * 100 : 0,
      peak_checkin_time: peakCheckinTime,
      last_checkin_time: lastCheckin?.checkin_time,
      last_checkin_ago: lastCheckinAgo,
      no_show_count: noShowCount,
      no_show_rate: total > 0 ? (noShowCount / total) * 100 : 0,
    };
  }

  // Location stats (still from event_checkin_logs — table is kept)
  async getLocationStats(eventId: number): Promise<LocationStats[]> {
    const locations = await db('event_checkin_logs')
      .where('event_id', eventId)
      .whereNotNull('location')
      .andWhere('action', 'checkin')
      .select(
        'location',
        db.raw('COUNT(*) as checkin_count'),
        db.raw('MAX(timestamp) as last_checkin')
      )
      .groupBy('location')
      .orderBy('checkin_count', 'desc');

    return locations.map((loc: any) => {
      let lastCheckinAgo: string | undefined;
      if (loc.last_checkin) {
        const diff = Date.now() - new Date(loc.last_checkin).getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 1) lastCheckinAgo = 'Just now';
        else if (mins < 60) lastCheckinAgo = `${mins}m ago`;
        else lastCheckinAgo = `${Math.floor(mins / 60)}h ago`;
      }
      return {
        location: loc.location,
        checkin_count: parseInt(loc.checkin_count, 10),
        last_checkin: loc.last_checkin,
        last_checkin_ago: lastCheckinAgo,
      };
    });
  }

  // ── Device helpers (event_checkin_devices table is unchanged) ──────────────

  async getActiveDevices(eventId: number): Promise<CheckinDevice[]> {
    return db('event_checkin_devices')
      .where('event_id', eventId)
      .andWhere('is_deleted', false)
      .orderBy('last_seen_at', 'desc');
  }

  async getOrCreateDevice(eventId: number, deviceName: string, location?: string): Promise<number> {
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
          status: 'online',
        })
        .returning('*');
    }

    return device.id;
  }

  async updateDeviceStatus(deviceId: number, status: string, batteryLevel?: number): Promise<CheckinDevice> {
    const [updated] = await db('event_checkin_devices')
      .where('id', deviceId)
      .update({
        status,
        battery_level: batteryLevel,
        last_seen_at: db.fn.now(),
        updated_at: db.fn.now(),
      })
      .returning('*');

    return updated;
  }

  // Sync attendees from issued_tickets
  async syncAttendees(eventId: number): Promise<{ message: string; count: number }> {
    // Get all valid issued tickets for this event
    const tickets = await db('issued_tickets')
      .where('event_id', eventId)
      .where('is_deleted', false)
      .whereIn('status', ['valid', 'used']);

    let count = 0;
    for (const ticket of tickets) {
      // Check if already in event_attendees
      const existing = await db('event_attendees')
        .where('event_id', eventId)
        .where('qr_code_value', ticket.unique_code)
        .first();

      if (!existing) {
        await db('event_attendees').insert({
          event_id: eventId,
          registration_id: ticket.registration_id,
          ticket_id: ticket.ticket_type_id,
          attendee_name: ticket.holder_name,
          attendee_email: ticket.holder_email,
          qr_code_value: ticket.unique_code,
          checkin_status: ticket.is_checked_in ? 'checked_in' : 'not_checked_in',
          checkin_time: ticket.checked_in_at,
          checkin_source: ticket.checkin_method,
          checkin_location: ticket.checkin_location,
          checkin_device_id: ticket.checkin_device_id,
          created_at: ticket.created_at,
          updated_at: ticket.updated_at,
        });
        count++;
      }
    }

    return { message: `Successfully synced ${count} new attendees`, count };
  }

  // Create attendee (Dual creation in event_attendees and issued_tickets)
  async createAttendee(eventId: number, data: { attendee_name: string; attendee_email?: string; ticket_id?: number }): Promise<Attendee> {
    const { attendee_name, attendee_email, ticket_id } = data;

    // 1. Create in issued_tickets first (Unified Flow)
    // We'll use the DB directly here to avoid circular dependency with UnifiedTicketService if it arises,
    // but better to use the service if possible. Let's try direct DB first for simplicity 
    // as we need to match the exact schema we just saw.
    
    const uniqueCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const ticketNumber = `TKT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    
    const [ticket] = await db('issued_tickets').insert({
      event_id: eventId,
      ticket_number: ticketNumber,
      unique_code: uniqueCode,
      holder_name: attendee_name,
      holder_email: attendee_email || null,
      ticket_type_id: ticket_id || null,
      qr_payload: uniqueCode, // Simple payload for now
      status: 'valid',
      payment_status: 'completed', // Manually added are usually considered paid/free
      issued_at: db.fn.now(),
    }).returning('*');

    // 2. Create in event_attendees
    const [attendee] = await db('event_attendees').insert({
      event_id: eventId,
      ticket_id: ticket_id || null,
      attendee_name: attendee_name,
      attendee_email: attendee_email || null,
      qr_code_value: uniqueCode,
      checkin_status: 'not_checked_in',
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    }).returning('*');

    return attendee;
  }

  // QR Check-in for attendees table (Syncs with issued_tickets)
  async qrCheckin(eventId: number, input: QRCheckinInput): Promise<CheckinResult> {
    const { qr_code, location, device_name } = input;
    const sanitizedCode = qr_code.trim().toUpperCase();

    // 1. Find the attendee record
    let attendee = await db('event_attendees')
      .where('event_id', eventId)
      .where('qr_code_value', sanitizedCode)
      .where('is_deleted', false)
      .first();

    // 1.1 Fallback to issued_tickets if not in event_attendees
    if (!attendee) {
      const ticket = await db('issued_tickets')
        .where('event_id', eventId)
        .where('is_deleted', false)
        .where(function() {
          this.where('unique_code', sanitizedCode)
            .orWhere('ticket_number', sanitizedCode)
            .orWhere('qr_payload', qr_code); // Try exact scan payload too
        })
        .first();

      if (!ticket) {
        return { success: false, message: 'Attendee not found with this code' };
      }

      // Auto-sync this ticket to event_attendees
      [attendee] = await db('event_attendees').insert({
        event_id: eventId,
        registration_id: ticket.registration_id,
        ticket_id: ticket.ticket_type_id,
        attendee_name: ticket.holder_name,
        attendee_email: ticket.holder_email,
        qr_code_value: ticket.unique_code,
        checkin_status: ticket.is_checked_in ? 'checked_in' : 'not_checked_in',
        checkin_time: ticket.checked_in_at,
        checkin_source: ticket.checkin_method || device_name || 'scanner',
        checkin_location: ticket.checkin_location || location || null,
        created_at: ticket.created_at,
        updated_at: db.fn.now(),
      }).returning('*');
    }

    if (attendee.checkin_status === 'checked_in') {
      return { success: false, message: 'Already checked in', already_checked_in: true };
    }

    // 2. Update event_attendees
    const [updatedAttendee] = await db('event_attendees')
      .where('id', attendee.id)
      .update({
        checkin_status: 'checked_in',
        checkin_time: db.fn.now(),
        checkin_source: device_name || 'scanner',
        checkin_location: location || null,
        updated_at: db.fn.now(),
      })
      .returning('*');

    // 3. Update issued_tickets (Sync)
    // We update by both unique_code and ticket_number to be sure
    await db('issued_tickets')
      .where('event_id', eventId)
      .where(function() {
        this.where('unique_code', attendee.qr_code_value)
          .orWhere('ticket_number', sanitizedCode);
      })
      .update({
        is_checked_in: true,
        checked_in_at: db.fn.now(),
        checkin_method: device_name || 'scanner',
        checkin_location: location || null,
        updated_at: db.fn.now(),
      });

    // 4. Log the check-in
    await db('event_checkin_logs').insert({
      event_id: eventId,
      issued_ticket_id: attendee.id, // Using attendee ID for legacy log field
      location: location || null,
      action: 'checkin',
      metadata: JSON.stringify({ source: device_name || 'scanner', manual: true }),
    });

    return { 
      success: true, 
      message: 'Check-in successful', 
      attendee: updatedAttendee 
    };
  }
}
