const request = require('supertest');
const app = require('../src/app');
const errorHandler = require('../src/middleware/errorHandler');

function mockRes() {
  const res = { headersSent: false };
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

describe('errorHandler', () => {
  const originalEnv = process.env.NODE_ENV;
  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it('hides internal 5xx messages and stacks in production', () => {
    process.env.NODE_ENV = 'production';
    const res = mockRes();
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    errorHandler(new Error('connection to 10.0.0.5 refused'), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Internal Server Error' });
    expect(spy).toHaveBeenCalled(); // still logged server-side
    spy.mockRestore();
  });

  it('keeps client-error messages in production', () => {
    process.env.NODE_ENV = 'production';
    const res = mockRes();
    const err = Object.assign(new Error('Not Found: GET /nope'), { status: 404 });

    errorHandler(err, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Not Found: GET /nope' });
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": ');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Malformed JSON in request body');
  });
});
