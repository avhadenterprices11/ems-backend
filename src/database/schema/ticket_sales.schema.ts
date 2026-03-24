import DB from '../db';

export const TICKET_SALES_TABLE = 'ticket_sales';

// NOTE: This table is deprecated. Data has been migrated into issued_tickets.
// Kept for data retention purposes only — do not write new records here.
export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(TICKET_SALES_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(TICKET_SALES_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.bigInteger('ticket_id').notNullable().references('id').inTable('tickets').onDelete('CASCADE');
      table.bigInteger('registration_id').nullable().references('id').inTable('event_registrations').onDelete('SET NULL');
      table.integer('quantity').notNullable().defaultTo(1);
      table.decimal('unit_price', 12, 2).notNullable();
      table.decimal('total_amount', 12, 2).notNullable();
      table.string('currency', 3).defaultTo('USD');
      table.string('payment_provider').nullable();
      table.string('payment_reference').nullable();
      table.string('status').notNullable().defaultTo('pending'); // pending, paid, refunded, failed
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index('event_id');
      table.index('ticket_id');
      table.index('registration_id');
      table.index('status');
      table.index('created_at');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${TICKET_SALES_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};

