import winston from 'winston';
import { config } from '../config';

const EMAIL = /[^\s"'<>()/\\=,;:]{1,64}(?:@|%40)[^\s"'<>()/\\=,;:]+/gi;

// Sees every string before it is serialised: the message, metadata at any depth and error stacks. Masking the
// finished JSON instead would cut escapes such as \n in half.
const maskEmails = (_key: string, value: unknown) =>
  typeof value === 'string' ? value.replace(EMAIL, '[email]') : value;

export const logger = winston.createLogger({
  level: 'info',
  silent: config.isTest,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json({ replacer: maskEmails }),
  ),
  transports: [new winston.transports.Console()],
});
