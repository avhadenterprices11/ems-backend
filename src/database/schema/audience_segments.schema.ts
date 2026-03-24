import DB from '../db';

export const AUDIENCE_SEGMENTS_TABLE = 'audience_segments';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(AUDIENCE_SEGMENTS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(AUDIENCE_SEGMENTS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('event_id').unsigned().nullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('name', 255).notNullable();
      table.text('description').nullable();
      table.jsonb('rules_json').notNullable().defaultTo('[]');
      table.enu('match_type', ['ALL', 'ANY']).notNullable().defaultTo('ALL');
      table.integer('member_count').defaultTo(0);
      table.timestamp('last_evaluated_at').nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index('event_id');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${AUDIENCE_SEGMENTS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
