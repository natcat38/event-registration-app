// The two packages share no code, so the frontend repeats the page size and the response shapes.
// These tests fail when one side changes alone. The open rule has its own: utils/openRule.test.ts.
import { readFileSync } from 'fs';
import path from 'path';

jest.mock('./models', () => ({
  Event: { findAndCountAll: jest.fn() },
  Handler: { findAll: jest.fn() },
}));

import { Event, Handler } from './models';
import { PAGE_SIZE, listAdminEvents } from './services/adminEvents';
import { listHandlers, toPublicEventDto } from './services/events';
import { REQUEST_TIMEOUT_MS, RETRY_DELAY_MS } from './services/onemapToken';
import { buildTrend } from './services/trend';

const frontend = (file: string) =>
  readFileSync(path.resolve(__dirname, '../../frontend/src', file), 'utf8');
const client = frontend('api/client.ts');

/** The one number that `pattern` captures in a frontend file. */
function numberIn(source: string, pattern: RegExp): number {
  return Number(pattern.exec(source)?.[1]);
}

/** The field names of an interface in the frontend's API client. */
function fieldsOf(name: string): string[] {
  const body = new RegExp(`export interface ${name} \\{([\\s\\S]*?)\\n\\}`).exec(client)?.[1] ?? '';
  return [...body.matchAll(/^ {2}(\w+)\??:/gm)].map((match) => match[1]).sort();
}

const event = {
  uuid: 'e1',
  name: 'Career Fair',
  dateTime: new Date('2026-04-20T02:00:00.000Z'),
  address: '10 BAYFRONT AVENUE SINGAPORE 018956',
  deadline: new Date('2026-04-19T15:59:59.999Z'),
  createdAt: new Date('2026-03-01T00:00:00.000Z'),
  capacity: 100,
  registrationCount: 3,
  Handler: { uuid: 'h1', name: 'Alice Tan' },
};

const responses: [string, () => object | Promise<object>][] = [
  ['PublicEvent', () => toPublicEventDto(event as never)],
  ['AdminEvent', async () => (await listAdminEvents({ page: 1 } as never)).events[0]],
  ['Handler', async () => (await listHandlers())[0]],
  ['TrendPoint', () => buildTrend('2026-04-20', '2026-04-20', {})[0]],
];

it.each(responses)('sends exactly the fields the frontend declares in %s', async (name, build) => {
  (Event.findAndCountAll as jest.Mock).mockResolvedValue({ rows: [event], count: 1 });
  (Handler.findAll as jest.Mock).mockResolvedValue([event.Handler]);

  expect(Object.keys(await build()).sort()).toEqual(fieldsOf(name));
});

it('pages the admin list by the same size', () => {
  expect(numberIn(frontend('pages/useAdminEvents.ts'), /PAGE_SIZE = (\d+)/)).toBe(PAGE_SIZE);
});

it('gives up on OneMap (a token call and a search, one retry each) before the browser gives up on us', () => {
  const slowest = 2 * (2 * REQUEST_TIMEOUT_MS + RETRY_DELAY_MS);
  expect(slowest).toBeLessThan(numberIn(client, /timeout: (\d+)/));
});
