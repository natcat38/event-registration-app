// The app shell around the routers. No database: the one query /health makes is stubbed.
import request from 'supertest';
import { createApp } from './app';
import { config } from './config';
import { sequelize } from './models';
import { logger } from './utils/logger';

const app = createApp();

afterEach(() => jest.restoreAllMocks());

describe('createApp', () => {
  it('answers an unknown route with a JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Not found' });
  });

  it('reports the database, not just the process, on /health', async () => {
    const query = jest.spyOn(sequelize, 'query').mockResolvedValueOnce([[], undefined] as never);
    const up = await request(app).get('/health');
    expect([up.status, up.body]).toEqual([200, { status: 'ok' }]);

    query.mockRejectedValueOnce(new Error('connect ECONNREFUSED'));
    const down = await request(app).get('/health');
    expect([down.status, down.body]).toEqual([503, { status: 'db_unreachable' }]);
  });

  it('answers 421 to a body over 100 kB and to one that is not JSON, and logs both', async () => {
    const info = jest.spyOn(logger, 'info').mockImplementation(() => logger);
    const post = (body: string) =>
      request(app).post('/api/public/register').set('Content-Type', 'application/json').send(body);

    // The parser's own refusal: a body that reached the schema would answer 'Validation failed'.
    const refused = [421, { message: 'Malformed request' }];
    const tooBig = await post(JSON.stringify({ pad: 'x'.repeat(101 * 1024) }));
    expect([tooBig.status, tooBig.body]).toEqual(refused);
    const notJson = await post('{not json');
    expect([notJson.status, notJson.body]).toEqual(refused);
    expect(info).toHaveBeenCalledTimes(2);
  });

  it('lets a browser on the configured origin, and no other, read a response', async () => {
    const res = await request(app).get('/api/nope').set('Origin', 'https://elsewhere.example');
    expect(res.headers['access-control-allow-origin']).toBe(config.corsOrigin);
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(res.headers).not.toHaveProperty('x-powered-by');
  });
});
