import db from '../database/db';
import { CreateEventDTO } from '../dtos/create-event.dto';
import { MeetingService } from './meeting.service';
import { Knex } from 'knex';

interface Event {
  id: number;
  event_code: string;
  name: string;
  description?: string;
  category?: string;
  type: string;
  event_type?: string;
  start_date: string;
  end_date: string;
  all_day?: boolean;
  timezone?: string;
  url_slug?: string;
  reg_start_at?: string;
  reg_end_at?: string;
  capacity?: number;
  waitlist_enabled?: boolean;
  mode?: string;
  venue_id?: string;
  venue_name?: string;
  location?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  meeting_url?: string;
  meeting_platform?: string;
  meeting_id?: string;
  meeting_password?: string;
  meeting_provider_payload?: any;
  accessibility_notes?: string;
  emergency_contact?: string;
  owner: string;
  banner_image_url?: string;
  promo_video_url?: string;
  gallery_images?: string[];
  meta_title?: string;
  meta_description?: string;
  status: string;
  visibility?: string;
  is_registration_open?: boolean;
  is_checkin_active?: boolean;
  check_in_mode?: string;
  data_collection_form_id?: number;
  co_hosts?: string[];
  tags?: string[];
  partners?: any[];
  sponsors?: any[];
  agenda?: any[];
  email_config?: any;
  internal_notes?: string;
  lifecycle_status?: string;
  total_registrations?: number;
  checked_in_count?: number;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

interface EventListQuery {
  page?: number | string;
  pageSize?: number | string;
  search?: string;
  tab?: string;
  type?: string;
  location?: string;
  owner?: string;
  status?: string;
  registrationStatus?: string;
  attendanceMin?: number;
  attendanceMax?: number;
  startDateFrom?: string;
  startDateTo?: string;
  sortBy?: string;
  sortOrder?: string;
}

interface EventMetrics {
  totalEvents: number;
  activeEvents: number;
  draftEvents: number;
  totalRegistrations: number;
  growthRate: number;
}

// ─── Helper: safely serialize a value for a jsonb column ─────────────────────
// Postgres/Knex expects either a plain JS object/array (Knex will serialize it)
// OR null/undefined. If the value has somehow already been stringified, parse
// it back first so we never double-serialize.
function toJsonbValue(val: any): any {
  if (val === null || val === undefined) return undefined;

  // If it arrived as a string, check if it's already valid JSON
  if (typeof val === 'string') {
    try {
      JSON.parse(val);
      return val; // It's already a stringified JSON
    } catch {
      console.warn('toJsonbValue: could not parse JSON string, skipping field:', val.slice(0, 80));
      return undefined;
    }
  }

  // To prevent the `pg` driver from serializing JS arrays as Postgres Array Literals (which break on jsonb columns),
  // we must stringify objects and arrays explicitly.
  if (Array.isArray(val)) {
    return JSON.stringify(val);
  }

  if (typeof val === 'object') {
    if (Object.keys(val).length === 0) return undefined;
    return JSON.stringify(val);
  }

  return val;
}

export class EventsService {
  private meetingService: MeetingService;

  constructor() {
    this.meetingService = new MeetingService();
  }

  async createEvent(eventData: CreateEventDTO): Promise<Event> {
    const now = new Date();

    // Initialize meeting fields
    let meeting_url = eventData.meeting_url || null;
    let meeting_platform: string | null = null;
    let meeting_id: string | null = null;
    let meeting_password: string | null = null;
    let meeting_provider_payload: any = null;

    // Handle virtual/hybrid event platform integration
    const virtual_platform = (eventData as any).virtual_platform;
    const shouldGenerateMeeting =
      (eventData.mode === 'virtual' || eventData.mode === 'online' || eventData.mode === 'hybrid') &&
      virtual_platform &&
      ['zoom', 'google-meet'].includes(virtual_platform);

    if (shouldGenerateMeeting) {
      try {
        const result = await this.meetingService.createMeeting({
          platform: virtual_platform,
          topic: eventData.name,
          description: eventData.description,
          start_time: eventData.start_date,
          end_time: eventData.end_date,
          timezone: eventData.timezone || 'UTC',
        });

        meeting_url = result.meeting_url;
        meeting_platform = result.platform;
        meeting_id = result.meeting_id;
        meeting_password = result.meeting_password;
        meeting_provider_payload = result.provider_payload;
      } catch (error: any) {
        console.error('Virtual platform integration error:', error.message);
        // Don't throw — allow event creation to continue without meeting link
      }
    } else if (virtual_platform) {
      meeting_platform = virtual_platform;
    }

    const eventRecord = {
      event_code: eventData.event_code,
      name: eventData.name,

      description: eventData.description ?? undefined,
      category: eventData.category ?? undefined,
      category_id: (eventData as any).category_id ?? undefined,

      type: eventData.type,
      event_type: eventData.event_type ?? undefined,

      start_date: eventData.start_date,
      end_date: eventData.end_date,

      all_day: eventData.all_day ?? false,
      timezone: eventData.timezone ?? undefined,

      url_slug: eventData.url_slug ?? undefined,
      reg_start_at: eventData.reg_start_at ?? undefined,
      reg_end_at: eventData.reg_end_at ?? undefined,

      // ✅ Capacity must be integer or omitted — never a string
      capacity: eventData.capacity != null
        ? (typeof eventData.capacity === 'string' ? parseInt(eventData.capacity as any, 10) || undefined : eventData.capacity)
        : undefined,

      waitlist_enabled: eventData.waitlist_enabled ?? false,

      mode: eventData.mode ?? undefined,
      venue_id: eventData.venue_id ?? undefined,
      venue_name: eventData.venue_name ?? undefined,

      location: eventData.location ?? undefined,
      address_line1: eventData.address_line1 ?? undefined,
      address_line2: eventData.address_line2 ?? undefined,
      city: eventData.city ?? undefined,
      state: eventData.state ?? undefined,
      zip_code: eventData.zip_code ?? undefined,
      country: eventData.country ?? undefined,

      meeting_url: meeting_url ?? undefined,
      meeting_platform: meeting_platform ?? undefined,
      meeting_id: meeting_id ?? undefined,
      meeting_password: meeting_password ?? undefined,

      // ✅ jsonb column — serialize safely
      meeting_provider_payload: toJsonbValue(meeting_provider_payload),

      accessibility_notes: eventData.accessibility_notes ?? undefined,
      emergency_contact: eventData.emergency_contact ?? undefined,

      owner: eventData.owner,

      banner_image_url: eventData.banner_image_url ?? undefined,
      promo_video_url: (eventData as any).promo_video_url ?? undefined,

      // ✅ jsonb columns — all go through toJsonbValue to prevent double-serialization
      gallery_images: toJsonbValue(eventData.gallery_images),
      co_hosts: toJsonbValue(eventData.co_hosts),
      tags: toJsonbValue(eventData.tags),
      partners: toJsonbValue(eventData.partners),
      sponsors: toJsonbValue(eventData.sponsors),
      agenda: toJsonbValue(eventData.agenda),
      email_config: toJsonbValue(eventData.email_config),

      meta_title: eventData.meta_title ?? undefined,
      meta_description: eventData.meta_description ?? undefined,

      status: eventData.status,
      visibility: eventData.visibility ?? 'public',

      is_registration_open: eventData.is_registration_open ?? false,
      is_checkin_active: eventData.is_checkin_active ?? false,
      check_in_mode: eventData.check_in_mode ?? undefined,

      // ✅ Must be integer or omitted — never a string
      data_collection_form_id: eventData.data_collection_form_id != null
        ? (typeof eventData.data_collection_form_id === 'string' ? parseInt(eventData.data_collection_form_id as any, 10) || undefined : eventData.data_collection_form_id)
        : undefined,

      internal_notes: eventData.internal_notes ?? undefined,
      lifecycle_status: eventData.lifecycle_status ?? 'draft',

      total_registrations: 0,
      checked_in_count: 0,

      created_at: now,
      updated_at: now,

      deleted_at: null,
    };

    const [createdEvent] = await db<Event>('events')
      .insert(eventRecord)
      .returning('*');

    // Handle tag_ids — insert into event_tags junction table
    const tagIds = (eventData as any).tag_ids;
    if (tagIds && Array.isArray(tagIds) && tagIds.length > 0) {
      const eventTagRecords = tagIds.map((tagId: number) => ({
        event_id: createdEvent.id,
        tag_id: tagId,
        created_at: now,
      }));
      await db('event_tags').insert(eventTagRecords).onConflict(['event_id', 'tag_id']).ignore();
    }

    return this.parseEventJson(createdEvent);
  }

  async getEventsList(query: EventListQuery) {
    const {
      page: pageStr = '1',
      pageSize: pageSizeStr = '10',
      search,
      tab,
      type,
      location,
      owner,
      status,
      registrationStatus,
      attendanceMin,
      attendanceMax,
      startDateFrom,
      startDateTo,
      sortBy = 'start_date',
      sortOrder = 'desc',
    } = query;

    const page = typeof pageStr === 'string' ? parseInt(pageStr, 10) : pageStr;
    const pageSize = typeof pageSizeStr === 'string' ? parseInt(pageSizeStr, 10) : pageSizeStr;

    let queryBuilder = db<Event>('events').where('deleted_at', null);

    if (search) {
      queryBuilder = queryBuilder.where((builder) => {
        builder
          .where('name', 'ilike', `%${search}%`)
          .orWhere('event_code', 'ilike', `%${search}%`);
      });
    }

    if (tab) queryBuilder = this.applyTabFilter(queryBuilder, tab);
    if (type) queryBuilder = queryBuilder.where('type', type);
    if (location) queryBuilder = queryBuilder.where('location', 'ilike', `%${location}%`);
    if (owner) queryBuilder = queryBuilder.where('owner', 'ilike', `%${owner}%`);
    if (status) queryBuilder = queryBuilder.where('status', status);

    if (registrationStatus) {
      if (registrationStatus === 'open') {
        queryBuilder = queryBuilder.where('is_registration_open', true);
      } else if (registrationStatus === 'closed') {
        queryBuilder = queryBuilder.where('is_registration_open', false);
      }
    }

    if (attendanceMin !== undefined) queryBuilder = queryBuilder.where('total_registrations', '>=', attendanceMin);
    if (attendanceMax !== undefined) queryBuilder = queryBuilder.where('total_registrations', '<=', attendanceMax);
    if (startDateFrom) queryBuilder = queryBuilder.where('start_date', '>=', startDateFrom);
    if (startDateTo) queryBuilder = queryBuilder.where('start_date', '<=', startDateTo);

    const [{ total }] = await db('events').count<{ total: string }[]>('* as total');
    const totalNum = parseInt(total ?? '0', 10);

    queryBuilder = queryBuilder.orderBy(sortBy, sortOrder as 'asc' | 'desc');

    const offset = (page - 1) * pageSize;
    const events = await queryBuilder.limit(pageSize).offset(offset);

    return {
      data: events.map(e => this.parseEventJson(e)),
      pagination: {
        page,
        pageSize,
        totalRecords: total,
        totalPages: Math.ceil(totalNum / pageSize),
      },
    };
  }

  async calculateMetrics(query: { startDateFrom?: string; startDateTo?: string; tab?: string }): Promise<EventMetrics> {
    const { startDateFrom, startDateTo, tab } = query;

    let queryBuilder = db<Event>('events').whereNull('deleted_at');

    if (startDateFrom) queryBuilder = queryBuilder.where('start_date', '>=', startDateFrom);
    if (startDateTo) queryBuilder = queryBuilder.where('start_date', '<=', startDateTo);
    if (tab) queryBuilder = this.applyTabFilter(queryBuilder, tab);

    const totalEventsRow = await queryBuilder.clone().count<{ total: string }[]>('* as total').first();
    const activeEventsRow = await queryBuilder.clone().where('status', 'Published').count<{ total: string }[]>('* as total').first();
    const draftEventsRow = await queryBuilder.clone().where('status', 'Draft').count<{ total: string }[]>('* as total').first();
    const totalRegsRow = await queryBuilder.clone().sum<{ total: string | null }[]>('total_registrations as total').first();

    const growthRate = await this.calculateGrowthRate(startDateFrom, startDateTo);

    return {
      totalEvents: parseInt(totalEventsRow?.total ?? '0', 10),
      activeEvents: parseInt(activeEventsRow?.total ?? '0', 10),
      draftEvents: parseInt(draftEventsRow?.total ?? '0', 10),
      totalRegistrations: parseInt(totalRegsRow?.total ?? '0', 10),
      growthRate,
    };
  }

  async bulkArchiveEvents(eventIds: string[]): Promise<number> {
    return db<Event>('events')
      .whereIn('event_code', eventIds)
      .where('deleted_at', null)
      .update({ status: 'Archived', updated_at: db.fn.now() });
  }

  async bulkDeleteEvents(eventIds: string[]): Promise<number> {
    return db<Event>('events')
      .whereIn('event_code', eventIds)
      .where('deleted_at', null)
      .update({ deleted_at: db.fn.now() });
  }

  private applyTabFilter(queryBuilder: Knex.QueryBuilder, tab: string): Knex.QueryBuilder {
    const today = new Date().toISOString().split('T')[0];

    switch (tab) {
      case 'active':
        return queryBuilder.where('status', 'Published').where('start_date', '>=', today);
      case 'draft':
        return queryBuilder.where('status', 'Draft');
      case 'archived':
        return queryBuilder.where('status', 'Archived');
      case 'live':
        return queryBuilder
          .where('status', 'Published')
          .where('start_date', '<=', today)
          .where('end_date', '>=', today);
      default:
        return queryBuilder;
    }
  }

  private async calculateGrowthRate(startDateFrom?: string, startDateTo?: string): Promise<number> {
    if (!startDateFrom || !startDateTo) return 0;

    const start = new Date(startDateFrom);
    const end = new Date(startDateTo);
    const periodDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    if (periodDays <= 0) return 0;

    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - periodDays);

    const currentRegsRow = await db<Event>('events')
      .whereNull('deleted_at')
      .where('start_date', '>=', startDateFrom)
      .where('start_date', '<=', startDateTo)
      .sum<{ total: string | null }[]>('total_registrations as total')
      .first();

    const prevRegsRow = await db<Event>('events')
      .whereNull('deleted_at')
      .where('start_date', '>=', prevStart.toISOString())
      .where('start_date', '<=', prevEnd.toISOString())
      .sum<{ total: string | null }[]>('total_registrations as total')
      .first();

    const current = parseInt(currentRegsRow?.total ?? '0', 10);
    const previous = parseInt(prevRegsRow?.total ?? '0', 10);

    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  }

  private parseEventJson(event: any): Event {
    return {
      ...event,
      gallery_images: typeof event.gallery_images === 'string' ? JSON.parse(event.gallery_images) : (event.gallery_images ?? []),
      co_hosts: typeof event.co_hosts === 'string' ? JSON.parse(event.co_hosts) : (event.co_hosts ?? []),
      tags: typeof event.tags === 'string' ? JSON.parse(event.tags) : (event.tags ?? []),
      partners: typeof event.partners === 'string' ? JSON.parse(event.partners) : (event.partners ?? []),
      sponsors: typeof event.sponsors === 'string' ? JSON.parse(event.sponsors) : (event.sponsors ?? []),
      agenda: typeof event.agenda === 'string' ? JSON.parse(event.agenda) : (event.agenda ?? []),
      email_config: typeof event.email_config === 'string' ? JSON.parse(event.email_config) : (event.email_config ?? null),
      meeting_provider_payload: typeof event.meeting_provider_payload === 'string' ? JSON.parse(event.meeting_provider_payload) : (event.meeting_provider_payload ?? null),
    };
  }
}