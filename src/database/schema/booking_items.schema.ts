import DB from '../db';

export const BOOKING_ITEMS_TABLE = 'booking_items';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(BOOKING_ITEMS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(BOOKING_ITEMS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.bigInteger('booking_id').notNullable().references('id').inTable('bookings').onDelete('CASCADE');
      table.bigInteger('ticket_id').nullable().references('id').inTable('tickets').onDelete('SET NULL');
      table.bigInteger('addon_id').nullable().references('id').inTable('event_addons').onDelete('SET NULL');
      table.string('item_type').notNullable();
      table.string('item_name').notNullable();
      table.integer('quantity').notNullable().defaultTo(1);
      table.decimal('unit_price', 12, 2).notNullable();
      table.decimal('total_price', 12, 2).notNullable();
      table.string('currency', 3).defaultTo('USD');
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());

      // Indexes
      table.index('booking_id');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${BOOKING_ITEMS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
