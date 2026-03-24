import knex from 'knex';
import dotenv from 'dotenv';
dotenv.config();

const awsConf = {
  client: 'pg',
  connection: {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    port: 5432,
  },
  searchPath: 'public',
};

const DB = knex(awsConf);
export default DB;

// Table Names
import { USERS_TABLE } from './users.schema';
import { EVENTS_TABLE } from './events.schema';
import { SAVED_VIEWS_TABLE } from './saved_views.schema';
import { EVENT_REGISTRATIONS_TABLE } from './event_registrations.schema';
import { TICKETS_TABLE } from './tickets.schema';
import { TICKET_SALES_TABLE } from './ticket_sales.schema';
import { EVENT_ANALYTICS_EVENTS_TABLE } from './event_analytics_events.schema';
import { REFUNDS_TABLE } from './refunds.schema';
import { EVENT_ACTIVITY_LOGS_TABLE } from './event_activity_logs.schema';
import { EVENT_ADDONS_TABLE } from './event_addons.schema';
import { PROMO_CODES_TABLE } from './promo_codes.schema';
import { EVENT_SETTINGS_TABLE } from './event_settings.schema';
import { EVENT_ATTENDEES_TABLE } from './event_attendees.schema';
import { EVENT_CHECKIN_LOGS_TABLE } from './event_checkin_logs.schema';
import { EVENT_CHECKIN_DEVICES_TABLE } from './event_checkin_devices.schema';
import { EVENT_MESSAGE_TEMPLATES_TABLE } from './event_message_templates.schema';
import { EVENT_CAMPAIGNS_TABLE } from './event_campaigns.schema';
import { CAMPAIGN_RECIPIENTS_TABLE } from './campaign_recipients.schema';
import { AUDIENCE_SEGMENTS_TABLE } from './audience_segments.schema';
import { AUDIENCE_SEGMENT_MEMBERS_TABLE } from './audience_segment_members.schema';
import { COMMUNICATION_SETTINGS_TABLE } from './communication_settings.schema';
import { REPORTS_TABLE } from './reports.schema';
import { REPORT_FIELDS_TABLE } from './report_fields.schema';
import { REPORT_FILTERS_TABLE } from './report_filters.schema';
import { REPORT_RUNS_TABLE } from './report_runs.schema';
import { CATEGORIES_TABLE } from './categories.schema';
import { TAGS_TABLE } from './tags.schema';
import { EVENT_TAGS_TABLE } from './event_tags.schema';
import { EVENT_COHOSTS_TABLE } from './event_cohosts.schema';
import { EVENT_MEDIA_TABLE } from './event_media.schema';
import { EVENT_BRANDING_TABLE } from './event_branding.schema';
import { PAYMENT_TAX_SETTINGS_TABLE } from './payment_tax_settings.schema';
import { BADGE_DESIGNS_TABLE } from './badge_designs.schema';
import { BOOKINGS_TABLE } from './bookings.schema';
import { BOOKING_ITEMS_TABLE } from './booking_items.schema';
import { ISSUED_TICKETS_TABLE } from './issued_tickets.schema';
import { INTEGRATION_CONFIGS_TABLE } from './integration_configs.schema';
import { PRIVACY_SETTINGS_TABLE } from './privacy_settings.schema';
import { EMAIL_TEMPLATES_TABLE } from './email_templates.schema';
import { FORMS_TABLE } from './forms.schema';
import { FORM_FIELDS_TABLE } from './form_fields.schema';
import { WORKFLOW_STAGES_TABLE } from './workflow_stages.schema';

export const T = {
  USERS_TABLE,
  EVENTS_TABLE,
  SAVED_VIEWS_TABLE,
  EVENT_REGISTRATIONS_TABLE,
  TICKETS_TABLE,
  TICKET_SALES_TABLE,
  EVENT_ANALYTICS_EVENTS_TABLE,
  REFUNDS_TABLE,
  EVENT_ACTIVITY_LOGS_TABLE,
  EVENT_ADDONS_TABLE,
  PROMO_CODES_TABLE,
  EVENT_SETTINGS_TABLE,
  EVENT_ATTENDEES_TABLE,
  EVENT_CHECKIN_LOGS_TABLE,
  EVENT_CHECKIN_DEVICES_TABLE,
  EVENT_MESSAGE_TEMPLATES_TABLE,
  EVENT_CAMPAIGNS_TABLE,
  CAMPAIGN_RECIPIENTS_TABLE,
  AUDIENCE_SEGMENTS_TABLE,
  AUDIENCE_SEGMENT_MEMBERS_TABLE,
  COMMUNICATION_SETTINGS_TABLE,
  REPORTS_TABLE,
  REPORT_FIELDS_TABLE,
  REPORT_FILTERS_TABLE,
  REPORT_RUNS_TABLE,
  CATEGORIES_TABLE,
  TAGS_TABLE,
  EVENT_TAGS_TABLE,
  EVENT_COHOSTS_TABLE,
  EVENT_MEDIA_TABLE,
  EVENT_BRANDING_TABLE,
  PAYMENT_TAX_SETTINGS_TABLE,
  BADGE_DESIGNS_TABLE,
  BOOKINGS_TABLE,
  BOOKING_ITEMS_TABLE,
  ISSUED_TICKETS_TABLE,
  INTEGRATION_CONFIGS_TABLE,
  PRIVACY_SETTINGS_TABLE,
  EMAIL_TEMPLATES_TABLE,
  FORMS_TABLE,
  FORM_FIELDS_TABLE,
  WORKFLOW_STAGES_TABLE,
};

// Creates the procedure that is then added as a trigger to every table
// Only needs to be run once on each postgres schema
export const createProcedure = async () => {
  await DB.raw(`
    CREATE OR REPLACE FUNCTION update_timestamp() RETURNS TRIGGER
    LANGUAGE plpgsql
    AS
    $$
    BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
    END;
    $$;
  `);
};
