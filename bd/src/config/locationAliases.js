/**
 * Official names for Indian states and cities whose older or anglicised names
 * are still commonly typed into addresses. Used to store addresses under one
 * canonical spelling and to merge location pages, so "Bangalore" and
 * "Bengaluru" are one place with one URL (/locations/karnataka/bengaluru).
 *
 * Only official renames belong here, plus the common short forms and
 * misspellings of an official name that actually occur in the data — never
 * nicknames or neighbouring places. City aliases are scoped to their state because some
 * names exist in more than one state (Aurangabad in Maharashtra was renamed
 * Chhatrapati Sambhajinagar; Aurangabad in Bihar was not).
 *
 * Keys are compared case-, spacing- and punctuation-insensitively (see
 * locationKey in utils/locationNames.js). Add entries here, then run
 * `npm run normalize-locations -- --apply` to update stored addresses.
 */

/** Former / alternate state names → official state name. */
export const STATE_ALIASES = {
  orissa: 'Odisha', // renamed 2011
  uttaranchal: 'Uttarakhand', // renamed 2007
  pondicherry: 'Puducherry', // renamed 2006
  'nct of delhi': 'Delhi',
  'national capital territory of delhi': 'Delhi',
};

/** Per official state name: former city names → official city name. */
export const CITY_ALIASES = {
  Karnataka: {
    bangalore: 'Bengaluru', // renamed 2014, with the cities below
    mysore: 'Mysuru',
    mangalore: 'Mangaluru',
    belgaum: 'Belagavi',
    gulbarga: 'Kalaburagi',
    bellary: 'Ballari',
    shimoga: 'Shivamogga',
    tumkur: 'Tumakuru',
    bijapur: 'Vijayapura',
    hubli: 'Hubballi',
    hospet: 'Hosapete',
    chikmagalur: 'Chikkamagaluru',
  },
  Maharashtra: {
    bombay: 'Mumbai', // renamed 1995
    poona: 'Pune',
    aurangabad: 'Chhatrapati Sambhajinagar', // renamed 2023
    osmanabad: 'Dharashiv', // renamed 2023
    ahmednagar: 'Ahilyanagar', // renamed 2024
    // Not renames: the short form and spellings of that same official name
    // seen in shop addresses ("Chh Sambhajinagar", "chh sambajinagar"), which
    // otherwise split one city across separate location pages.
    'chh sambhajinagar': 'Chhatrapati Sambhajinagar',
    'chh sambajinagar': 'Chhatrapati Sambhajinagar',
    'chhatrapati sambajinagar': 'Chhatrapati Sambhajinagar',
    'chhatrapati sambhaji nagar': 'Chhatrapati Sambhajinagar',
    sambhajinagar: 'Chhatrapati Sambhajinagar',
  },
  'Tamil Nadu': {
    madras: 'Chennai', // renamed 1996
    tanjore: 'Thanjavur',
    trichy: 'Tiruchirappalli',
    trichinopoly: 'Tiruchirappalli',
  },
  'West Bengal': {
    calcutta: 'Kolkata', // renamed 2001
  },
  Kerala: {
    trivandrum: 'Thiruvananthapuram', // renamed 1991
    cochin: 'Kochi',
    calicut: 'Kozhikode',
    quilon: 'Kollam',
    alleppey: 'Alappuzha',
    trichur: 'Thrissur',
    palghat: 'Palakkad',
  },
  Gujarat: {
    baroda: 'Vadodara',
  },
  Haryana: {
    gurgaon: 'Gurugram', // renamed 2016
  },
  'Uttar Pradesh': {
    allahabad: 'Prayagraj', // renamed 2018
    benares: 'Varanasi',
    banaras: 'Varanasi',
    faizabad: 'Ayodhya', // renamed 2018
  },
  Puducherry: {
    pondicherry: 'Puducherry',
  },
};
