import DB from '../db';

export const BOOKINGS_TABLE = 'bookings';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(BOOKINGS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(BOOKINGS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.string('booking_code').notNullable().unique(); // Public-facing booking reference
      table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.bigInteger('registration_id').nullable().references('id').inTable('event_registrations').onDelete('SET NULL');

      // Customer Information
      table.string('customer_name').notNullable();
      table.string('customer_email').notNullable();
      table.string('customer_phone').nullable();

      // Booking Status
      table.string('status').notNullable().defaultTo('pending'); // pending, confirmed, cancelled, refunded
      table.string('payment_status').notNullable().defaultTo('pending'); // pending, paid, failed, refunded
      table.string('payment_method').nullable();
      table.string('payment_reference').nullable();

      // Financial
      table.decimal('subtotal', 12, 2).defaultTo(0);
      table.decimal('tax_amount', 12, 2).defaultTo(0);
      table.decimal('discount_amount', 12, 2).defaultTo(0);
      table.decimal('total_amount', 12, 2).defaultTo(0);
      table.string('currency', 3).defaultTo('USD');
      table.string('promo_code').nullable();

      // Metadata
      table.jsonb('metadata').nullable();
      table.string('source').defaultTo('admin'); // admin, website, api

      table.timestamp('booked_at').defaultTo(DB.fn.now());
      table.timestamp('confirmed_at').nullable();
      table.timestamp('cancelled_at').nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index(['event_id', 'is_deleted']);
      table.index('booking_code');
      table.index('customer_email');
      table.index('status');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${BOOKINGS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
