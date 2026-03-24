import db from './database/db';
import { PeopleService } from './services/people.service';

const peopleService = new PeopleService();

async function testUpdate() {
  const email = 'anujavhad39@gmail.com'; // Use the email from previous successful test
  
  try {
    console.log(`--- Testing update for ${email} ---`);
    
    // 1. Fetch current profile
    const before = await peopleService.getPersonProfile(email);
    console.log('Current classification:', before.profile.primary_classification);
    console.log('Current degree:', before.profile.degree);

    // 2. Perform update
    console.log('Updating profile...');
    await peopleService.updatePersonProfile(email, {
      primary_classification: 'Test Student',
      degree: 'Master of AI',
      industry: 'Technology',
      job_title: 'AI Researcher',
      university: 'Antigravity University',
      event_comms: false,
      newsletters: true
    });

    // 3. Verify update
    const after = await peopleService.getPersonProfile(email);
    console.log('--- Verification ---');
    console.log('New classification:', after.profile.primary_classification);
    console.log('New degree:', after.profile.degree);
    console.log('New job title:', after.profile.job_title);
    console.log('Event Comms (extracted from JSON):', after.profile.event_comms);

    if (after.profile.primary_classification === 'Test Student' && after.profile.degree === 'Master of AI') {
      console.log('SUCCESS: Profile updated correctly in physical columns!');
    } else {
      console.log('FAILURE: Profile not updated as expected.');
    }

  } catch (error) {
    console.error('Update test failed:', error);
  } finally {
    await db.destroy();
  }
}

testUpdate();
