import DB from '../db';

export const TICKETS_TABLE = 'tickets';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(TICKETS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(TICKETS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('name').notNullable();
      table.text('description').nullable();
      table.decimal('price', 12, 2).notNullable().defaultTo(0);
      table.string('currency', 3).defaultTo('USD');
      table.integer('capacity').nullable();
      table.integer('sold_count').defaultTo(0);
      table.string('status').notNullable().defaultTo('draft'); // draft, on_sale, sold_out, ended
      table.timestamp('sales_start_at').nullable();
      table.timestamp('sales_end_at').nullable();

      // Extended columns
      table.string('ticket_type').defaultTo('paid'); // paid, free
      table.string('category').defaultTo('General'); // General, VIP, Student, Sponsor, Custom
      table.integer('min_per_order').defaultTo(1);
      table.integer('max_per_order').defaultTo(10);
      table.boolean('is_visible').defaultTo(true);
      table.boolean('is_on_sale').defaultTo(true);
      table.text('internal_notes').nullable();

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
      ON ${TICKETS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
