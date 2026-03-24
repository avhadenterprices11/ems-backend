import DB from '../db';

export const TAGS_TABLE = 'tags';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(TAGS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(TAGS_TABLE, (table) => {
      table.increments('id').primary();
      table.string('name').notNullable();
      table.string('slug').unique().notNullable();
      table.string('color').nullable();
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.timestamp('deleted_at').nullable();
    });

    // Seed default tags
    await DB(TAGS_TABLE).insert([
      { name: 'Technology', slug: 'technology', color: '#3B82F6', is_active: true },
      { name: 'Business', slug: 'business', color: '#10B981', is_active: true },
      { name: 'Innovation', slug: 'innovation', color: '#8B5CF6', is_active: true },
      { name: 'Networking', slug: 'networking', color: '#F59E0B', is_active: true },
      { name: 'Startup', slug: 'startup', color: '#EC4899', is_active: true },
      { name: 'AI', slug: 'ai', color: '#6366F1', is_active: true },
      { name: 'Design', slug: 'design', color: '#14B8A6', is_active: true },
    ]);

    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${TAGS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
