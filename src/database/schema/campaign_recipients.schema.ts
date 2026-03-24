import DB from '../db';

export const CAMPAIGN_RECIPIENTS_TABLE = 'campaign_recipients';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(CAMPAIGN_RECIPIENTS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(CAMPAIGN_RECIPIENTS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('campaign_id').unsigned().notNullable().references('id').inTable('event_campaigns').onDelete('CASCADE');
      // FK to issued_tickets (final schema per migration 20260314)
      table.bigInteger('issued_ticket_id').nullable().references('id').inTable('issued_tickets').onDelete('SET NULL');
      table.string('recipient_email', 255).nullable();
      table.string('recipient_phone', 50).nullable();
      table.string('recipient_name', 255).nullable();
      table.enu('status', ['pending', 'sent', 'delivered', 'opened', 'clicked', 'bounced', 'failed', 'unsubscribed']).defaultTo('pending');
      table.timestamp('sent_at').nullable();
      table.timestamp('delivered_at').nullable();
      table.timestamp('opened_at').nullable();
      table.timestamp('clicked_at').nullable();
      table.string('error_message', 500).nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());

      // Indexes
      table.index('campaign_id');
      table.index('issued_ticket_id');
      table.index('status');
      table.index('recipient_email');
    });
    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${CAMPAIGN_RECIPIENTS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
