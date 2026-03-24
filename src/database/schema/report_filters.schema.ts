import DB from '../db';

export const REPORT_FILTERS_TABLE = 'report_filters';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(REPORT_FILTERS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(REPORT_FILTERS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('report_id').unsigned().notNullable().references('id').inTable('reports').onDelete('CASCADE');
      table.string('field', 100).notNullable();
      table.string('operator', 50).notNullable(); // equals, not_equals, contains, greater_than, less_than, between
      table.text('value').nullable();
      table.string('logic_operator', 10).defaultTo('AND'); // AND, OR
      table.integer('sort_order').defaultTo(0);
      table.timestamp('created_at').defaultTo(DB.fn.now());

      // Indexes
      table.index('report_id');
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
