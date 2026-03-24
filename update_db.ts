import db from './src/database/db';

async function run() {
  const designs = await db('badge_designs');
  for (const design of designs) {
    const config = typeof design.design_config === 'string' ? JSON.parse(design.design_config) : design.design_config;
    if (!config.visible_fields) config.visible_fields = [];
    if (!config.visible_fields.includes('unique_code')) {
      config.visible_fields.push('unique_code');
      await db('badge_designs').where('id', design.id).update({
        design_config: JSON.stringify(config)
      });
      console.log(`Updated design ${design.id}`);
    }
  }
  console.log('Update complete.');
  process.exit(0);
}

run().catch(console.error);
