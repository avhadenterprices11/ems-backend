import db from '../database/db';

export interface MessageTemplate {
  id: number;
  event_id: number;
  name: string;
  channel: 'email' | 'sms';
  subject?: string;
  content: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
}

export interface CreateTemplateInput {
  name: string;
  channel: 'email' | 'sms';
  subject?: string;
  content: string;
}

export interface UpdateTemplateInput {
  name?: string;
  channel?: 'email' | 'sms';
  subject?: string;
  content?: string;
}

export class TemplatesService {
  // Get all templates for an event (or global if eventId is 0/null) with support for search and pagination
  async getTemplatesByEventId(
    eventId: number | null | undefined,
    options: {
      search?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<{ templates: MessageTemplate[]; total: number }> {
    const effectiveEventId = (eventId === 0 || !eventId) ? null : eventId;
    const { search, page = 1, limit = 10 } = options;
    
    const query = db('event_message_templates').andWhere('is_deleted', false);
    
    if (effectiveEventId === null) {
      query.whereNull('event_id');
    } else {
      query.where('event_id', effectiveEventId);
    }

    if (search) {
      query.andWhere(function() {
        this.where('name', 'ilike', `%${search}%`)
            .orWhere('subject', 'ilike', `%${search}%`);
      });
    }

    // Get total count
    const countQuery = query.clone().count('id as count').first();
    const countResult = await countQuery;
    const total = parseInt((countResult as any)?.count || '0', 10);

    const templates = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset((page - 1) * limit);

    return { templates, total };
  }

  // Get template by ID
  async getTemplateById(eventId: number | null | undefined, templateId: number): Promise<MessageTemplate | null> {
    const effectiveEventId = (eventId === 0 || !eventId) ? null : eventId;

    const query = db('event_message_templates')
      .where('id', templateId)
      .andWhere('is_deleted', false);

    if (effectiveEventId === null) {
      query.whereNull('event_id');
    } else {
      query.where('event_id', effectiveEventId);
    }

    const template = await query.first();

    return template || null;
  }

  // Create template
  async createTemplate(eventId: number | null | undefined, input: CreateTemplateInput): Promise<MessageTemplate> {
    const effectiveEventId = (eventId === 0 || !eventId) ? null : eventId;

    const [template] = await db('event_message_templates')
      .insert({
        event_id: effectiveEventId,
        name: input.name,
        channel: input.channel,
        subject: input.channel === 'email' ? input.subject : null,
        content: input.content,
      })
      .returning('*');

    return template;
  }

  // Update template
  async updateTemplate(eventId: number | null | undefined, templateId: number, input: UpdateTemplateInput): Promise<MessageTemplate | null> {
    const effectiveEventId = (eventId === 0 || !eventId) ? null : eventId;
    const existing = await this.getTemplateById(effectiveEventId, templateId);
    if (!existing) return null;

    const updateData: any = { updated_at: db.fn.now() };
    if (input.name !== undefined) updateData.name = input.name;
    if (input.channel !== undefined) updateData.channel = input.channel;
    if (input.subject !== undefined) updateData.subject = input.subject;
    if (input.content !== undefined) updateData.content = input.content;

    const query = db('event_message_templates')
      .where('id', templateId);
    
    if (effectiveEventId === null) {
      query.whereNull('event_id');
    } else {
      query.where('event_id', effectiveEventId);
    }

    const [updated] = await query.update(updateData).returning('*');

    return updated;
  }

  // Delete template (soft delete)
  async deleteTemplate(eventId: number | null | undefined, templateId: number): Promise<boolean> {
    const effectiveEventId = (eventId === 0 || !eventId) ? null : eventId;
    
    const query = db('event_message_templates')
      .where('id', templateId);

    if (effectiveEventId === null) {
      query.whereNull('event_id');
    } else {
      query.where('event_id', effectiveEventId);
    }

    const result = await query.update({ is_deleted: true, updated_at: db.fn.now() });

    return result > 0;
  }

  // Duplicate template
  async duplicateTemplate(eventId: number | null | undefined, templateId: number): Promise<MessageTemplate | null> {
    const effectiveEventId = (eventId === 0 || !eventId) ? null : eventId;
    const original = await this.getTemplateById(effectiveEventId, templateId);
    if (!original) return null;

    const [duplicate] = await db('event_message_templates')
      .insert({
        event_id: effectiveEventId,
        name: `${original.name} (Copy)`,
        channel: original.channel,
        subject: original.subject,
        content: original.content,
      })
      .returning('*');

    return duplicate;
  }

  // Render template with variables
  renderTemplate(content: string, variables: Record<string, string>): string {
    let rendered = content;
    for (const [key, value] of Object.entries(variables)) {
      // Support both {{Variable}} and {{variable}} formats
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi');
      rendered = rendered.replace(regex, value);
    }
    return rendered;
  }

  // Get available variables
  getAvailableVariables(): { category: string; variables: { name: string; code: string }[] }[] {
    return [
      {
        category: 'Attendee',
        variables: [
          { name: 'First Name', code: '{{FirstName}}' },
          { name: 'Last Name', code: '{{LastName}}' },
          { name: 'Email', code: '{{Email}}' },
          { name: 'Ticket Type', code: '{{TicketType}}' },
          { name: 'Order ID', code: '{{OrderId}}' },
        ],
      },
      {
        category: 'Event',
        variables: [
          { name: 'Event Name', code: '{{EventName}}' },
          { name: 'Event Date', code: '{{EventDate}}' },
          { name: 'Location', code: '{{Location}}' },
          { name: 'Venue Map', code: '{{MapLink}}' },
        ],
      },
      {
        category: 'System',
        variables: [
          { name: 'QR Code Image', code: '{{QRCode}}' },
          { name: 'Add to Calendar', code: '{{CalendarLink}}' },
          { name: 'Unsubscribe Link', code: '{{Unsubscribe}}' },
        ],
      },
    ];
  }
}
