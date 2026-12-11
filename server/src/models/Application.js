const mongoose = require('mongoose');

const SOURCES = [
  'LinkedIn',
  'Internshala',
  'Superset',
  'Naukri',
  'Company site',
  'Referral',
  'Other',
];

const STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Ghosted'];

// Statuses that count as an application still in flight.
const ACTIVE_STATUSES = ['Applied', 'Assessment', 'Interview'];

// True for absolute http(s) URLs. Parsing with URL (rather than checking the
// string prefix) accepts any scheme casing and rejects javascript:, data:, etc.
const isHttpUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    role: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    source: {
      type: String,
      enum: SOURCES,
      default: 'Other',
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'Applied',
    },
    deadline: {
      type: Date,
    },
    link: {
      type: String,
      validate: {
        validator: isHttpUrl,
        message: 'link must be a valid http(s) URL',
      },
    },
    notes: {
      type: String,
      maxlength: 1000,
    },
  },
  { timestamps: true },
);

applicationSchema.index({ status: 1 });
applicationSchema.index({ deadline: 1 });

const Application = mongoose.model('Application', applicationSchema);

module.exports = Application;
module.exports.SOURCES = SOURCES;
module.exports.STATUSES = STATUSES;
module.exports.ACTIVE_STATUSES = ACTIVE_STATUSES;
module.exports.isHttpUrl = isHttpUrl;
