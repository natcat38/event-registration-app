// A request that waits for a row lock is judged at the moment it gets the lock, not when it arrived.
const fakeT = { LOCK: { UPDATE: 'UPDATE' } };

jest.mock('../models', () => ({
  Event: { findOne: jest.fn(), create: jest.fn() },
  Handler: { findByPk: jest.fn() },
  Registration: { create: jest.fn() },
  sequelize: { transaction: jest.fn((cb: (t: typeof fakeT) => unknown) => cb(fakeT)) },
  withDeadlockRetry: jest.fn((fn: () => unknown) => fn()),
}));
jest.mock('./onemap');

import { Event, Handler, sequelize } from '../models';
import { openWhere } from '../utils/dates';
import { createEvent } from './events';
import { lookupAddress } from './onemap';
import { register } from './registrations';

const mockEvent = Event as jest.Mocked<typeof Event>;
const mockHandler = Handler as jest.Mocked<typeof Handler>;
const mockLookupAddress = lookupAddress as jest.MockedFunction<typeof lookupAddress>;

const UUID = 'd39cf190-3b3b-42e1-ba29-aa1675f25a06';
const DEADLINE = new Date('2026-04-20T15:59:59.999Z');
const PAST_DEADLINE = new Date(DEADLINE.getTime() + 1);

/** A locked read that the database answers only after the deadline has passed. */
const afterWaiting = (row: object) => async () => {
  jest.setSystemTime(PAST_DEADLINE);
  return row as never;
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: DEADLINE });
});
afterEach(() => jest.useRealTimers());

it('register refuses an event that closed while it waited for the lock', async () => {
  mockEvent.findOne.mockImplementationOnce(
    afterWaiting({ deadline: DEADLINE, capacity: 5, registrationCount: 0 }) as never,
  );

  await expect(register(UUID, 'ann@example.com')).rejects.toMatchObject({
    status: 400,
    message: 'This event is closed for registration.',
  });
});

it('createEvent looks the address up first, then checks the handler with the clock read under the lock', async () => {
  mockHandler.findByPk
    .mockResolvedValueOnce({ uuid: UUID } as never)
    .mockImplementationOnce(afterWaiting({ uuid: UUID }) as never);
  mockLookupAddress.mockResolvedValueOnce('10 BAYFRONT AVENUE SINGAPORE 018956');
  mockEvent.findOne.mockResolvedValueOnce(null);

  await createEvent({
    name: 'Career Fair',
    dateTime: DEADLINE,
    postalCode: '018956',
    deadline: DEADLINE,
    capacity: 5,
    handlerUuid: UUID,
  });

  expect(mockEvent.findOne).toHaveBeenCalledWith(
    expect.objectContaining({ where: { handlerUuid: UUID, ...openWhere(PAST_DEADLINE) } }),
  );
  expect(mockLookupAddress.mock.invocationCallOrder[0]).toBeLessThan(
    (sequelize.transaction as jest.Mock).mock.invocationCallOrder[0],
  );
});
