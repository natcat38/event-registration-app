// config/database.cjs repeats the db block of config.ts, and the dialect and timezone of models/sequelize.ts,
// because sequelize-cli cannot load TypeScript.

// Keeps a local .env out of the comparison, so unset really means unset.
jest.mock('dotenv', () => ({ config: jest.fn() }));

const OVERRIDES = {
  DB_HOST: 'db.example.test',
  DB_PORT: '3999',
  DB_NAME: 'other_db',
  DB_USER: 'other_user',
  DB_PASSWORD: 'other_password',
  DB_ALLOW_PUBLIC_KEY_RETRIEVAL: 'true',
};

function loadBoth() {
  let cli: Record<string, unknown> = {};
  let app: Record<string, unknown> = {};
  jest.isolateModules(() => {
    const db = jest.requireActual('../config/database.cjs').development;
    cli = {
      host: db.host,
      port: db.port,
      name: db.database,
      user: db.username,
      password: db.password,
      allowPublicKeyRetrieval: db.dialectOptions.allowPublicKeyRetrieval,
      dialect: db.dialect,
      timezone: db.timezone,
    };
    const { dialect, timezone } = jest.requireActual('./models/sequelize').sequelize.options;
    app = { ...jest.requireActual('./config').config.db, dialect, timezone };
  });
  return { cli, app };
}

beforeEach(() => {
  for (const key of Object.keys(OVERRIDES)) delete process.env[key];
});

describe('config/database.cjs matches the app', () => {
  it('has the same defaults, and both store UTC', () => {
    const { cli, app } = loadBoth();
    expect(cli).toEqual(app);
    expect(app.timezone).toBe('+00:00');
  });

  it('reads the same DB_* variables', () => {
    Object.assign(process.env, OVERRIDES);
    const { cli, app } = loadBoth();
    expect(cli).toEqual(app);
  });
});
