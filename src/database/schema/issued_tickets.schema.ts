import DB from '../db';

export const ISSUED_TICKETS_TABLE = 'issued_tickets';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(ISSUED_TICKETS_TABLE);
      console.log('Dropped Tables');
    }

    console.log('Seeding Tables');

    await DB.schema.createTable(ISSUED_TICKETS_TABLE, (table) => {
      table.bigIncrements('id').primary();

      // Ticket identifiers
      table.string('ticket_number').notNullable().unique();
      table.string('unique_code', 6).notNullable().unique();

      // Relations
      table.bigInteger('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE');

      table.integer('event_id')
        .notNullable()
        .references('id')
        .inTable('events')
        .onDelete('CASCADE');

      table.bigInteger('booking_id')
        .nullable()
        .references('id')
        .inTable('bookings')
        .onDelete('SET NULL');

      table.bigInteger('registration_id')
        .nullable()
        .references('id')
        .inTable('event_registrations')
        .onDelete('SET NULL');

      table.bigInteger('ticket_type_id')
        .nullable()
        .references('id')
        .inTable('tickets')
        .onDelete('SET NULL');

      // Ticket Holder (attendee)
      table.string('holder_name').notNullable();
      table.string('holder_email').nullable();
      table.string('holder_phone').nullable();
      table.string('holder_company').nullable();
      table.string('holder_job_title').nullable();

      // QR Code
      table.string('qr_payload').notNullable();
      table.string('qr_image_url').nullable();

      // Badge design
      table.bigInteger('badge_design_id')
        .nullable()
        .references('id')
        .inTable('badge_designs')
        .onDelete('SET NULL');

      // Status
      table.string('status').defaultTo('valid');
      table.boolean('is_checked_in').defaultTo(false);
      table.timestamp('checked_in_at').nullable();
      table.string('checkin_method').nullable();
      table.string('checkin_location').nullable();
      table.bigInteger('checkin_device_id').nullable();

      // Pricing
      table.decimal('unit_price', 12, 2).nullable();
      table.decimal('total_price', 12, 2).nullable();
      table.string('currency', 3).defaultTo('USD');
      table.integer('quantity').defaultTo(1);

      // Payment
      table.string('payment_status', 50).defaultTo('pending');
      table.string('payment_method', 100).nullable();
      table.string('payment_reference', 255).nullable();
      table.string('order_reference', 255).nullable();

      // Notes
      table.text('notes').nullable();

      // Expiry & transfer
      table.timestamp('expires_at').nullable();
      table.boolean('is_transferable').defaultTo(false);
      table.bigInteger('transferred_from_id').nullable();
      table.timestamp('transferred_at').nullable();

      // Group tickets
      table.boolean('is_group_ticket').defaultTo(false);
      table.integer('entries_used').defaultTo(0);

      // Metadata
      table.jsonb('metadata').nullable();

      // Timestamps
      table.timestamp('issued_at').defaultTo(DB.fn.now());
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // Indexes
      table.index(['user_id']);
      table.index(['event_id']);
      table.index(['booking_id']);
      table.index(['registration_id']);
      table.index(['ticket_type_id']);
      table.index(['unique_code']);
      table.index(['qr_payload']);
      table.index(['holder_email']);
      table.index(['status']);
      table.index(['is_checked_in']);
      table.index(['payment_status']);
    });

    console.log('Finished Seeding Tables');

    console.log('Creating Triggers');

    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${ISSUED_TICKETS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);

    console.log('Finished Creating Triggers');

  } catch (error) {
    console.log(error);
  }
};