import DB from '../db';

export const PAYMENT_TAX_SETTINGS_TABLE = 'payment_tax_settings';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(PAYMENT_TAX_SETTINGS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(PAYMENT_TAX_SETTINGS_TABLE, (table) => {
      table.increments('id').primary();

      // event_id is nullable — NULL means global default, otherwise event-specific
      table.integer('event_id').unsigned().nullable();
      table.foreign('event_id').references('events.id').onDelete('CASCADE');

      // Currency
      table.string('currency', 3).defaultTo('USD');

      // Payment Methods
      table.boolean('stripe_enabled').defaultTo(true);
      table.boolean('razorpay_enabled').defaultTo(false);
      table.boolean('offline_enabled').defaultTo(true);

      // Tax Configuration
      table.boolean('tax_enabled').defaultTo(false);
      table.string('tax_name', 50).defaultTo('VAT');
      table.decimal('tax_percentage', 5, 2).defaultTo(0);

      // Invoice Details
      table.string('legal_entity_name', 255).nullable();
      table.text('billing_address').nullable();
      table.string('tax_id', 100).nullable();

      // Audit fields
      table.string('updated_by').nullable();
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());

      // One record per event (or one global with event_id = null)
      table.unique(['event_id']);
    });

    // Insert global default settings (event_id = null)
    await DB(PAYMENT_TAX_SETTINGS_TABLE).insert({
      event_id: null,
      currency: 'USD',
      stripe_enabled: true,
      razorpay_enabled: false,
      offline_enabled: true,
      tax_enabled: false,
      tax_name: 'VAT',
      tax_percentage: 0,
      legal_entity_name: null,
      billing_address: null,
      tax_id: null,
    });

    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${PAYMENT_TAX_SETTINGS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
