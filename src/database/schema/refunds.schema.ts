import DB from '../db';

export const REFUNDS_TABLE = 'refunds';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(REFUNDS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(REFUNDS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.bigInteger('registration_id').nullable().references('id').inTable('event_registrations').onDelete('SET NULL');
      table.decimal('amount', 12, 2).notNullable();
      table.string('currency', 3).defaultTo('USD');
      table.string('status').notNullable().defaultTo('pending'); // pending, approved, rejected, processed
      table.text('reason').nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());

      // Indexes
      table.index('event_id');
      table.index('status');
      table.index('created_at');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${REFUNDS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
