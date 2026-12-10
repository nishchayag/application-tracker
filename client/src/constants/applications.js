// Mirrors the server's Application enums (server/src/models/Application.js).
export const SOURCES = [
  'LinkedIn',
  'Internshala',
  'Superset',
  'Naukri',
  'Company site',
  'Referral',
  'Other',
]

export const STATUSES = [
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
  'Ghosted',
]

// A distinct color per status, as Tailwind utility classes for a pill badge.
// Amber and red are deliberately avoided for in-flight statuses: they are
// reserved for the "due soon" / "overdue" deadline highlighting.
export const STATUS_STYLES = {
  Applied: 'bg-blue-100 text-blue-800 ring-blue-600/20',
  Assessment: 'bg-purple-100 text-purple-800 ring-purple-600/20',
  Interview: 'bg-teal-100 text-teal-800 ring-teal-600/20',
  Offer: 'bg-green-100 text-green-800 ring-green-600/20',
  Rejected: 'bg-red-100 text-red-800 ring-red-600/20',
  Ghosted: 'bg-gray-200 text-gray-700 ring-gray-500/20',
}

// Sort options for the toolbar: label -> API sort value.
export const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest' },
  { value: 'createdAt', label: 'Oldest' },
  { value: 'deadline', label: 'Deadline soonest' },
  { value: '-deadline', label: 'Deadline latest' },
]
