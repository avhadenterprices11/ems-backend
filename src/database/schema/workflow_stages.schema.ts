import DB from '../db';
import { FORMS_TABLE } from './forms.schema';

export const WORKFLOW_STAGES_TABLE = 'workflow_stages';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTableIfExists(WORKFLOW_STAGES_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(WORKFLOW_STAGES_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('form_id').unsigned().notNullable().references('id').inTable(FORMS_TABLE).onDelete('CASCADE');
      table.string('name').notNullable();
      table.jsonb('roles').nullable();
      table.boolean('approval_required').defaultTo(false);
      table.integer('order').defaultTo(0);
      
      // Timestamps
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${WORKFLOW_STAGES_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
