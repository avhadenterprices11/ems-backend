import db from './src/database/db';
import { UnifiedTicketService } from './src/services/unified-ticket.service';

async function run() {
  const service = new UnifiedTicketService();
  const tickets = await db('issued_tickets');
  console.log(`Regenerating visuals for ${tickets.length} tickets...`);
  for (const ticket of tickets) {
    try {
      await service.generateTicketVisual(ticket.id);
      console.log(`Generated visual for ticket ${ticket.id}`);
    } catch (e) {
      console.error(`Error for ticket ${ticket.id}:`, e);
    }
  }
  console.log('Regeneration complete.');
  process.exit(0);
}

run().catch(console.error);
