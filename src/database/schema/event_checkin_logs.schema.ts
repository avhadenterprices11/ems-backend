import DB from '../db';

export const EVENT_CHECKIN_LOGS_TABLE = 'event_checkin_logs';

// Append-only audit trail — no updated_at trigger needed
export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_CHECKIN_LOGS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_CHECKIN_LOGS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.bigInteger('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      // FK to issued_tickets (final schema per migration 20260314)
      table.bigInteger('issued_ticket_id').nullable().references('id').inTable('issued_tickets').onDelete('CASCADE');
      table.bigInteger('device_id').nullable().references('id').inTable('event_checkin_devices').onDelete('SET NULL');
      table.string('location').nullable();
      table.string('action').notNullable().defaultTo('checkin'); // checkin, undo
      table.timestamp('timestamp').defaultTo(DB.fn.now());
      table.jsonb('metadata').nullable();

      // Indexes
      table.index('event_id');
      table.index('issued_ticket_id');
      table.index('timestamp');
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
