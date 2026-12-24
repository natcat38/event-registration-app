import { DatabaseError, Sequelize } from 'sequelize';
import { config } from '../config';
import { logger } from '../utils/logger';

// Everything is stored in UTC, whatever timezone the server runs in.
export const sequelize = new Sequelize(config.db.name, config.db.user, config.db.password, {
  host: config.db.host,
  port: config.db.port,
  dialect: 'mysql',
  timezone: '+00:00',
  logging: false,
  dialectOptions: { allowPublicKeyRetrieval: config.db.allowPublicKeyRetrieval },
});

// InnoDB may pick this transaction as a deadlock victim and roll it all back, so running it once more is safe.
export async function withDeadlockRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isDeadlock(err)) {
      logger.warn('Deadlock detected, retrying the transaction once');
      return await fn();
    }
    throw err;
  }
}

function isDeadlock(err: unknown): boolean {
  if (!(err instanceof DatabaseError)) return false;
  return (err.original as { code?: string } | undefined)?.code === 'ER_LOCK_DEADLOCK';
}
