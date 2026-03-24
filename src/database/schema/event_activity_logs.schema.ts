import DB from '../db';

export const EVENT_ACTIVITY_LOGS_TABLE = 'event_activity_logs';

// Append-only table — no updated_at trigger needed
export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_ACTIVITY_LOGS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_ACTIVITY_LOGS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('actor_type').notNullable(); // system, admin
      table.integer('actor_id').nullable();
      table.string('action_type').notNullable();
      table.text('description').notNullable();
      table.jsonb('metadata').nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());

      // Indexes
      table.index('event_id');
      table.index('action_type');
      table.index('created_at');
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
