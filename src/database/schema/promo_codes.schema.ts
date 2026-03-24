import DB from '../db';

export const PROMO_CODES_TABLE = 'promo_codes';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(PROMO_CODES_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(PROMO_CODES_TABLE, (table) => {
      table.bigIncrements('id').primary();
      table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('code').notNullable();
      table.string('discount_type').notNullable().defaultTo('percentage'); // percentage, fixed
      table.decimal('discount_value', 12, 2).notNullable();
      table.decimal('max_discount_amount', 12, 2).nullable();
      table.decimal('min_order_value', 12, 2).nullable();
      table.string('applicable_to').defaultTo('all'); // all, tickets, addons
      table.jsonb('applicable_items').nullable(); // array of ticket/addon IDs
      table.integer('usage_limit').nullable();
      table.integer('usage_count').defaultTo(0);
      table.timestamp('valid_from').nullable();
      table.timestamp('valid_until').nullable();
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index('event_id');
      table.index('code');
      table.index('is_active');
      table.unique(['event_id', 'code']);
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${PROMO_CODES_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
