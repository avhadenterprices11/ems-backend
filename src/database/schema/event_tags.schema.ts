import DB from '../db';

export const EVENT_TAGS_TABLE = 'event_tags';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_TAGS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_TAGS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('event_id').unsigned().notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.integer('tag_id').unsigned().notNullable().references('id').inTable('tags').onDelete('CASCADE');
      table.timestamp('created_at').defaultTo(DB.fn.now());

      // Prevent duplicate event-tag pairs
      table.unique(['event_id', 'tag_id']);
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
