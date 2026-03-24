import DB from '../db';

export const BADGE_DESIGNS_TABLE = 'badge_designs';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(BADGE_DESIGNS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(BADGE_DESIGNS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.integer('event_id').nullable().references('id').inTable('events').onDelete('CASCADE');
      table.bigInteger('ticket_type_id').nullable().references('id').inTable('tickets').onDelete('CASCADE');
      table.string('name').notNullable();
      table.boolean('is_global_default').defaultTo(false);
      table.boolean('is_event_default').defaultTo(false);

      // Badge Size Configuration
      table.string('badge_size').defaultTo('a6'); // a6, credit, custom
      table.integer('custom_width').nullable();    // mm
      table.integer('custom_height').nullable();   // mm
      table.string('orientation').defaultTo('portrait'); // portrait, landscape

      // Design Config (JSON)
      table.jsonb('design_config').defaultTo(JSON.stringify({
        visible_fields: ['full_name', 'ticket_type', 'company', 'job_title', 'qr_code'],
        field_positions: {},
        font_size_scale: 1.0,
        primary_color: '#0f172b',
        secondary_color: '#3b82f6',
        background_color: '#ffffff',
        logo_url: null,
        show_punch_hole: true,
        qr_code_size: 80,
      }));

      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index(['event_id', 'is_deleted']);
      table.index(['ticket_type_id', 'is_deleted']);
      table.index('is_global_default');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${BADGE_DESIGNS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
