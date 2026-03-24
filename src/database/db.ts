// backend/src/database/db.ts
import knex, { Knex } from 'knex';
import config from './knexfile';

const db: Knex = knex(config);
export default db;

// Shared trigger procedure — run once before any table seeds
export const createProcedure = async () => {
    await db.raw(`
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