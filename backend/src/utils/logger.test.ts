import { logger } from './logger';

/** The exact text a transport would write; the logger itself is silent under jest. */
function written(message: string, meta: object = {}): string {
  const info = logger.format.transform({ level: 'info', message, ...meta });
  return String((info as Record<symbol, unknown>)[Symbol.for('message')]);
}

describe('logger', () => {
  it.each([
    ['metadata', 'request', { emailAddress: 'ann.lee+1@example.com' }],
    ['nested metadata', 'request', { body: { people: ['Ann@Example.COM'] } }],
    ['a URL path', 'request', { path: '/api/public/registrations/ann%40example.com/cancel' }],
    ['a database error', "Duplicate entry 'e1-ann@example.com' for key 'uniq_event_email'", {}],
    ['a message, right after a line break', 'request failed for\nann@example.com', {}],
    [
      'nested metadata, right after a tab',
      'request',
      { body: { notes: ['to:\n\tann@example.com'] } },
    ],
    ['an error stack', 'failed', { stack: 'Error: no user\nann@example.com\n    at x (y.ts:1:2)' }],
    ['a name with an apostrophe', "Duplicate entry 'e1-ann.o'neil@example.com' for key 'x'", {}],
  ])('masks an email address carried by %s', (_carrier, message, meta) => {
    const line = written(message, meta);
    expect(line).toContain('[email]');
    expect(line).not.toMatch(/ann|neil|example\.com/i);
    expect(JSON.parse(line)).toHaveProperty('message');
  });

  it('leaves everything else as it was', () => {
    const entry = { method: 'GET', path: '/api/public/events', status: 200, ms: 3 };
    expect(JSON.parse(written('request', entry))).toMatchObject({ message: 'request', ...entry });
    const denied = "Access denied for user 'app_user'@'172.18.0.1'";
    expect(JSON.parse(written(denied)).message).toBe(denied);
  });
});
