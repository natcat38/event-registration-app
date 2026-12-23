// "Is this event open" is written three times: openState, openWhere (SQL) and isOpen in the frontend.
// All three run openRule.cases.json, so a change to one copy alone fails.
import { Op } from 'sequelize';
import { openState, openWhere, parseDeadline } from './dates';
import cases from './openRule.cases.json';

type Row = { deadline: Date; capacity: number; registrationCount: number };
type Condition = { attribute: unknown; comparator: symbol; logic: unknown };

const OPERATORS: Record<symbol, (a: never, b: never) => boolean> = {
  [Op.gt]: (a, b) => a > b,
  [Op.gte]: (a, b) => a >= b,
  [Op.lt]: (a, b) => a < b,
  [Op.lte]: (a, b) => a <= b,
};

/** Whether MySQL would select this `events` row. */
function selected(row: Row, now: Date): boolean {
  const valueOf = (side: unknown) => {
    const column = (side as { col?: string }).col;
    return (column ? row[column.replace('Event.', '') as keyof Row] : side) as never;
  };
  const conditions = (openWhere(now) as unknown as { [Op.and]: Condition[] })[Op.and];
  return conditions.every((c) => OPERATORS[c.comparator](valueOf(c.attribute), valueOf(c.logic)));
}

describe.each(cases)('$name', ({ now, event, open }) => {
  const row = { ...event, deadline: parseDeadline(event.deadline)! };

  it('openState agrees', () => {
    expect(openState(row, new Date(now)) === 'open').toBe(open);
  });

  it('openWhere agrees', () => {
    expect(selected(row, new Date(now))).toBe(open);
  });
});
