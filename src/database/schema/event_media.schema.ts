import DB from '../db';

export const EVENT_MEDIA_TABLE = 'event_media';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_MEDIA_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_MEDIA_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('event_id').unsigned().notNullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('file_key').notNullable();
      table.string('url').notNullable();
      table.string('file_type').notNullable(); // image, video
      table.string('media_type').notNullable(); // banner, gallery, promo_video
      table.integer('size').nullable();
      table.string('original_name').nullable();
      table.integer('sort_order').defaultTo(0);
      table.timestamp('created_at').defaultTo(DB.fn.now());
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
