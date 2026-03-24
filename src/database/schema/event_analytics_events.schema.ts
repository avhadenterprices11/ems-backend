import DB from '../db';

export const EVENT_ANALYTICS_EVENTS_TABLE = 'event_analytics_events';

// Append-only table — no updated_at trigger needed
export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_ANALYTICS_EVENTS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_ANALYTICS_EVENTS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('event_type').notNullable(); // page_view, add_to_cart, checkout_started, purchase_completed
      table.string('session_id').nullable();
      table.integer('user_id').nullable();
      table.string('source').nullable();
      table.jsonb('metadata').nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());

      // Indexes
      table.index('event_id');
      table.index('event_type');
      table.index('created_at');
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
