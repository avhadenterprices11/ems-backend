import DB from '../db';

export const EVENT_REGISTRATIONS_TABLE = 'event_registrations';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_REGISTRATIONS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_REGISTRATIONS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.integer('user_id').nullable();
      table.string('status').notNullable().defaultTo('started'); // started, completed, cancelled, refunded, expired
      table.string('registration_source').notNullable().defaultTo('web'); // web, mobile, admin, api
      table.string('payment_status').nullable().defaultTo('pending'); // pending, paid, failed, refunded
      table.decimal('total_amount', 12, 2).defaultTo(0);
      table.string('currency', 3).defaultTo('USD');
      table.jsonb('metadata').nullable();

      // Registrant details (extended)
      table.string('registrant_name').nullable();
      table.string('registrant_email').nullable();
      table.string('registrant_phone').nullable();

      // Ticket association (extended)
      table.bigInteger('ticket_id').nullable().references('id').inTable('tickets').onDelete('SET NULL');
      table.integer('quantity').defaultTo(1);

      // Payment details (extended)
      table.string('payment_method').nullable(); // manual, cash, bank_transfer, other, online

      // Registration display code (extended)
      table.string('registration_code').nullable();

      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index('event_id');
      table.index('status');
      table.index('payment_status');
      table.index('created_at');
      table.index('registrant_name');
      table.index('registrant_email');
      table.index('registration_code');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${EVENT_REGISTRATIONS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
