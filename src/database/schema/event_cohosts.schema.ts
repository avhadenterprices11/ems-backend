import DB from '../db';

export const EVENT_COHOSTS_TABLE = 'event_cohosts';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_COHOSTS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_COHOSTS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('event_id').unsigned().notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.string('role').defaultTo('cohost');
      table.timestamp('created_at').defaultTo(DB.fn.now());

      // Prevent duplicate event-user pairs
      table.unique(['event_id', 'user_id']);
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
