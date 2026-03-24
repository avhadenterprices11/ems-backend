import DB from '../db';

export const AUDIENCE_SEGMENT_MEMBERS_TABLE = 'audience_segment_members';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(AUDIENCE_SEGMENT_MEMBERS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(AUDIENCE_SEGMENT_MEMBERS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('segment_id').unsigned().notNullable().references('id').inTable('audience_segments').onDelete('CASCADE');
      // FK to issued_tickets (final schema per migration 20260314)
      table.bigInteger('issued_ticket_id').nullable().references('id').inTable('issued_tickets').onDelete('CASCADE');
      table.timestamp('last_evaluated_at').defaultTo(DB.fn.now());
      table.timestamp('created_at').defaultTo(DB.fn.now());

      // Indexes
      table.unique(['segment_id', 'issued_ticket_id']);
      table.index('segment_id');
      table.index('issued_ticket_id');
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
