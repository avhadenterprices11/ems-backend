import DB from '../db';

export const PRIVACY_SETTINGS_TABLE = 'privacy_settings';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(PRIVACY_SETTINGS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(PRIVACY_SETTINGS_TABLE, (table) => {
      table.bigIncrements('id').primary();

      // event_id is nullable — NULL means global default, otherwise event-specific
      table.integer('event_id').nullable().references('id').inTable('events').onDelete('CASCADE');

      // GDPR Compliance
      table.boolean('gdpr_consent_enabled').defaultTo(false);
      table.string('privacy_policy_url', 500).nullable();
      table.text('custom_consent_text').nullable();

      // Data Retention — values: '90', '180', '365', 'forever'
      table.string('data_retention_days').defaultTo('365');

      // Data Processing Agreement
      table.boolean('dpa_signed').defaultTo(false);
      table.timestamp('dpa_signed_at').nullable();

      // Cookie consent
      table.boolean('cookie_consent_enabled').defaultTo(false);

      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // One record per event (or one global with event_id = null)
      table.unique(['event_id']);
    });

    // Partial index for faster lookups
    await DB.raw(`
      CREATE INDEX idx_privacy_settings_event
      ON ${PRIVACY_SETTINGS_TABLE} (event_id)
      WHERE is_deleted = false
    `);

    // Insert global default
    await DB(PRIVACY_SETTINGS_TABLE).insert({
      event_id: null,
      gdpr_consent_enabled: false,
      privacy_policy_url: null,
      data_retention_days: '365',
      dpa_signed: false,
      cookie_consent_enabled: false,
    });

    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${PRIVACY_SETTINGS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
