// This repo's own rules, as AST selectors for no-restricted-syntax. ESLint applies only the last matching list to a
// file, so each list below repeats the one it extends.

const everywhere = [
  {
    selector: 'MemberExpression[property.name=/^(then|catch|finally)$/]',
    message: 'Use async/await with try/catch instead of promise chains.',
  },
];

// SQL that takes a UTC day, or names a zone: named zones return NULL without MySQL's timezone tables.
const NOT_A_SINGAPORE_DAY = "/\\bDATE\\((?!CONVERT_TZ\\()|CONVERT_TZ\\([^)]*'[a-z]/i";

const source = [
  ...everywhere,
  {
    selector:
      'MemberExpression[property.name=/^((get|set)(FullYear|Month|Date|Day|Hours|Minutes|Seconds|Milliseconds)|to(Date|Time)String|toLocale(Date|Time)?String)$/]',
    message:
      'This uses the server timezone. Store UTC, decide in Singapore time: use src/utils/dates.',
  },
  {
    selector: `TemplateElement[value.raw=${NOT_A_SINGAPORE_DAY}], Literal[value=${NOT_A_SINGAPORE_DAY}]`,
    message:
      "Group by Singapore day: DATE(CONVERT_TZ(column, '+00:00', '+08:00')), numeric offsets only.",
  },
  {
    selector:
      'CallExpression[callee.property.name="query"] > TemplateLiteral[expressions.length>0]',
    message: 'Pass values to raw SQL through `replacements`, never by interpolation.',
  },
  {
    selector: 'CallExpression[callee.property.name="sync"]',
    message: 'Change the schema with a new file in migrations/, never with sync().',
  },
];

// Not for src/utils/dates.ts, which is where a string becomes a Date.
const sourceOutsideDates = [
  ...source,
  {
    selector:
      'NewExpression[callee.name="Date"] > :matches(Identifier, MemberExpression).arguments, CallExpression[callee.object.name="Date"][callee.property.name="parse"]',
    message:
      'Parse dates with parseInstant or parseDeadline from src/utils/dates: a plain Date reads "2026-04-20" as UTC midnight.',
  },
  {
    selector: 'BinaryExpression[left.callee.name="sgtDate"][right.callee.name="sgtDate"]',
    message:
      'A rule that compares two dates has one definition, in src/utils/dates: use isAfterEventDate, or add yours next to it.',
  },
];

const routes = [
  ...sourceOutsideDates,
  {
    selector:
      'MemberExpression[object.name="req"][property.name=/^(body|query|params)$/]:not(CallExpression[callee.name="validate"] *)',
    message:
      'Read the request only through validate(schema, ...), so a bad one answers 421 with field errors.',
  },
  {
    // 429 belongs to the rate limiter alone.
    selector:
      'CallExpression[callee.property.name="status"] > Literal:not([value=200]):not([value=429]), CallExpression[callee.property.name="sendStatus"]',
    message:
      'A route answers 200. For a refusal throw AppError (400 or 421); errorHandler answers it.',
  },
];

const TRANSACTION = 'CallExpression[callee.property.name="transaction"]';
const WRITE =
  'CallExpression[callee.object.name!="axios"][callee.property.name=/^(create|bulkCreate|upsert|update|destroy|increment|decrement|save|restore)$/]';

const services = [
  ...sourceOutsideDates,
  {
    selector:
      ':matches(NewExpression[callee.name="AppError"], CallExpression[callee.object.name="AppError"]) > Literal[value=421]',
    message:
      '421 is what a schema rejects on its own, thrown by validate() in the route. A rule that needs stored or external data is a 400.',
  },
  {
    selector: `${TRANSACTION}:not(CallExpression[callee.name="withDeadlockRetry"] *)`,
    message:
      'Wrap the transaction in withDeadlockRetry: InnoDB may pick it as the deadlock victim.',
  },
  {
    selector: `${TRANSACTION}:has(${WRITE}):not(:has(Property[key.name="lock"]))`,
    message:
      'Lock the row the rule depends on (lock: t.LOCK.UPDATE), then check the rule again under that lock.',
  },
  {
    selector: `:function:has(${TRANSACTION}) NewExpression[callee.name="Date"][arguments.length=0]:not(${TRANSACTION} *)`,
    message:
      'Read the clock inside the transaction, after the lock: a request that waited is judged when it runs.',
  },
  {
    selector: `${WRITE}:not(:has(Property[key.name="transaction"]))`,
    message: 'Pass { transaction: t }: a write outside the locked transaction can race.',
  },
];

module.exports = { everywhere, source, sourceOutsideDates, routes, services };
