import db from './database/db';

async function checkSchema() {
  try {
    const columns = await db('event_registrations').columnInfo();
    console.log('--- event_registrations columns ---');
    console.log(JSON.stringify(Object.keys(columns), null, 2));
  } catch (error) {
    console.error('Failed to get schema:', error);
  } finally {
    await db.destroy();
  }
}

checkSchema();
