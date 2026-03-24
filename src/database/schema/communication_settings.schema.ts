import DB from '../db';

export const COMMUNICATION_SETTINGS_TABLE = 'communication_settings';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(COMMUNICATION_SETTINGS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(COMMUNICATION_SETTINGS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('event_id').unsigned().nullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('default_sender_name', 255).nullable();
      table.string('reply_to_email', 255).nullable();
      table.string('sms_sender_id', 50).nullable();
      table.boolean('email_enabled').defaultTo(true);
      table.boolean('sms_enabled').defaultTo(false);
      table.time('quiet_hours_start').nullable();
      table.time('quiet_hours_end').nullable();
      table.boolean('opt_out_enabled').defaultTo(true);
      table.boolean('track_opens').defaultTo(true);
      table.boolean('track_clicks').defaultTo(true);
      table.string('unsubscribe_page_url', 500).nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());

      // One settings record per event
      table.unique('event_id');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${COMMUNICATION_SETTINGS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
