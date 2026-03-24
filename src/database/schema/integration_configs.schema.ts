import DB from '../db';

export const INTEGRATION_CONFIGS_TABLE = 'integration_configs';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(INTEGRATION_CONFIGS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(INTEGRATION_CONFIGS_TABLE, (table) => {
      table.bigIncrements('id').primary();

      // event_id is nullable — NULL means global default, otherwise event-specific
      table.integer('event_id').nullable().references('id').inTable('events').onDelete('CASCADE');

      // Integration type: email, sms, maps, webhook, etc.
      table.string('integration_type').notNullable();

      // Provider: sendgrid, smtp, twilio, messagebird, google_maps, etc.
      table.string('provider').notNullable();
      table.boolean('is_enabled').defaultTo(false);
      table.jsonb('config').defaultTo('{}');

      // Connection status
      table.string('status').defaultTo('not_configured'); // not_configured, connected, error
      table.string('status_message').nullable();
      table.timestamp('last_tested_at').nullable();

      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // One config per integration type per event (or global)
      table.unique(['event_id', 'integration_type']);
    });

    // Partial index for faster lookups (only non-deleted records)
    await DB.raw(`
      CREATE INDEX idx_integration_configs_lookup
      ON ${INTEGRATION_CONFIGS_TABLE} (integration_type, event_id)
      WHERE is_deleted = false
    `);

    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${INTEGRATION_CONFIGS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
