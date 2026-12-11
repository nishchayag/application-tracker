const { z } = require('zod');
const { STATUSES, SOURCES, isHttpUrl } = require('../models/Application');

// Same check as the Mongoose model and the client form, so all three layers
// agree on what a valid link is.
const httpUrl = z.string().trim().refine(isHttpUrl, {
  message: 'link must be a valid http(s) URL',
});

// Deadlines must be ISO-8601 with an explicit offset ("Z" or "+05:30"), so
// the instant is unambiguous. A bare "2026-03-11T10:00" would otherwise be
// read in the *server's* timezone (UTC on most hosts), silently shifting an
// IST user's deadline by 5h30m.
const isoDateTime = z
  .string()
  .datetime({ offset: true, message: 'deadline must be an ISO-8601 date-time with a timezone' })
  .transform((value) => new Date(value));

// Fields shared by create and update, as an object shape.
const fields = {
  company: z.string().trim().min(1).max(100),
  role: z.string().trim().min(1).max(100),
  source: z.enum(SOURCES),
  status: z.enum(STATUSES),
  deadline: isoDateTime,
  link: httpUrl,
  notes: z.string().max(1000),
};

// Create: company and role required; the rest optional. Unknown keys rejected.
const createSchema = z
  .object({
    company: fields.company,
    role: fields.role,
    source: fields.source.optional(),
    status: fields.status.optional(),
    deadline: fields.deadline.optional(),
    link: fields.link.optional(),
    notes: fields.notes.optional(),
  })
  .strict();

// Update: every field optional, unknown keys rejected, at least one field present.
// The optional fields (deadline, link, notes) also accept null, meaning
// "clear this value".
const updateSchema = z
  .object({
    company: fields.company.optional(),
    role: fields.role.optional(),
    source: fields.source.optional(),
    status: fields.status.optional(),
    deadline: fields.deadline.nullable().optional(),
    link: fields.link.nullable().optional(),
    notes: fields.notes.nullable().optional(),
  })
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field is required',
  });

// List query params. Permissive (unknown keys stripped); exercises validate("query").
const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  // Trimmed so " google " matches and whitespace-only means "no search";
  // capped so a huge string can't become a huge regex.
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['deadline', '-deadline', 'createdAt', '-createdAt']).default('-createdAt'),
});

module.exports = { createSchema, updateSchema, listQuerySchema };
