import DB from '../db';

export const EVENT_CAMPAIGNS_TABLE = 'event_campaigns';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EVENT_CAMPAIGNS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EVENT_CAMPAIGNS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('event_id').unsigned().nullable().references('id').inTable('events').onDelete('CASCADE');
      table.string('name', 255).notNullable();
      table.enu('channel', ['email', 'sms']).notNullable().defaultTo('email');
      table.enu('campaign_type', ['one-time', 'trigger-based']).notNullable().defaultTo('one-time');
      table.enu('status', ['draft', 'scheduled', 'sending', 'sent', 'paused', 'failed']).notNullable().defaultTo('draft');
      table.integer('template_id').unsigned().nullable().references('id').inTable('event_message_templates').onDelete('SET NULL');
      table.string('subject', 500).nullable(); // For email campaigns
      table.text('content').nullable();
      table.string('sender', 255).nullable();
      table.jsonb('audience_rule').nullable(); // Saved filter/segment reference
      table.timestamp('scheduled_at').nullable();
      table.timestamp('sent_at').nullable();
      table.integer('total_recipients').defaultTo(0);
      table.integer('sent_count').defaultTo(0);
      table.integer('delivered_count').defaultTo(0);
      table.integer('open_count').defaultTo(0);
      table.integer('click_count').defaultTo(0);
      table.integer('bounce_count').defaultTo(0);
      table.integer('unsubscribe_count').defaultTo(0);
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index('event_id');
      table.index('status');
      table.index('channel');
      table.index('scheduled_at');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${EVENT_CAMPAIGNS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
