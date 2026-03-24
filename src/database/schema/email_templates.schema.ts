import DB from '../db';

export const EMAIL_TEMPLATES_TABLE = 'email_templates';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(EMAIL_TEMPLATES_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(EMAIL_TEMPLATES_TABLE, (table) => {
      table.bigIncrements('id').primary();

      // event_id is nullable — NULL means global default, otherwise event-specific
      table.integer('event_id').nullable().references('id').inTable('events').onDelete('CASCADE');

      // Scenario: registration_complete, payment_successful, event_reminder,
      //           event_cancelled, post_event_followup
      table.string('scenario', 50).notNullable();

      table.boolean('is_enabled').defaultTo(true);

      // Whether this record overrides the global template
      table.boolean('has_override').defaultTo(false);

      // Template content (used when has_override = true)
      table.string('subject', 500).nullable();
      table.text('body').nullable();

      // Send timing
      table.string('send_timing', 20).defaultTo('immediate'); // immediate, scheduled
      table.integer('schedule_offset').nullable();            // e.g. 24
      table.string('schedule_unit', 20).nullable();           // minutes, hours, days

      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.boolean('is_deleted').defaultTo(false);

      // One template per scenario per event (or one global per scenario)
      table.unique(['event_id', 'scenario']);
    });

    // Partial index for faster lookups
    await DB.raw(`
      CREATE INDEX idx_email_templates_event_scenario
      ON ${EMAIL_TEMPLATES_TABLE} (event_id, scenario)
      WHERE is_deleted = false
    `);

    // Insert global default templates
    await DB(EMAIL_TEMPLATES_TABLE).insert([
      {
        event_id: null,
        scenario: 'registration_complete',
        is_enabled: true,
        has_override: true,
        subject: 'Registration Confirmed - {{event_name}}',
        body: `Hi {{attendee_name}},\n\nThank you for registering for {{event_name}}!\n\nEvent Details:\nDate: {{event_date}}\nTime: {{event_time}}\nLocation: {{venue_name}}\n\nYour confirmation number is: {{confirmation_number}}\n\nBest regards,\n{{organizer_name}}`,
        send_timing: 'immediate',
      },
      {
        event_id: null,
        scenario: 'payment_successful',
        is_enabled: true,
        has_override: true,
        subject: 'Payment Received - {{event_name}}',
        body: `Hi {{attendee_name}},\n\nYour payment has been successfully processed.\n\nPayment Details:\nAmount: {{payment_amount}}\nTransaction ID: {{transaction_id}}\nEvent: {{event_name}}\n\nYour tickets will be sent separately.\n\nBest regards,\n{{organizer_name}}`,
        send_timing: 'immediate',
      },
      {
        event_id: null,
        scenario: 'event_reminder',
        is_enabled: true,
        has_override: true,
        subject: 'Reminder: {{event_name}} is Coming Up!',
        body: `Hi {{attendee_name}},\n\nThis is a reminder that {{event_name}} is happening soon!\n\nDate: {{event_date}}\nTime: {{event_time}}\nLocation: {{venue_name}}\n\nDon't forget to bring your confirmation number: {{confirmation_number}}\n\nSee you there!\n{{organizer_name}}`,
        send_timing: 'scheduled',
        schedule_offset: 24,
        schedule_unit: 'hours',
      },
      {
        event_id: null,
        scenario: 'event_cancelled',
        is_enabled: false,
        has_override: true,
        subject: 'Event Cancelled: {{event_name}}',
        body: `Hi {{attendee_name}},\n\nWe regret to inform you that {{event_name}} has been cancelled.\n\nIf you have paid for tickets, refunds will be processed within 5-7 business days.\n\nWe apologize for any inconvenience caused.\n\nBest regards,\n{{organizer_name}}`,
        send_timing: 'immediate',
      },
      {
        event_id: null,
        scenario: 'post_event_followup',
        is_enabled: false,
        has_override: true,
        subject: 'Thank You for Attending {{event_name}}',
        body: `Hi {{attendee_name}},\n\nThank you for attending {{event_name}}!\n\nWe hope you had a great experience. Your feedback is important to us.\n\nWe look forward to seeing you at our future events.\n\nBest regards,\n{{organizer_name}}`,
        send_timing: 'scheduled',
        schedule_offset: 24,
        schedule_unit: 'hours',
      },
    ]);

    console.log('Finished Seeding Tables');
    console.log('Creating Triggers');
    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${EMAIL_TEMPLATES_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);
    console.log('Finished Creating Triggers');
  } catch (error) {
    console.log(error);
  }
};
