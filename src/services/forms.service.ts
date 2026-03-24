import db from '../database/db';
import { Form, FormField, WorkflowStage } from '../interfaces/form.interface';
import { CreateFormDto, UpdateFormDto } from '../dtos/forms.dto';

export class FormService {
  async getForms(params: { search?: string; status?: string; type?: string; page?: number; limit?: number }) {
    const { search, status, type, page = 1, limit = 10 } = params;
    const offset = (page - 1) * limit;

    let query = db('forms').whereNull('deleted_at');

    if (search) {
      query = query.andWhere((builder) => {
        builder.where('name', 'ilike', `%${search}%`)
               .orWhere('description', 'ilike', `%${search}%`);
      });
    }

    if (status && status !== 'all') {
      query = query.andWhereRaw('LOWER(status) = ?', [status.toLowerCase()]);
    }

    if (type && type !== 'all') {
      query = query.andWhere('type', type);
    }

    const totalQuery = query.clone().clearSelect().count('id as count').first();
    const totalResult = await totalQuery;
    const total = parseInt((totalResult as any)?.count || '0', 10);

    const forms = await query
      .select('*')
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    return {
      forms,
      total,
      page,
      limit,
    };
  }

  async getFormById(id: number, trx?: any): Promise<any> {
    const q = trx ? trx('forms') : db('forms');
    const form = await q.where({ id }).whereNull('deleted_at').first();
    if (!form) return null;

    const fieldsQ = trx ? trx('form_fields') : db('form_fields');
    const fields = await fieldsQ
      .where({ form_id: id })
      .orderBy('order', 'asc');

    const stagesQ = trx ? trx('workflow_stages') : db('workflow_stages');
    const stages = await stagesQ
      .where({ form_id: id })
      .orderBy('order', 'asc');

    return {
      ...form,
      fields,
      stages,
    };
  }

  async createForm(input: CreateFormDto): Promise<any> {
    return await db.transaction(async (trx) => {
      const { fields, stages, ...formMetadata } = input;

      // Prepare form data — ensure jsonb columns are properly serialized
      const formData: any = {
        name: formMetadata.name,
        description: formMetadata.description || null,
        type: formMetadata.type,
        status: formMetadata.status || 'Draft',
        owner: formMetadata.owner || null,
        workflow_enabled: formMetadata.workflow_enabled ?? false,
        assignment_type: formMetadata.assignment_type || 'manual',
        assignment_config: formMetadata.assignment_config && Object.keys(formMetadata.assignment_config).length > 0
          ? JSON.stringify(formMetadata.assignment_config)
          : null,
      };

      const [form] = await trx('forms')
        .insert(formData)
        .returning('*');

      if (fields && fields.length > 0) {
        const fieldsToInsert = fields.map((field, index) => ({
          form_id: form.id,
          type: field.type,
          label: field.label,
          required: field.required ?? false,
          placeholder: field.placeholder || null,
          validation_rules: field.validation_rules && Object.keys(field.validation_rules).length > 0
            ? JSON.stringify(field.validation_rules)
            : null,
          is_pii: field.is_pii ?? false,
          editable_by: field.editable_by && field.editable_by.length > 0
            ? JSON.stringify(field.editable_by)
            : null,
          order: field.order ?? index + 1,
        }));
        await trx('form_fields').insert(fieldsToInsert);
      }

      if (stages && stages.length > 0) {
        const stagesToInsert = stages.map((stage, index) => ({
          form_id: form.id,
          name: stage.name,
          roles: stage.roles && (Array.isArray(stage.roles) ? stage.roles.length > 0 : true)
            ? JSON.stringify(stage.roles)
            : null,
          approval_required: stage.approval_required ?? false,
          order: stage.order ?? index + 1,
        }));
        await trx('workflow_stages').insert(stagesToInsert);
      }

      return this.getFormById(form.id, trx);
    });
  }

  async updateForm(id: number, input: UpdateFormDto): Promise<any> {
    return await db.transaction(async (trx) => {
      const { fields, stages, ...formMetadata } = input;

      // Prepare update data — ensure jsonb columns are properly serialized
      const updateData: any = {
        name: formMetadata.name,
        description: formMetadata.description || null,
        type: formMetadata.type,
        status: formMetadata.status || 'Draft',
        owner: formMetadata.owner || null,
        workflow_enabled: formMetadata.workflow_enabled ?? false,
        assignment_type: formMetadata.assignment_type || 'manual',
        assignment_config: formMetadata.assignment_config && Object.keys(formMetadata.assignment_config).length > 0
          ? JSON.stringify(formMetadata.assignment_config)
          : null,
        updated_at: db.fn.now(),
      };

      await trx('forms')
        .where({ id })
        .update(updateData);

      if (fields !== undefined) {
        await trx('form_fields').where({ form_id: id }).delete();
        if (fields.length > 0) {
          const fieldsToInsert = fields.map((field, index) => ({
            form_id: id,
            type: field.type,
            label: field.label,
            required: field.required ?? false,
            placeholder: field.placeholder || null,
            validation_rules: field.validation_rules && Object.keys(field.validation_rules).length > 0
              ? JSON.stringify(field.validation_rules)
              : null,
            is_pii: field.is_pii ?? false,
            editable_by: field.editable_by && field.editable_by.length > 0
              ? JSON.stringify(field.editable_by)
              : null,
            order: field.order ?? index + 1,
          }));
          await trx('form_fields').insert(fieldsToInsert);
        }
      }

      if (stages !== undefined) {
        await trx('workflow_stages').where({ form_id: id }).delete();
        if (stages.length > 0) {
          const stagesToInsert = stages.map((stage, index) => ({
            form_id: id,
            name: stage.name,
            roles: stage.roles && (Array.isArray(stage.roles) ? stage.roles.length > 0 : true)
              ? JSON.stringify(stage.roles)
              : null,
            approval_required: stage.approval_required ?? false,
            order: stage.order ?? index + 1,
          }));
          await trx('workflow_stages').insert(stagesToInsert);
        }
      }

      return this.getFormById(id, trx);
    });
  }

  async deleteForm(id: number): Promise<void> {
    // Soft delete
    await db('forms')
      .where({ id })
      .update({
        deleted_at: db.fn.now(),
        updated_at: db.fn.now(),
      });
  }

  async getFormStats() {
    const stats = await db('forms')
      .whereNull('deleted_at')
      .select(
        db.raw('COUNT(*) as total'),
        db.raw("COUNT(*) FILTER (WHERE status = 'Active') as active"),
        db.raw("COUNT(*) FILTER (WHERE status = 'Draft') as draft"),
        db.raw("0 as submissions") // Placeholder as we don't have a submissions table yet
      )
      .first();

    return {
      total: parseInt(stats?.total || '0', 10),
      active: parseInt(stats?.active || '0', 10),
      draft: parseInt(stats?.draft || '0', 10),
      submissions: 0,
    };
  }

  async bulkAction(formIds: number[], action: string) {
    if (action === 'delete') {
      return db('forms')
        .whereIn('id', formIds)
        .update({ deleted_at: db.fn.now(), updated_at: db.fn.now() });
    } else if (action === 'archive') {
      return db('forms')
        .whereIn('id', formIds)
        .update({ status: 'Archived', updated_at: db.fn.now() });
    } else if (action === 'activate') {
      return db('forms')
        .whereIn('id', formIds)
        .update({ status: 'Active', updated_at: db.fn.now() });
    }
  }
}
