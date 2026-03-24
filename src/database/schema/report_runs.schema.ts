import DB from '../db';

export const REPORT_RUNS_TABLE = 'report_runs';

// Append-only execution log — no updated_at trigger needed
export const seed = async (dropFirst = false) => {
  try {
    if (dropFirst) {
      console.log('Dropping Tables');
      await DB.schema.dropTable(REPORT_RUNS_TABLE);
      console.log('Dropped Tables');
    }
    console.log('Seeding Tables');
    await DB.schema.createTable(REPORT_RUNS_TABLE, (table) => {
      table.increments('id').primary();
      table.integer('report_id').unsigned().notNullable().references('id').inTable('reports').onDelete('CASCADE');
      table.timestamp('executed_at').defaultTo(DB.fn.now());
      table.string('status', 50).notNullable().defaultTo('pending'); // pending, running, completed, failed
      table.jsonb('result_snapshot_json').nullable();
      table.integer('row_count').defaultTo(0);
      table.integer('execution_time_ms').nullable();
      table.text('error_message').nullable();
      table.integer('executed_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL');
      table.timestamp('created_at').defaultTo(DB.fn.now());

      // Indexes
      table.index('report_id');
      table.index('status');
      table.index('executed_at');
    });
    console.log('Finished Seeding Tables');
  } catch (error) {
    console.log(error);
  }
};
