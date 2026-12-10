const request = require('supertest');
const { createApp } = require('../src/app');
const { allowedOrigins, DEV_ORIGINS } = require('../src/config/cors');

describe('CORS', () => {
  const original = process.env.CLIENT_ORIGIN;
  afterEach(() => {
    if (original === undefined) delete process.env.CLIENT_ORIGIN;
    else process.env.CLIENT_ORIGIN = original;
  });

  it('falls back to the Vite dev origins when CLIENT_ORIGIN is unset', () => {
    expect(allowedOrigins({})).toEqual(DEV_ORIGINS);
  });

  it('parses a comma-separated list and strips trailing slashes', () => {
    expect(allowedOrigins({ CLIENT_ORIGIN: 'https://a.app/, https://b.app' })).toEqual([
      'https://a.app',
      'https://b.app',
    ]);
  });

  it('allows the configured origin and not others', async () => {
    process.env.CLIENT_ORIGIN = 'https://tracker.example.com';
    const app = createApp();

    const allowed = await request(app).get('/health').set('Origin', 'https://tracker.example.com');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://tracker.example.com');

    const blocked = await request(app).get('/health').set('Origin', 'https://evil.example.com');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });
});
