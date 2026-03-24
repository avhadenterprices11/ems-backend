import db from '../database/db';
import { PasswordUtils } from '../utils/password.utils';

export interface PersonProfile {
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  record_status?: string;
  created_at?: Date;
  profile_photo?: string;
  primary_classification?: string;
  secondary_roles?: string[];
  // Metadata fields that might be in registration metadata
  university?: string;
  degree?: string;
  field_of_study?: string;
  graduation_year?: string;
  study_country?: string;
  organization?: string;
  job_title?: string;
  industry?: string;
  linkedin_url?: string;
  website_url?: string;
  years_experience?: string;
  public_visibility?: string;
  show_on_website?: boolean;
  allow_speaker_listing?: boolean;
  allow_profile_in_emails?: boolean;
  event_comms?: boolean;
  awards_comms?: boolean;
  newsletters?: boolean;
  is_active?: boolean;
  id?: string | number;
}

export interface ProfileResponse {
  profile: PersonProfile;
  associations: {
    registrations: any[];
    attendees: any[];
  }
}

export class PeopleService {
  /**
   * Aggregate a unified profile for a person by their email
   */
  async getPersonProfile(email: string): Promise<ProfileResponse> {
    // 1. Get the primary profile from users table
    const user = await db('users')
      .where('email', email)
      .andWhere('deleted_at', null)
      .first();

    // 2. Get all registrations for this email (from issued_tickets)
    const registrations = await db('issued_tickets as it')
      .leftJoin('events as e', 'it.event_id', 'e.id')
      .leftJoin('tickets as t', 'it.ticket_type_id', 't.id')
      .select(
        'it.id',
        'it.event_id',
        'it.user_id',
        'it.holder_name as registrant_name',
        'it.holder_email as registrant_email',
        'it.holder_phone as registrant_phone',
        'it.ticket_type_id as ticket_id',
        'it.quantity',
        'it.status',
        db.raw("'issued_ticket' as registration_source"),
        'it.payment_status',
        'it.payment_method',
        'it.total_price as total_amount',
        'it.currency',
        'it.unique_code as registration_code',
        'it.metadata',
        'it.created_at',
        'it.updated_at',
        'it.is_deleted',
        'e.name as event_name',
        't.name as ticket_name'
      )
      .where('it.holder_email', email)
      .andWhere('it.is_deleted', false)
      .orderBy('it.created_at', 'desc');

    // 3. Get all issued tickets (attendees) for this email
    const attendees = await db('issued_tickets as it')
      .leftJoin('events as e', 'it.event_id', 'e.id')
      .leftJoin('tickets as t', 'it.ticket_type_id', 't.id')
      .select(
        'it.*',
        'e.name as event_name',
        't.name as ticket_name',
        db.raw("CASE WHEN it.is_checked_in THEN 'checked-in' ELSE 'not-checked-in' END as checkin_status")
      )
      .where('it.holder_email', email)
      .andWhere('it.is_deleted', false)
      .orderBy('it.created_at', 'desc');

    // 4. Construct the profile response
    // If user exists, use their data. Otherwise, try to build a skeleton from registrations.
    let profile: PersonProfile;

    if (user) {
      profile = {
        ...user,
        id: user.id.toString(),
        // Robust parsing for secondary_roles
        secondary_roles: (() => {
          if (Array.isArray(user.secondary_roles)) return user.secondary_roles;
          if (typeof user.secondary_roles === 'string' && user.secondary_roles.trim()) {
            try { return JSON.parse(user.secondary_roles); } catch { return []; }
          }
          return [];
        })(),
        // Standardize booleans
        show_on_website: Boolean(user.show_on_website),
        allow_speaker_listing: Boolean(user.allow_speaker_listing),
        allow_profile_in_emails: Boolean(user.allow_profile_in_emails),
        event_comms: Boolean(user.event_comms),
        awards_comms: Boolean(user.awards_comms),
        newsletters: Boolean(user.newsletters),
        is_active: Boolean(user.is_active ?? true),
      };
    } else {
      // Fallback for migration period or legacy records
      const latestReg = registrations[0];
      const latestTicket = attendees[0];

      profile = {
        email,
        first_name: latestReg?.first_name || '',
        last_name: latestReg?.last_name || '',
        phone: latestReg?.registrant_phone || latestTicket?.holder_phone || '',
        record_status: latestReg?.status || 'active',
        created_at: latestReg?.created_at || latestTicket?.created_at
      } as any;

      if (!profile.first_name && (latestReg?.registrant_name || latestTicket?.holder_name)) {
        const fullName = latestReg?.registrant_name || latestTicket?.holder_name || '';
        const parts = fullName.split(' ');
        profile.first_name = parts[0];
        profile.last_name = parts.slice(1).join(' ');
      }
    }

    return {
      profile,
      associations: {
        registrations,
        attendees
      }
    };
  }

  /**
   * Resolve an email from a record ID (attendee or registration)
   */
  async resolveEmail(type: string, id: string): Promise<{ email: string }> {
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) {
      throw new Error('Invalid ID format');
    }

    if (type === 'registration') {
      const record = await db('issued_tickets')
        .select('holder_email as email')
        .where('id', numericId)
        .first();
      if (!record) throw new Error('Registration (Ticket) not found');
      return record;
    } else if (type === 'user') {
      const record = await db('users')
        .select('email')
        .where('id', numericId)
        .first();
      if (!record) throw new Error('User not found');
      return record;
    } else {
      // Default to attendee/issued ticket
      const record = await db('issued_tickets')
        .select('holder_email as email')
        .where('id', numericId)
        .first();
      if (!record) throw new Error('Attendee not found');
      return record;
    }
  }

  /**
   * Create a new person profile in the users table
   */
  async createPersonProfile(data: PersonProfile): Promise<PersonProfile> {
    // Check if email already exists
    const existing = await db('users')
      .where('email', data.email)
      .andWhere('deleted_at', null)
      .first();

    if (existing) {
      throw new Error('A person with this email already exists.');
    }

    // Hash a default temporary password
    const password_hash = await PasswordUtils.hash('temp_pass_' + Math.random().toString(36).slice(-8));

    // Map and sanitize the payload to match the database schema exactly
    const insertPayload: any = {
      first_name: data.first_name || null,
      last_name: data.last_name || null,
      email: data.email,
      phone: data.phone || null,
      profile_photo: data.profile_photo || null,
      password_hash,
      role: 'user',
      organization: data.organization || null,
      job_title: data.job_title || null,
      industry: data.industry || null,
      linkedin_url: data.linkedin_url || null,
      website_url: data.website_url || null,
      university: data.university || null,
      degree: data.degree || null,
      field_of_study: data.field_of_study || null,
      study_country: data.study_country || null,
      record_status: data.record_status || 'active',
      public_visibility: data.public_visibility || 'internal',
      show_on_website: !!data.show_on_website,
      allow_speaker_listing: !!data.allow_speaker_listing,
      allow_profile_in_emails: !!data.allow_profile_in_emails,
      event_comms: data.event_comms !== undefined ? !!data.event_comms : true,
      awards_comms: data.awards_comms !== undefined ? !!data.awards_comms : true,
      newsletters: data.newsletters !== undefined ? !!data.newsletters : true,
      primary_classification: data.primary_classification || null,
      secondary_roles: data.secondary_roles || [],
      is_active: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now()
    };

    // Correctly handle numeric fields (string/empty to integer or null)
    if (data.graduation_year !== undefined && data.graduation_year !== '') {
      const year = parseInt(data.graduation_year.toString(), 10);
      insertPayload.graduation_year = isNaN(year) ? null : year;
    } else {
      insertPayload.graduation_year = null;
    }

    if (data.years_experience !== undefined && data.years_experience !== '') {
      const match = data.years_experience.toString().match(/\d+/);
      const years = match ? parseInt(match[0], 10) : null;
      insertPayload.years_experience = years;
    } else {
      insertPayload.years_experience = null;
    }

    const [user] = await db('users')
      .insert(insertPayload)
      .returning('*');

    return user;
  }

  /**
   * Update person profile directly in the users table
   */
  async updatePersonProfile(email: string, data: Partial<PersonProfile>): Promise<void> {
    const user = await db('users')
      .where('email', email)
      .andWhere('deleted_at', null)
      .first();

    if (!user) {
      throw new Error('User profile not found. Profiles must be linked to a user account.');
    }

    const updatePayload: any = {};
    
    // Identity & Contact
    if (data.first_name !== undefined) updatePayload.first_name = data.first_name;
    if (data.last_name !== undefined) updatePayload.last_name = data.last_name;
    if (data.phone !== undefined) updatePayload.phone = data.phone;
    if (data.profile_photo !== undefined) updatePayload.profile_photo = data.profile_photo;
    
    // Status & Visibility
    if (data.record_status !== undefined) updatePayload.record_status = data.record_status;
    if (data.public_visibility !== undefined) updatePayload.public_visibility = data.public_visibility;
    if (data.show_on_website !== undefined) updatePayload.show_on_website = data.show_on_website;
    if (data.allow_speaker_listing !== undefined) updatePayload.allow_speaker_listing = data.allow_speaker_listing;
    if (data.allow_profile_in_emails !== undefined) updatePayload.allow_profile_in_emails = data.allow_profile_in_emails;
    
    // Education
    if (data.university !== undefined) updatePayload.university = data.university;
    if (data.degree !== undefined) updatePayload.degree = data.degree;
    if (data.field_of_study !== undefined) updatePayload.field_of_study = data.field_of_study;
    if (data.study_country !== undefined) updatePayload.study_country = data.study_country;
    
    if (data.graduation_year !== undefined) {
      const year = parseInt(data.graduation_year.toString(), 10);
      updatePayload.graduation_year = isNaN(year) ? null : year;
    }
    
    // Professional
    if (data.organization !== undefined) updatePayload.organization = data.organization;
    if (data.job_title !== undefined) updatePayload.job_title = data.job_title;
    if (data.industry !== undefined) updatePayload.industry = data.industry;
    if (data.linkedin_url !== undefined) updatePayload.linkedin_url = data.linkedin_url;
    if (data.website_url !== undefined) updatePayload.website_url = data.website_url;
    
    if (data.years_experience !== undefined) {
      const match = data.years_experience.toString().match(/\d+/);
      const years = match ? parseInt(match[0], 10) : null;
      updatePayload.years_experience = years;
    }
    
    // Communication & Classification
    if (data.event_comms !== undefined) updatePayload.event_comms = data.event_comms;
    if (data.awards_comms !== undefined) updatePayload.awards_comms = data.awards_comms;
    if (data.newsletters !== undefined) updatePayload.newsletters = data.newsletters;
    if (data.primary_classification !== undefined) updatePayload.primary_classification = data.primary_classification;
    if (data.secondary_roles !== undefined) updatePayload.secondary_roles = data.secondary_roles;
    if (data.is_active !== undefined) updatePayload.is_active = data.is_active;

    updatePayload.updated_at = db.fn.now();

    await db('users')
      .where('id', user.id)
      .update(updatePayload);
  }

  /**
   * Get global registrations (all events)
   */
  async getGlobalRegistrations(params: any) {
    const {
      status,
      payment_status,
      search,
      page = 1,
      limit = 20,
      sort_by = 'created_at',
      sort_order = 'desc',
      start_date,
      end_date
    } = params;
    const offset = (page - 1) * limit;

    let query = db('issued_tickets as it')
      .leftJoin('tickets as t', 'it.ticket_type_id', 't.id')
      .leftJoin('events as e', 'it.event_id', 'e.id')
      .select(
        'it.id',
        'it.event_id',
        'it.user_id',
        'it.holder_name as registrant_name',
        'it.holder_email as registrant_email',
        'it.holder_phone as registrant_phone',
        'it.ticket_type_id as ticket_id',
        'it.quantity',
        'it.status',
        db.raw("'issued_ticket' as registration_source"),
        'it.payment_status',
        'it.payment_method',
        'it.total_price as total_amount',
        'it.currency',
        'it.unique_code as registration_code',
        'it.metadata',
        'it.created_at',
        'it.updated_at',
        'it.is_deleted',
        't.name as ticket_name',
        'e.name as event_name'
      )
      .where('it.is_deleted', false);

    if (status && status !== 'all') {
      query = query.where('it.status', status);
    }

    if (payment_status) {
      query = query.where('it.payment_status', payment_status);
    }

    if (search) {
      query = query.andWhere(function () {
        this.where('it.holder_name', 'ilike', `%${search}%`)
          .orWhere('it.holder_email', 'ilike', `%${search}%`)
          .orWhere('it.unique_code', 'ilike', `%${search}%`);
      });
    }

    if (start_date) {
      query = query.where('it.created_at', '>=', start_date);
    }

    if (end_date) {
      query = query.where('it.created_at', '<=', end_date);
    }

    const countResult = await query.clone().clearSelect().count('it.id as count').first();
    const total = parseInt((countResult as any)?.count || '0', 10);

    // Dynamic sorting
    const sortFieldMap: Record<string, string> = {
      'name': 'it.holder_name',
      'email': 'it.holder_email',
      'status': 'it.status',
      'created_at': 'it.created_at',
      'event': 'e.name',
      'ticket': 't.name'
    };

    const dbSortField = sortFieldMap[sort_by] || 'it.created_at';

    const registrations = await query
      .orderBy(dbSortField, sort_order)
      .limit(limit)
      .offset(offset);

    return { registrations, total, page, limit };
  }

  /**
   * Get global registration stats
   */
  async getGlobalRegistrationStats() {
    const stats = await db('issued_tickets')
      .where('is_deleted', false)
      .select(
        db.raw('COUNT(*) as total'),
        db.raw("COUNT(*) FILTER (WHERE status = 'pending') as pending"),
        db.raw("COUNT(*) FILTER (WHERE status = 'incomplete') as incomplete"),
        db.raw("COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled"),
        db.raw("COUNT(*) FILTER (WHERE status = 'completed' OR status = 'approved' OR status = 'valid' OR status = 'used') as approved")
      )
      .first();

    return {
      total: parseInt(stats?.total || '0', 10),
      pending: parseInt(stats?.pending || '0', 10),
      incomplete: parseInt(stats?.incomplete || '0', 10),
      cancelled: parseInt(stats?.cancelled || '0', 10),
      approved: parseInt(stats?.approved || '0', 10),
    };
  }
}
