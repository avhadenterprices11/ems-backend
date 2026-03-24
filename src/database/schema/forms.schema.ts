import DB from '../db';

export const FORMS_TABLE = 'forms';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTableIfExists(FORMS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(FORMS_TABLE, (table) => {
      table.increments('id').primary();
      table.string('name').notNullable();
      table.text('description').nullable();
      table.string('type').notNullable(); //Standalone, Event Registration, etc.
      table.string('status').notNullable().defaultTo('Draft'); //Active, Draft, Archived
      table.string('owner').nullable();
      table.boolean('workflow_enabled').defaultTo(false);
      table.string('assignment_type').defaultTo('manual');
      table.jsonb('assignment_config').nullable();
      
      // Timestamps
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.timestamp('deleted_at').nullable();
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${FORMS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
