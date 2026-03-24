import DB from '../db';

export const EVENT_CHECKIN_DEVICES_TABLE = 'event_checkin_devices';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_CHECKIN_DEVICES_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_CHECKIN_DEVICES_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.bigInteger('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('device_name').notNullable();
      table.string('device_type').nullable(); // scanner, tablet, mobile
      table.string('location').nullable();
      table.integer('total_scans').defaultTo(0);
      table.timestamp('last_seen_at').nullable();
      table.integer('battery_level').nullable();
      table.string('status').defaultTo('offline'); // online, offline
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index('event_id');
      table.index('status');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${EVENT_CHECKIN_DEVICES_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
