import DB from '../db';

export const CATEGORIES_TABLE = 'categories';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(CATEGORIES_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(CATEGORIES_TABLE, (table) => {
      table.increments('id').primary();
      table.string('name').notNullable();
      table.string('slug').unique().notNullable();
      table.text('description').nullable();
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.timestamp('deleted_at').nullable();
    });

    // Seed default categories
    await DB(CATEGORIES_TABLE).insert([
      { name: 'Conference', slug: 'conference', is_active: true },
      { name: 'Workshop', slug: 'workshop', is_active: true },
      { name: 'Meetup', slug: 'meetup', is_active: true },
      { name: 'Awards', slug: 'awards', is_active: true },
      { name: 'Webinar', slug: 'webinar', is_active: true },
      { name: 'Networking', slug: 'networking', is_active: true },
      { name: 'Training', slug: 'training', is_active: true },
      { name: 'Seminar', slug: 'seminar', is_active: true },
    ]);

    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${CATEGORIES_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
