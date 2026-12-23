import winston from 'winston';
import { config } from '../config';

// winston keeps the finished line, the text a transport writes, under this symbol.
const LINE = Symbol.for('message');
const EMAIL = /[^\s"'<>()/\\=,;:]{1,64}(?:@|%40)[^\s"'<>()/\\=,;:]+/gi;

// Runs last, so no email address reaches a log, whatever carried it: metadata, an error message or a URL path.
const maskEmails = winston.format((info) => {
  info[LINE] = String(info[LINE]).replace(EMAIL, '[email]');
  return info;
});

export const logger = winston.createLogger({
  level: 'info',
  silent: config.isTest,
  format: winston.format.combine(winston.format.timestamp(), winston.format.json(), maskEmails()),
  transports: [new winston.transports.Console()],
});
