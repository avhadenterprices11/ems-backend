import db from '../src/database/db';
import { AuthService } from '../src/services/auth.service';
import { PeopleService } from '../src/services/people.service';
import { TicketIssuanceService } from '../src/services/ticket-issuance.service';

async function runVerification() {
  console.log('🚀 Starting Schema Sync Verification...');

  const authService = new AuthService();
  const peopleService = new PeopleService();
  const ticketService = new TicketIssuanceService();

  const testEmail = `test-user-${Date.now()}@example.com`;
  
  try {
    // 1. Verify Users Table Columns
    console.log('\n--- Step 1: Checking Users Table Columns ---');
    const userColumns = await db('users').columnInfo();
    const expectedUserFields = ['first_name', 'last_name', 'phone', 'organization', 'job_title', 'university'];
    for (const field of expectedUserFields) {
      if (field in userColumns) {
        console.log(`✅ Field '${field}' exists in users table`);
      } else {
        console.error(`❌ Field '${field}' MISSING in users table`);
      }
    }

    // 2. Test User Creation with profile fields
    console.log('\n--- Step 2: Testing User Creation with profile fields ---');
    const newUser = await authService.createUser({
      email: testEmail,
      password_hash: 'testpass123',
      first_name: 'Test',
      last_name: 'Verification',
      role: 'user',
      primary_classification: 'Student'
    });
    console.log(`✅ User created with ID: ${newUser.id}`);

    // Update profile with more fields
    await peopleService.updatePersonProfile(testEmail, {
      organization: 'Test University',
      job_title: 'Tester',
      university: 'QA Institute',
      degree: 'Master of Verification',
      field_of_study: 'Software Quality',
      graduation_year: '2025',
      study_country: 'TestLand',
      industry: 'Tech',
      years_experience: '5',
      linkedin_url: 'https://linkedin.com/in/testuser',
      website_url: 'https://testuser.com',
      event_comms: true,
      awards_comms: false,
      newsletters: true,
      public_visibility: 'public',
      show_on_website: true
    });
    console.log('✅ Person profile updated with professional/education fields');

    // Verify profile retrieval
    const profileResult = await peopleService.getPersonProfile(testEmail);
    if (profileResult.profile.organization === 'Test University') {
      console.log('✅ Profile retrieval verified: Organization matches');
    } else {
      console.error('❌ Profile retrieval FAILED: Organization mismatch');
    }

    // 3. Verify Issued Tickets Table Columns
    console.log('\n--- Step 3: Checking Issued Tickets Table Columns ---');
    const ticketColumns = await db('issued_tickets').columnInfo();
    const expectedTicketFields = ['user_id', 'unit_price', 'total_price', 'payment_status', 'is_group_ticket', 'metadata'];
    for (const field of expectedTicketFields) {
      if (field in ticketColumns) {
        console.log(`✅ Field '${field}' exists in issued_tickets table`);
      } else {
        console.error(`❌ Field '${field}' MISSING in issued_tickets table`);
      }
    }

    // 4. Test Ticket Issuance for the user
    console.log('\n--- Step 4: Testing Ticket Issuance ---');
    // We need an event ID. Let's find one or use a dummy if we assume one exists.
    const event = await db('events').first();
    if (!event) {
        console.log('⚠️ No events found in DB, skipping ticket issuance test');
    } else {
        const ticket = await ticketService.issueTicket({
            event_id: event.id,
            user_id: newUser.id.toString(),
            holder_name: 'Test Verification',
            holder_email: testEmail,
            unit_price: 99.99,
            currency: 'USD',
            payment_status: 'paid',
            payment_method: 'credit_card',
            metadata: { source: 'verification_script' }
        });
        console.log(`✅ Ticket issued with ID: ${ticket.id}`);
        console.log(`✅ Ticket Number: ${ticket.ticket_number}`);
        console.log(`✅ User ID linked: ${ticket.user_id}`);
        
        if (ticket.user_id.toString() === newUser.id.toString()) {
            console.log('✅ Ticket user_id linkage verified');
        } else {
            console.error('❌ Ticket user_id linkage FAILED');
        }
    }

    console.log('\n✨ Verification Completed Successfully! ✨');

  } catch (error: any) {
    console.error('\n❌ Verification Failed with error:');
    console.error(error);
  } finally {
    await db.destroy();
  }
}

runVerification();
