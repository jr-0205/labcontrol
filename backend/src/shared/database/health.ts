import { Pool } from 'pg';

export type DatabaseHealthCheck = () => Promise<boolean>;

export function createPostgresHealthCheck(databaseUrl: string): {
  check: DatabaseHealthCheck;
  close: () => Promise<void>;
} {
  const pool = new Pool({
    connectionString: databaseUrl,
    max: 3,
    connectionTimeoutMillis: 2500,
    idleTimeoutMillis: 10000,
  });

  return {
    check: async () => {
      try {
        await pool.query('SELECT 1');
        return true;
      } catch {
        return false;
      }
    },
    close: async () => {
      await pool.end();
    },
  };
}
