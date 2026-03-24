import DB from '../db';

export const EVENT_MESSAGE_TEMPLATES_TABLE = 'event_message_templates';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_MESSAGE_TEMPLATES_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_MESSAGE_TEMPLATES_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('event_id').unsigned().notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('name', 255).notNullable();
      table.enu('channel', ['email', 'sms']).notNullable().defaultTo('email');
      table.string('subject', 500).nullable(); // Nullable for SMS
      table.text('content').notNullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index('event_id');
      table.index('channel');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${EVENT_MESSAGE_TEMPLATES_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
