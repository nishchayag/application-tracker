const Application = require('../models/Application');
const { STATUSES, ACTIVE_STATUSES } = require('../models/Application');
const asyncHandler = require('../middleware/asyncHandler');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const notFound = (res) => res.status(404).json({ error: 'Application not found' });

// GET /api/applications
const list = asyncHandler(async (req, res) => {
  const { status, q, sort } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (q) filter.company = { $regex: escapeRegex(q), $options: 'i' };

  const sortBy = sort || '-createdAt';
  // Break ties by _id in the same direction. ObjectIds increase in insertion
  // order, and ties are real: insertMany (the seed script) gives every
  // document the same createdAt, and two applications can share a deadline.
  // Without this, "newest" and "oldest" could list ties in the same order,
  // and MongoDB doesn't promise a stable order for ties at all.
  const tieBreak = sortBy.startsWith('-') ? '-_id' : '_id';
  const applications = await Application.find(filter).sort(`${sortBy} ${tieBreak}`);

  // MongoDB orders missing values as the lowest, so "deadline soonest" would
  // list every no-deadline application first. Keep the database order but
  // move those to the end for either deadline sort. (The list is unpaginated,
  // so doing this in memory is fine.)
  if (sortBy.endsWith('deadline')) {
    const dated = applications.filter((a) => a.deadline);
    const undated = applications.filter((a) => !a.deadline);
    return res.json([...dated, ...undated]);
  }

  res.json(applications);
});

// GET /api/applications/stats
const stats = asyncHandler(async (req, res) => {
  const now = new Date();
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const [total, grouped, active, dueSoon, overdue] = await Promise.all([
    Application.countDocuments(),
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Application.countDocuments({ status: { $in: ACTIVE_STATUSES } }),
    Application.countDocuments({
      deadline: { $gte: now, $lte: in48h },
      status: { $in: ACTIVE_STATUSES },
    }),
    Application.countDocuments({
      deadline: { $lt: now },
      status: { $in: ACTIVE_STATUSES },
    }),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of grouped) {
    if (row._id in byStatus) byStatus[row._id] = row.count;
  }

  res.json({ total, byStatus, active, dueSoon, overdue });
});

// GET /api/applications/:id
const getOne = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) return notFound(res);
  res.json(application);
});

// POST /api/applications
const create = asyncHandler(async (req, res) => {
  const application = await Application.create(req.body);
  res.status(201).json(application);
});

// PATCH /api/applications/:id
// A null value clears the field ($unset) rather than storing null, so the
// optional-field validators never see null.
const update = asyncHandler(async (req, res) => {
  const $set = {};
  const $unset = {};
  for (const [key, value] of Object.entries(req.body)) {
    if (value === null) $unset[key] = '';
    else $set[key] = value;
  }

  const application = await Application.findByIdAndUpdate(
    req.params.id,
    { $set, $unset },
    { new: true, runValidators: true },
  );
  if (!application) return notFound(res);
  res.json(application);
});

// DELETE /api/applications/:id
const remove = asyncHandler(async (req, res) => {
  const application = await Application.findByIdAndDelete(req.params.id);
  if (!application) return notFound(res);
  res.status(204).end();
});

module.exports = { list, stats, getOne, create, update, remove };
