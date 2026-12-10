import { describe, expect, it } from 'vitest'
import {
  EMPTY_FORM,
  buildCreatePayload,
  buildUpdatePayload,
  mapServerErrors,
  validateApplication,
} from './applicationForm'

const valid = { ...EMPTY_FORM, company: 'Acme', role: 'SWE Intern' }

describe('validateApplication', () => {
  it('accepts a minimal valid form', () => {
    expect(validateApplication(valid)).toEqual({})
  })

  it('requires company and role, ignoring surrounding whitespace', () => {
    const errors = validateApplication({ ...EMPTY_FORM, company: '   ', role: '' })
    expect(errors.company).toBe('Company is required')
    expect(errors.role).toBe('Role is required')
  })

  it('enforces the 100 character limit on company and role', () => {
    const long = 'x'.repeat(101)
    const errors = validateApplication({ ...valid, company: long, role: long })
    expect(errors.company).toMatch(/at most 100/)
    expect(errors.role).toMatch(/at most 100/)
    expect(validateApplication({ ...valid, company: 'x'.repeat(100) })).toEqual({})
  })

  it('rejects sources and statuses outside the server enums', () => {
    const errors = validateApplication({ ...valid, source: 'Twitter', status: 'Hired' })
    expect(errors.source).toBeDefined()
    expect(errors.status).toBeDefined()
  })

  it('only accepts http(s) links', () => {
    expect(validateApplication({ ...valid, link: 'example.com' }).link).toBeDefined()
    expect(validateApplication({ ...valid, link: 'ftp://example.com/job' }).link).toBeDefined()
    expect(validateApplication({ ...valid, link: 'javascript:alert(1)' }).link).toBeDefined()
    expect(validateApplication({ ...valid, link: 'https://example.com/job' })).toEqual({})
  })

  it('rejects an unparseable deadline but allows an empty one', () => {
    expect(validateApplication({ ...valid, deadline: '2026-02-30Tnope' }).deadline).toBeDefined()
    expect(validateApplication({ ...valid, deadline: '' })).toEqual({})
    expect(validateApplication({ ...valid, deadline: '2026-03-11T10:00' })).toEqual({})
  })

  it('limits notes to 1000 characters', () => {
    expect(validateApplication({ ...valid, notes: 'x'.repeat(1001) }).notes).toBeDefined()
    expect(validateApplication({ ...valid, notes: 'x'.repeat(1000) })).toEqual({})
  })
})

describe('buildCreatePayload', () => {
  it('trims text, omits empty optional fields and sends the deadline as UTC', () => {
    const payload = buildCreatePayload({
      ...valid,
      company: '  Acme ',
      deadline: '2026-03-11T00:15', // IST
    })
    expect(payload).toEqual({
      company: 'Acme',
      role: 'SWE Intern',
      source: 'Other',
      status: 'Applied',
      deadline: '2026-03-10T18:45:00.000Z',
    })
  })
})

describe('buildUpdatePayload', () => {
  const original = {
    _id: '1',
    company: 'Acme',
    role: 'SWE Intern',
    source: 'LinkedIn',
    status: 'Applied',
    deadline: '2026-03-10T18:45:00.000Z',
    link: 'https://acme.dev/jobs/1',
    notes: 'Referral from Priya',
  }
  const formFrom = (overrides) => ({
    company: 'Acme',
    role: 'SWE Intern',
    source: 'LinkedIn',
    status: 'Applied',
    deadline: '2026-03-11T00:15',
    link: 'https://acme.dev/jobs/1',
    notes: 'Referral from Priya',
    ...overrides,
  })

  it('is empty when nothing changed', () => {
    expect(buildUpdatePayload(formFrom(), original)).toEqual({})
  })

  it('sends only the changed fields', () => {
    expect(buildUpdatePayload(formFrom({ status: 'Interview' }), original)).toEqual({
      status: 'Interview',
    })
  })

  it('sends null for cleared optional fields', () => {
    expect(buildUpdatePayload(formFrom({ deadline: '', link: '', notes: '' }), original)).toEqual({
      deadline: null,
      link: null,
      notes: null,
    })
  })
})

describe('mapServerErrors', () => {
  it('maps known fields and ignores unknown ones', () => {
    expect(
      mapServerErrors([
        { field: 'link', message: 'link must be a valid http(s) URL' },
        { field: 'bogus', message: 'nope' },
      ]),
    ).toEqual({ link: 'link must be a valid http(s) URL' })
  })

  it('tolerates a missing details array', () => {
    expect(mapServerErrors(undefined)).toEqual({})
  })
})
