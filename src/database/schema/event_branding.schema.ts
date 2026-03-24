import DB from '../db';

export const EVENT_BRANDING_TABLE = 'event_branding';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_BRANDING_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_BRANDING_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('event_id').unsigned().notNullable().unique();
      table.foreign('event_id').references('events.id').onDelete('CASCADE');

      // Logo URLs
      table.string('light_logo_url', 500).nullable();
      table.string('dark_logo_url', 500).nullable();
      table.string('cover_image_url', 500).nullable();

      // Colors (stored as hex)
      table.string('primary_color', 7).defaultTo('#0f172b');
      table.string('secondary_color', 7).defaultTo('#3b82f6');

      // Font
      table.string('font_family', 50).defaultTo('inter');

      // Audit fields
      table.string('updated_by').nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${EVENT_BRANDING_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
