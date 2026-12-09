import { createApp } from '../app/create-app.js';
import { parseEnv } from '../shared/config/env.js';
import { createPostgresHealthCheck } from '../shared/database/health.js';
import { createLogger } from '../shared/logging/logger.js';

function bootstrap(): void {
  const env = parseEnv(process.env);
  const logger = createLogger(env.LOG_LEVEL, env.NODE_ENV);
  const dbHealth = createPostgresHealthCheck(env.DATABASE_URL);

  const app = createApp({
    logger,
    checkDatabase: dbHealth.check,
  });

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'labcontrol_server_started');
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'labcontrol_server_stopping');
    server.close(async () => {
      await dbHealth.close();
      logger.info('labcontrol_server_stopped');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

bootstrap();
