/**
 * Master Seed Runner
 * Runs all table seeds in dependency-safe order.
 * Usage:
 *   npx ts-node run-all-seeds.ts           → create all tables
 *   npx ts-node run-all-seeds.ts --drop    → drop & recreate all tables
 */

import DB, { createProcedure } from '../db';

// ── Individual seed imports ──────────────────────────────────────────────────
import { seed as seedUsers } from './users.schema';
import { seed as seedCategories } from './categories.schema';
import { seed as seedTags } from './tags.schema';
import { seed as seedEvents } from './events.schema';
import { seed as seedSavedViews } from './saved_views.schema';
import { seed as seedEventSettings } from './event_settings.schema';
import { seed as seedEventBranding } from './event_branding.schema';
import { seed as seedEventMedia } from './event_media.schema';
import { seed as seedEventTags } from './event_tags.schema';
import { seed as seedEventCohosts } from './event_cohosts.schema';
import { seed as seedBadgeDesigns } from './badge_designs.schema';
import { seed as seedTickets } from './tickets.schema';
import { seed as seedEventAddons } from './event_addons.schema';
import { seed as seedPromoCodes } from './promo_codes.schema';
import { seed as seedPaymentTaxSettings } from './payment_tax_settings.schema';
import { seed as seedBookings } from './bookings.schema';
import { seed as seedBookingItems } from './booking_items.schema';
import { seed as seedEventRegistrations } from './event_registrations.schema';
import { seed as seedIssuedTickets } from './issued_tickets.schema';
import { seed as seedTicketSales } from './ticket_sales.schema';
import { seed as seedRefunds } from './refunds.schema';
import { seed as seedEventCheckinDevices } from './event_checkin_devices.schema';
import { seed as seedEventCheckinLogs } from './event_checkin_logs.schema';
import { seed as seedEventAttendees } from './event_attendees.schema';
import { seed as seedEventActivityLogs } from './event_activity_logs.schema';
import { seed as seedEventAnalyticsEvents } from './event_analytics_events.schema';
import { seed as seedEmailTemplates } from './email_templates.schema';
import { seed as seedEventMessageTemplates } from './event_message_templates.schema';
import { seed as seedEventCampaigns } from './event_campaigns.schema';
import { seed as seedCampaignRecipients } from './campaign_recipients.schema';
import { seed as seedAudienceSegments } from './audience_segments.schema';
import { seed as seedAudienceSegmentMembers } from './audience_segment_members.schema';
import { seed as seedCommunicationSettings } from './communication_settings.schema';
import { seed as seedReports } from './reports.schema';
import { seed as seedReportFields } from './report_fields.schema';
import { seed as seedReportFilters } from './report_filters.schema';
import { seed as seedReportRuns } from './report_runs.schema';
import { seed as seedPrivacySettings } from './privacy_settings.schema';
import { seed as seedIntegrationConfigs } from './integration_configs.schema';
import { seed as seedForms } from './forms.schema';
import { seed as seedFormFields } from './form_fields.schema';
import { seed as seedWorkflowStages } from './workflow_stages.schema';

// ── Helpers ──────────────────────────────────────────────────────────────────
const dropFirst = process.argv.includes('--drop');

const seeds = [
    { name: 'users', fn: seedUsers },
    { name: 'categories', fn: seedCategories },
    { name: 'tags', fn: seedTags },
    { name: 'events', fn: seedEvents },
    { name: 'saved_views', fn: seedSavedViews },
    { name: 'event_settings', fn: seedEventSettings },
    { name: 'event_branding', fn: seedEventBranding },
    { name: 'event_media', fn: seedEventMedia },
    { name: 'event_tags', fn: seedEventTags },
    { name: 'event_cohosts', fn: seedEventCohosts },
    { name: 'badge_designs', fn: seedBadgeDesigns },
    { name: 'tickets', fn: seedTickets },
    { name: 'event_addons', fn: seedEventAddons },
    { name: 'promo_codes', fn: seedPromoCodes },
    { name: 'payment_tax_settings', fn: seedPaymentTaxSettings },
    { name: 'email_templates', fn: seedEmailTemplates },
    { name: 'communication_settings', fn: seedCommunicationSettings },
    { name: 'integration_configs', fn: seedIntegrationConfigs },
    { name: 'privacy_settings', fn: seedPrivacySettings },
    { name: 'bookings', fn: seedBookings },
    { name: 'booking_items', fn: seedBookingItems },
    { name: 'event_registrations', fn: seedEventRegistrations },
    { name: 'issued_tickets', fn: seedIssuedTickets },
    { name: 'ticket_sales', fn: seedTicketSales },
    { name: 'refunds', fn: seedRefunds },
    { name: 'event_checkin_devices', fn: seedEventCheckinDevices },
    { name: 'event_checkin_logs', fn: seedEventCheckinLogs },
    { name: 'event_attendees', fn: seedEventAttendees },
    { name: 'event_activity_logs', fn: seedEventActivityLogs },
    { name: 'event_analytics_events', fn: seedEventAnalyticsEvents },
    { name: 'email_templates_2', fn: seedEmailTemplates }, // Redundant? No, kept as per original imports
    { name: 'event_message_templates', fn: seedEventMessageTemplates },
    { name: 'event_campaigns', fn: seedEventCampaigns },
    { name: 'campaign_recipients', fn: seedCampaignRecipients },
    { name: 'audience_segments', fn: seedAudienceSegments },
    { name: 'audience_segment_members', fn: seedAudienceSegmentMembers },
    { name: 'reports', fn: seedReports },
    { name: 'report_fields', fn: seedReportFields },
    { name: 'report_filters', fn: seedReportFilters },
    { name: 'report_runs', fn: seedReportRuns },
    { name: 'forms', fn: seedForms },
    { name: 'form_fields', fn: seedFormFields },
    { name: 'workflow_stages', fn: seedWorkflowStages },
];

// ── Main ─────────────────────────────────────────────────────────────────────
(async () => {
    console.log('=== Master Seed Runner ===');
    console.log(`Mode: ${dropFirst ? 'DROP + CREATE' : 'CREATE ONLY'}\n`);

    try {
        // 1. Drop in REVERSE order if requested
        if (dropFirst) {
            console.log('▶  Dropping all tables in reverse order...');
            for (let i = seeds.length - 1; i >= 0; i--) {
                const seed = seeds[i];
                try {
                    process.stdout.write(`   - Dropping ${seed.name}... `);
                    await seed.fn(true); // Drop phase
                    console.log('OK');
                } catch (err) {
                    console.log('FAILED (ignoring)');
                }
            }
            console.log('\n✅  Drop phase completed.\n');
        }

        // 2. Create Procedure
        console.log('▶  Creating update_timestamp procedure...');
        await createProcedure();

        // 3. Create/Seed in regular order
        for (const seed of seeds) {
            console.log(`▶  Seeding ${seed.name}...`);
            await seed.fn(false); // Create phase
        }

        console.log('\n✅  All tables created and seeded successfully!');
    } catch (err) {
        console.error('\n❌  Seed runner failed:', err);
        process.exit(1);
    }

    process.exit(0);
})();