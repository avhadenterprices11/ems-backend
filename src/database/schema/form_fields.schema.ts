import DB from '../db';
import { FORMS_TABLE } from './forms.schema';

export const FORM_FIELDS_TABLE = 'form_fields';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTableIfExists(FORM_FIELDS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(FORM_FIELDS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('form_id').unsigned().notNullable().references('id').inTable(FORMS_TABLE).onDelete('CASCADE');
      table.string('type').notNullable();
      table.string('label').notNullable();
      table.boolean('required').defaultTo(false);
      table.string('placeholder').nullable();
      table.jsonb('validation_rules').nullable();
      table.boolean('is_pii').defaultTo(false);
      table.jsonb('editable_by').nullable();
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
      ON ${FORM_FIELDS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
