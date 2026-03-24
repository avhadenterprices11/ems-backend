import DB from '../db';

export const EVENT_ADDONS_TABLE = 'event_addons';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_ADDONS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_ADDONS_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('name').notNullable();
      table.text('description').nullable();
      table.string('addon_type').notNullable().defaultTo('general'); // merchandise, food, access, general
      table.decimal('price', 12, 2).notNullable().defaultTo(0);
      table.string('currency', 3).defaultTo('USD');
      table.boolean('unlimited_quantity').defaultTo(false);
      table.integer('quantity_limit').nullable();
      table.integer('quantity_sold').defaultTo(0);
      table.integer('per_order_limit').nullable();
      table.boolean('is_active').defaultTo(true);
      table.boolean('is_visible').defaultTo(true);
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index('event_id');
      table.index('is_active');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${EVENT_ADDONS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
