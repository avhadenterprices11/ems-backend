import DB from '../db';

export const EVENT_ATTENDEES_TABLE = 'event_attendees';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_ATTENDEES_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_ATTENDEES_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.bigInteger('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.bigInteger('registration_id').nullable().references('id').inTable('event_registrations').onDelete('SET NULL');
      table.bigInteger('ticket_id').nullable().references('id').inTable('tickets').onDelete('SET NULL');
      table.string('attendee_name').notNullable();
      table.string('attendee_email').nullable();
      table.string('qr_code_value').notNullable().unique(); // Unique QR token (UUID)
      table.string('checkin_status').defaultTo('not_checked_in'); // not_checked_in, checked_in, no_show
      table.timestamp('checkin_time').nullable();
      table.string('checkin_source').nullable(); // scanner, admin
      table.string('checkin_location').nullable();
      table.bigInteger('checkin_device_id').nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index('event_id');
      table.index('registration_id');
      table.index('qr_code_value');
      table.index('checkin_status');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${EVENT_ATTENDEES_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
