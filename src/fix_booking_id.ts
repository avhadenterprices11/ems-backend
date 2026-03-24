import db from './database/db';

async function run() {
  try {
    console.log('Altering issued_tickets table...');
    await db.schema.alterTable('issued_tickets', (table) => {
      table.bigInteger('booking_id').nullable().alter();
    });
    console.log('Successfully made booking_id nullable!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

run();
