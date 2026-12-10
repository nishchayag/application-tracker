const { z } = require('zod');
const { STATUSES, SOURCES } = require('../models/Application');

const httpUrl = z
  .string()
  .url()
  .refine((v) => v.startsWith('http://') || v.startsWith('https://'), {
    message: 'link must be a valid http(s) URL',
  });

// Fields shared by create and update, as an object shape.
const fields = {
  company: z.string().trim().min(1).max(100),
  role: z.string().trim().min(1).max(100),
  source: z.enum(SOURCES),
  status: z.enum(STATUSES),
  deadline: z.coerce.date(),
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
const updateSchema = z
  .object({
    company: fields.company.optional(),
    role: fields.role.optional(),
    source: fields.source.optional(),
    status: fields.status.optional(),
    deadline: fields.deadline.optional(),
    link: fields.link.optional(),
    notes: fields.notes.optional(),
  })
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field is required',
  });

// List query params. Permissive (unknown keys stripped); exercises validate("query").
const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  q: z.string().optional(),
  sort: z
    .enum(['deadline', '-deadline', 'createdAt', '-createdAt'])
    .default('-createdAt'),
});

module.exports = { createSchema, updateSchema, listQuerySchema };
