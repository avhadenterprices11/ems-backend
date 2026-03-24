import DB from '../db';

export const USERS_TABLE = 'users';

export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(USERS_TABLE);
      console.log('Dropped Tables');
    }

    console.log('Seeding Tables');

    await DB.schema.createTable(USERS_TABLE, (table) => {
      table.bigIncrements('id').primary();

      // Identity
      table.string('first_name').nullable();
      table.string('last_name').nullable();
      table.string('email').unique().notNullable();
      table.string('phone').nullable();
      table.string('profile_photo').nullable();

      // Authentication
      table.string('password_hash').notNullable();
      table.string('role').defaultTo('user');

      // Professional
      table.string('organization').nullable();
      table.string('job_title').nullable();
      table.string('industry').nullable();
      table.integer('years_experience').nullable();
      table.string('linkedin_url').nullable();
      table.string('website_url').nullable();

      // Education
      table.string('university').nullable();
      table.string('degree').nullable();
      table.string('field_of_study').nullable();
      table.integer('graduation_year').nullable();
      table.string('study_country').nullable();

      // Governance
      table.string('record_status').defaultTo('active');
      table.string('public_visibility').defaultTo('internal');
      table.boolean('show_on_website').defaultTo(false);
      table.boolean('allow_speaker_listing').defaultTo(false);
      table.boolean('allow_profile_in_emails').defaultTo(false);

      // Communication
      table.boolean('event_comms').defaultTo(true);
      table.boolean('awards_comms').defaultTo(true);
      table.boolean('newsletters').defaultTo(true);

      // Classification
      table.string('primary_classification').nullable();
      table.jsonb('secondary_roles').nullable();

      // Metadata
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').defaultTo(DB.fn.now());
      table.timestamp('updated_at').defaultTo(DB.fn.now());
      table.timestamp('deleted_at').nullable();
    });

    console.log('Finished Seeding Tables');

    console.log('Creating Triggers');

    await DB.raw(`
      CREATE TRIGGER update_timestamp
      BEFORE UPDATE
      ON ${USERS_TABLE}
      FOR EACH ROW
      EXECUTE PROCEDURE update_timestamp();
    `);

    console.log('Finished Creating Triggers');

  } catch (error) {
    console.log(error);
  }
};