// Default service categories. Used by the bootstrap/seed scripts and as a
// first-run fallback when the ServiceCategory collection is empty, so the
// create-service form never shows an empty category list.
export const DEFAULT_SERVICE_CATEGORIES = [
  { name: 'Salon', slug: 'salon', icon: 'salon', description: 'Hair cut, shaving, facial, and grooming services' },
  { name: 'Repair', slug: 'repair', icon: 'repair', description: 'Appliance, gadget, and general repair services' },
  { name: 'Tailoring', slug: 'tailoring', icon: 'tailoring', description: 'Stitching, altering, and dressmaking services' },
  { name: 'Electrical', slug: 'electrical', icon: 'electrical', description: 'Electrical installations, repairs, and wiring' },
  { name: 'Plumbing', slug: 'plumbing', icon: 'plumbing', description: 'Pipe leak repairs, cleaning, and fittings' },
  { name: 'Cleaning', slug: 'cleaning', icon: 'cleaning', description: 'Home, office, sofa, and kitchen deep cleaning' },
  { name: 'Tutoring', slug: 'tutoring', icon: 'tutoring', description: 'Academic coaching, programming, languages, and skills' },
  { name: 'Healthcare', slug: 'healthcare', icon: 'healthcare', description: 'Physiotherapy, home nursing, and health checkups' },
  { name: 'Fitness', slug: 'fitness', icon: 'fitness', description: 'Personal trainer, yoga, and gymnastics coaching' },
  { name: 'Photography', slug: 'photography', icon: 'photography', description: 'Event, wedding, outdoor, and product photography' },
  { name: 'Other', slug: 'other', icon: 'other', description: 'Miscellaneous local professional services' },
];
