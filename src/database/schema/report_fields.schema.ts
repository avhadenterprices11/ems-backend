import DB from '../db';

export const REPORT_FIELDS_TABLE = 'report_fields';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(REPORT_FIELDS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(REPORT_FIELDS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('report_id').unsigned().notNullable().references('id').inTable('reports').onDelete('CASCADE');
      table.string('source_type', 50).notNullable(); // event, ticket, registration, checkin
      table.string('field_name', 100).notNullable();
      table.string('field_alias', 100).nullable();
      table.integer('sort_order').defaultTo(0);
      table.timestamp('created_at').defaultTo(DB.fn.now());

      // Indexes
      table.index('report_id');
      table.index('source_type');
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
