/**
 * Seeds the database with realistic sample applications.
 *
 *   npm run seed            # only if the collection is empty
 *   npm run seed -- --reset # delete all applications first, then seed
 *
 * Deadlines are relative to "now", so the due-soon / overdue states always
 * show up no matter when the script runs.
 */
require('dotenv').config();

const mongoose = require('mongoose');
const Application = require('../src/models/Application');

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const fromNow = (ms) => new Date(Date.now() + ms);

function sampleApplications() {
  return [
    {
      company: 'Google',
      role: 'Software Engineering Intern',
      source: 'Company site',
      status: 'Assessment',
      deadline: fromNow(20 * HOUR), // due soon
      link: 'https://careers.google.com/',
      notes: 'Online assessment: 2 DSA questions, 90 minutes.',
    },
    {
      company: 'Atlassian',
      role: 'Graduate Developer',
      source: 'Superset',
      status: 'Applied',
      deadline: fromNow(-2 * DAY), // overdue: follow-up was due
      notes: 'Follow up with the campus placement cell.',
    },
    {
      company: 'Microsoft',
      role: 'SWE Intern',
      source: 'LinkedIn',
      status: 'Interview',
      deadline: fromNow(5 * DAY),
      link: 'https://careers.microsoft.com/',
      notes: 'Round 2: system design basics + behavioural.',
    },
    {
      company: 'Razorpay',
      role: 'Backend Intern',
      source: 'Internshala',
      status: 'Applied',
      deadline: fromNow(10 * DAY),
      link: 'https://razorpay.com/jobs/',
    },
    {
      company: 'Zomato',
      role: 'Product Analyst Intern',
      source: 'Referral',
      status: 'Offer',
      notes: 'Offer letter received. Respond by end of month.',
    },
    {
      company: 'Flipkart',
      role: 'SDE Intern',
      source: 'Naukri',
      status: 'Rejected',
      deadline: fromNow(-14 * DAY), // past, but terminal: not flagged overdue
    },
    {
      company: 'Swiggy',
      role: 'Data Science Intern',
      source: 'LinkedIn',
      status: 'Ghosted',
      notes: 'No response after the recruiter screen.',
    },
    {
      company: 'CRED',
      role: 'Frontend Engineering Intern',
      source: 'Other',
      status: 'Assessment',
      deadline: fromNow(3 * DAY),
      link: 'https://careers.cred.club/',
      notes: 'Take-home: build a small React app.',
    },
  ];
}

async function seed() {
  const reset = process.argv.includes('--reset');
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Missing MONGODB_URI. Set it in server/.env (see .env.example).');
  }

  await mongoose.connect(uri);

  const existing = await Application.countDocuments();
  if (existing > 0 && !reset) {
    console.log(
      `The collection already has ${existing} application(s); nothing seeded.\n` +
        'Run "npm run seed -- --reset" to delete them and reseed.',
    );
    return;
  }

  if (reset) {
    const { deletedCount } = await Application.deleteMany({});
    console.log(`Deleted ${deletedCount} existing application(s).`);
  }

  const inserted = await Application.insertMany(sampleApplications());
  console.log(`Seeded ${inserted.length} applications.`);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
