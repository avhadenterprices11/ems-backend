import db from '../database/db';

export interface User {
  id: number;
  first_name?: string;
  last_name?: string;
  email: string;
  phone?: string;
  profile_photo?: string;
  role: string;
  organization?: string;
  job_title?: string;
  industry?: string;
  years_experience?: number;
  linkedin_url?: string;
  website_url?: string;
  university?: string;
  degree?: string;
  field_of_study?: string;
  graduation_year?: number;
  study_country?: string;
  record_status: string;
  public_visibility: string;
  show_on_website: boolean;
  allow_speaker_listing: boolean;
  allow_profile_in_emails: boolean;
  event_comms: boolean;
  awards_comms: boolean;
  newsletters: boolean;
  primary_classification?: string;
  secondary_roles?: any;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date;
}

export interface UserListParams {
  search?: string;
  role?: string;
  record_status?: string;
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  start_date?: string;
  end_date?: string;
}

export interface CreateUserInput {
  first_name?: string;
  last_name?: string;
  email: string;
  password_hash: string;
  role?: string;
  phone?: string;
  organization?: string;
  job_title?: string;
  is_active?: boolean;
}

export interface UpdateUserInput {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  role?: string;
  organization?: string;
  job_title?: string;
  industry?: string;
  years_experience?: number;
  linkedin_url?: string;
  website_url?: string;
  university?: string;
  degree?: string;
  field_of_study?: string;
  graduation_year?: number;
  study_country?: string;
  record_status?: string;
  public_visibility?: string;
  show_on_website?: boolean;
  allow_speaker_listing?: boolean;
  allow_profile_in_emails?: boolean;
  event_comms?: boolean;
  awards_comms?: boolean;
  newsletters?: boolean;
  primary_classification?: string;
  secondary_roles?: any;
  is_active?: boolean;
}

export class UsersService {
  async getUsers(params: UserListParams): Promise<{ users: User[]; total: number; page: number; limit: number }> {
    const { 
      search, 
      role, 
      record_status, 
      page = 1, 
      limit = 20,
      sort_by = 'created_at',
      sort_order = 'desc',
      start_date,
      end_date
    } = params;
    const offset = (page - 1) * limit;

    let query = db('users')
      .where('deleted_at', null);

    if (role) {
      query = query.where('role', role);
    }

    if (record_status) {
      query = query.where('record_status', record_status);
    }

    if (search) {
      query = query.andWhere(function() {
        this.where('first_name', 'ilike', `%${search}%`)
          .orWhere('last_name', 'ilike', `%${search}%`)
          .orWhere('email', 'ilike', `%${search}%`)
          .orWhere('phone', 'ilike', `%${search}%`);
      });
    }

    if (start_date) {
      query = query.where('created_at', '>=', start_date);
    }

    if (end_date) {
      query = query.where('created_at', '<=', end_date);
    }

    const countResult = await query.clone().clearSelect().count('id as count').first();
    const total = parseInt((countResult as any)?.count || '0', 10);

    // Dynamic sorting
    const sortFieldMap: Record<string, string> = {
      'name': 'first_name', // We could use concat but this is simpler
      'email': 'email',
      'role': 'role',
      'status': 'record_status',
      'created_at': 'created_at',
      'organization': 'organization'
    };
    
    const dbSortField = sortFieldMap[sort_by] || 'created_at';

    const users = await query
      .orderBy(dbSortField, sort_order)
      .limit(limit)
      .offset(offset);

    return { users, total, page, limit };
  }

  async getUserById(id: number): Promise<User | null> {
    const user = await db('users')
      .where('id', id)
      .andWhere('deleted_at', null)
      .first();
    return user || null;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const user = await db('users')
      .where('email', email)
      .andWhere('deleted_at', null)
      .first();
    return user || null;
  }

  async createUser(input: CreateUserInput): Promise<User> {
    const [user] = await db('users')
      .insert({
        ...input,
        created_at: db.fn.now(),
        updated_at: db.fn.now()
      })
      .returning('*');
    return user;
  }

  async updateUser(id: number, input: UpdateUserInput): Promise<User> {
    // Check if email already exists for another user
    if (input.email) {
      const existing = await db('users')
        .where('email', input.email)
        .whereNot('id', id)
        .first();
      if (existing) {
        throw new Error('Email already in use');
      }
    }

    const [user] = await db('users')
      .where('id', id)
      .update({
        ...input,
        updated_at: db.fn.now()
      })
      .returning('*');
    
    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  async deleteUser(id: number): Promise<void> {
    const result = await db('users')
      .where('id', id)
      .update({
        deleted_at: db.fn.now(),
        is_active: false
      });
    
    if (!result) {
      throw new Error('User not found');
    }
  }

  async getUserStats() {
    const stats = await db('users')
      .where('deleted_at', null)
      .select(
        db.raw('COUNT(*) as total'),
        db.raw("COUNT(*) FILTER (WHERE role = 'admin') as admins"),
        db.raw("COUNT(*) FILTER (WHERE role = 'user') as general_users"),
        db.raw("COUNT(*) FILTER (WHERE is_active = true) as active"),
        db.raw("COUNT(*) FILTER (WHERE is_active = false) as inactive")
      )
      .first();

    return {
      total: parseInt(stats?.total || '0', 10),
      admins: parseInt(stats?.admins || '0', 10),
      general_users: parseInt(stats?.general_users || '0', 10),
      active: parseInt(stats?.active || '0', 10),
      inactive: parseInt(stats?.inactive || '0', 10)
    };
  }
}
