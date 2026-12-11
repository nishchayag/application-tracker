const request = require('supertest');
const app = require('../src/app');
const Application = require('../src/models/Application');

const HOUR = 60 * 60 * 1000;

afterEach(async () => {
  await Application.deleteMany({});
});

const makeApp = (overrides = {}) => ({
  company: 'Acme',
  role: 'SWE Intern',
  ...overrides,
});

describe('POST /api/applications', () => {
  it('creates an application and returns 201 with the doc', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send(makeApp({ source: 'LinkedIn' }));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      company: 'Acme',
      role: 'SWE Intern',
      source: 'LinkedIn',
      status: 'Applied', // default
    });
    expect(res.body._id).toBeDefined();
  });

  it('stores a deadline with an explicit offset as the same instant', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send(makeApp({ deadline: '2026-03-11T00:15:00+05:30' }));

    expect(res.status).toBe(201);
    expect(res.body.deadline).toBe('2026-03-10T18:45:00.000Z');
  });

  it('rejects a deadline without a timezone offset', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send(makeApp({ deadline: '2026-03-11T00:15' }));

    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('deadline');
  });

  it('accepts http(s) links in any scheme casing and rejects other schemes', async () => {
    const ok = await request(app)
      .post('/api/applications')
      .send(makeApp({ link: 'HTTPS://jobs.example.com/1' }));
    expect(ok.status).toBe(201);

    for (const link of ['javascript:alert(1)', 'ftp://example.com/job', 'not a url']) {
      const bad = await request(app).post('/api/applications').send(makeApp({ link }));
      expect(bad.status).toBe(400);
      expect(bad.body.details[0].field).toBe('link');
    }
  });

  it('returns 400 with details when required fields are missing', async () => {
    const res = await request(app).post('/api/applications').send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(Array.isArray(res.body.details)).toBe(true);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'role']));
  });
});

describe('GET /api/applications', () => {
  beforeEach(async () => {
    await Application.create([
      {
        company: 'Google',
        role: 'SWE',
        status: 'Applied',
        deadline: new Date(Date.now() + 3 * HOUR),
      },
      {
        company: 'Goldman',
        role: 'Analyst',
        status: 'Interview',
        deadline: new Date(Date.now() + 1 * HOUR),
      },
      {
        company: 'Amazon',
        role: 'SDE',
        status: 'Applied',
        deadline: new Date(Date.now() + 2 * HOUR),
      },
    ]);
  });

  it('filters by status', async () => {
    const res = await request(app).get('/api/applications?status=Interview');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].company).toBe('Goldman');
  });

  it('searches company case-insensitively with q', async () => {
    const res = await request(app).get('/api/applications?q=go');
    expect(res.status).toBe(200);
    const companies = res.body.map((a) => a.company).sort();
    expect(companies).toEqual(['Goldman', 'Google']);
  });

  it('trims the search term and ignores a whitespace-only one', async () => {
    const padded = await request(app).get('/api/applications?q=%20go%20');
    expect(padded.body.map((a) => a.company).sort()).toEqual(['Goldman', 'Google']);

    const blank = await request(app).get('/api/applications?q=%20%20%20');
    expect(blank.body).toHaveLength(3);
  });

  it('rejects an overly long search term', async () => {
    const res = await request(app).get(`/api/applications?q=${'x'.repeat(101)}`);
    expect(res.status).toBe(400);
  });

  it('sorts by deadline ascending', async () => {
    const res = await request(app).get('/api/applications?sort=deadline');
    expect(res.status).toBe(200);
    const companies = res.body.map((a) => a.company);
    expect(companies).toEqual(['Goldman', 'Amazon', 'Google']);
  });

  it('puts applications without a deadline last for both deadline sorts', async () => {
    await Application.create({ company: 'Netflix', role: 'SWE' });

    const asc = await request(app).get('/api/applications?sort=deadline');
    expect(asc.body.map((a) => a.company)).toEqual(['Goldman', 'Amazon', 'Google', 'Netflix']);

    const desc = await request(app).get('/api/applications?sort=-deadline');
    expect(desc.body.map((a) => a.company)).toEqual(['Google', 'Amazon', 'Goldman', 'Netflix']);
  });

  it('breaks createdAt ties by insertion order, so newest and oldest differ', async () => {
    // insertMany (used by the seed script) gives every document the same
    // createdAt; without a tie-breaker both sorts return the same order.
    await Application.deleteMany({});
    await Application.insertMany(['A', 'B', 'C'].map((company) => makeApp({ company })));

    const newest = await request(app).get('/api/applications?sort=-createdAt');
    expect(newest.body.map((a) => a.company)).toEqual(['C', 'B', 'A']);

    const oldest = await request(app).get('/api/applications?sort=createdAt');
    expect(oldest.body.map((a) => a.company)).toEqual(['A', 'B', 'C']);
  });
});

describe('GET /api/applications/:id', () => {
  it('returns a single application', async () => {
    const created = await Application.create(makeApp());
    const res = await request(app).get(`/api/applications/${created._id}`);
    expect(res.status).toBe(200);
    expect(res.body.company).toBe('Acme');
  });

  it('returns 404 for a missing (but valid) id', async () => {
    const missingId = '5f9f1b9b9b9b9b9b9b9b9b9b';
    const res = await request(app).get(`/api/applications/${missingId}`);
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/applications/not-an-id');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('PATCH /api/applications/:id', () => {
  it('updates the status and returns the updated doc', async () => {
    const created = await Application.create(makeApp());
    const res = await request(app)
      .patch(`/api/applications/${created._id}`)
      .send({ status: 'Offer' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Offer');
  });

  it('clears optional fields sent as null', async () => {
    const created = await Application.create(
      makeApp({
        deadline: new Date(Date.now() + HOUR),
        link: 'https://acme.dev/jobs/1',
        notes: 'note',
      }),
    );
    const res = await request(app)
      .patch(`/api/applications/${created._id}`)
      .send({ deadline: null, link: null, notes: null });

    expect(res.status).toBe(200);
    expect(res.body.deadline).toBeUndefined();
    expect(res.body.link).toBeUndefined();
    expect(res.body.notes).toBeUndefined();
    expect(res.body.company).toBe('Acme');
  });

  it('rejects null for required fields', async () => {
    const created = await Application.create(makeApp());
    const res = await request(app)
      .patch(`/api/applications/${created._id}`)
      .send({ company: null });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an empty body', async () => {
    const created = await Application.create(makeApp());
    const res = await request(app).patch(`/api/applications/${created._id}`).send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
  });

  it('returns 404 when updating a missing id', async () => {
    const missingId = '5f9f1b9b9b9b9b9b9b9b9b9b';
    const res = await request(app)
      .patch(`/api/applications/${missingId}`)
      .send({ status: 'Offer' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/applications/:id', () => {
  it('deletes an application (204), after which GET returns 404', async () => {
    const created = await Application.create(makeApp());

    const del = await request(app).delete(`/api/applications/${created._id}`);
    expect(del.status).toBe(204);

    const get = await request(app).get(`/api/applications/${created._id}`);
    expect(get.status).toBe(404);
  });

  it('returns 404 when deleting a missing id', async () => {
    const missingId = '5f9f1b9b9b9b9b9b9b9b9b9b';
    const res = await request(app).delete(`/api/applications/${missingId}`);
    expect(res.status).toBe(404);
  });
});

describe('GET /api/applications/stats', () => {
  it('reports totals, per-status counts, active, dueSoon and overdue', async () => {
    const now = Date.now();
    await Application.create([
      // dueSoon: active status, deadline within 48h
      { company: 'A', role: 'r', status: 'Assessment', deadline: new Date(now + 24 * HOUR) },
      // not dueSoon: deadline beyond 48h
      { company: 'B', role: 'r', status: 'Applied', deadline: new Date(now + 72 * HOUR) },
      // overdue: active status, deadline in the past
      { company: 'C', role: 'r', status: 'Interview', deadline: new Date(now - 24 * HOUR) },
      // not overdue: past deadline but terminal status
      { company: 'D', role: 'r', status: 'Rejected', deadline: new Date(now - 24 * HOUR) },
      // no deadline, terminal status
      { company: 'E', role: 'r', status: 'Offer' },
      // not dueSoon: deadline within 48h but terminal status
      { company: 'F', role: 'r', status: 'Ghosted', deadline: new Date(now + 2 * HOUR) },
    ]);

    const res = await request(app).get('/api/applications/stats');
    expect(res.status).toBe(200);

    const { total, byStatus, active, dueSoon, overdue } = res.body;

    expect(total).toBe(6);

    // byStatus includes every status, 0 when none.
    expect(byStatus).toEqual({
      Applied: 1,
      Assessment: 1,
      Interview: 1,
      Offer: 1,
      Rejected: 1,
      Ghosted: 1,
    });

    // active = Applied + Assessment + Interview
    expect(active).toBe(3);

    // dueSoon = the Assessment within 24h (B is beyond 48h; C is in the past;
    // F is within 48h but Ghosted, a terminal status)
    expect(dueSoon).toBe(1);

    // overdue = the Interview in the past (D is Rejected, so excluded)
    expect(overdue).toBe(1);
  });
});
