import type { EventRow } from './eventTime';

// Public calendar picks checked December 19, 2026. Distinct local IDs keep these
// out of account writes. Only returned as upcoming when the live calendar is empty.
type PickInfo = Pick<EventRow, 'title' | 'category' | 'price_type' | 'location_name' | 'location_address' |
  'start_time' | 'ticket_url' | 'description' | 'organizer_name'> & {
    slug: string; neighborhood?: string; image_url?: string; end_time?: string;
  };

const symphony = {
  organizer_name: 'Jacksonville Symphony',
  location_name: 'Jacksonville Center for the Performing Arts',
  location_address: '300 Water St, Jacksonville, FL 32202',
  price_type: 'paid', neighborhood: 'downtown',
};

const beaches = {
  organizer_name: 'Beaches Fine Arts Series',
  location_name: "St. Paul’s by-the-Sea Episcopal Church",
  location_address: '465 11th Ave N, Jacksonville Beach, FL 32250',
  category: 'music', price_type: 'free', neighborhood: 'jacksonville-beach',
};

const picks: PickInfo[] = [
  {
    ...symphony, slug: 'nutcracker-matinee-2026-12-19', category: 'family',
    title: 'First Coast Nutcracker matinée',
    start_time: '2026-12-19T14:00:00-05:00',
    description: 'The Jacksonville Symphony plays Tchaikovsky’s score for this local ballet production. The box office also lists a Saturday evening performance and a Sunday matinée.',
    ticket_url: 'https://my.jaxsymphony.org/nutcracker-26',
    image_url: 'https://visit-jacksonville.imgix.net/images/1200x800-TNEW-graphics_25-26-SP04-1.jpg?auto=compress%2Cformat&fit=max&position=50%2050&q=80&w=768&s=08d9735780ea9176fd51f6b4ed3d69ae',
  },
  {
    ...symphony, slug: 'messiah-2026-12-19', category: 'music',
    title: 'Handel’s Messiah',
    start_time: '2026-12-19T19:30:00-05:00',
    description: 'Courtney Lewis conducts the Jacksonville Symphony, soloists and chorus downtown. Check the box office for the additional Sunday performance.',
    ticket_url: 'https://my.jaxsymphony.org/messiah-26',
    image_url: 'https://visit-jacksonville.imgix.net/images/1200x800-Specials_SP04.jpg?auto=compress%2Cformat&fit=max&position=50%2050&q=80&w=768&s=a8805ff59c02c4417a1b324880165d69',
  },
  {
    slug: 'hoops-showdown-2026-12-20', category: 'sports',
    title: 'Jacksonville Hoops Showdown',
    start_time: '2026-12-20T13:00:00-05:00',
    description: 'Florida State takes on Houston in men’s college basketball at the arena. Check the venue page for tickets and parking.',
    ticket_url: 'https://www.jaxevents.com/event/fsu-vs-houston:-jacksonville-hoops-showdown-presented-by-visit-jax/tm_1axzkfagkd6mv7h/',
    location_name: 'VyStar Veterans Memorial Arena',
    location_address: '300 A Philip Randolph Blvd, Jacksonville, FL 32202',
    organizer_name: null, price_type: 'paid', neighborhood: 'downtown',
  },
  {
    slug: 'zouk-2027-01-05', category: 'arts', price_type: 'free',
    title: 'Brazilian Zouk for beginners',
    start_time: '2027-01-05T19:30:00-05:00',
    description: 'Register for a free first lesson. You can come on your own and start with the basics.',
    organizer_name: 'Duval Zouk', location_name: 'Pestle & Potions', neighborhood: 'mandarin',
    location_address: '3410 Kori Rd, Jacksonville, FL 32257',
    ticket_url: 'https://events.jacksonville.gov/all-events/events/free-brazilian-zouk-beginner-class-duval-zouk-beginner-track', image_url: 'https://events.jacksonville.gov/getmedia/5ce4e562-876b-4d5f-88ff-9a0c2c33aa25/5B938904-8A59-4E60-A504-343438D09965.png',
  },
  {
    slug: 'mlk-breakfast-2027-01-15', category: 'community', price_type: 'paid',
    title: '40th annual Martin Luther King Jr. Breakfast',
    start_time: '2027-01-15T07:00:00-05:00', end_time: '2027-01-15T09:30:00-05:00',
    description: 'The city’s annual breakfast honors Dr. King’s work. The formal program begins at 8 a.m. with keynote speaker Heather McGhee.',
    organizer_name: 'City of Jacksonville', location_name: 'Prime F. Osborn III Convention Center',
    location_address: '1000 Water St, Jacksonville, FL 32204', neighborhood: 'downtown',
    ticket_url: 'https://events.jacksonville.gov/special-events/martin-luther-king-jr-breakfast', image_url: 'https://events.jacksonville.gov/getmedia/db7c0e53-8870-4403-a539-a0ef3f767f03/MLK27_Theme-Art_1920x1080-copy-15@3x.png?width=512&height=288&ext=.png',
  },
  {
    ...beaches, slug: 'galvin-2027-01-24', title: 'Galvin Cello Quartet',
    start_time: '2027-01-24T16:00:00-05:00',
    description: 'The Galvin Cello Quartet returns to Jacksonville Beach for an afternoon concert in the Beaches Fine Arts Series.',
    ticket_url: 'https://events.jacksonville.gov/all-events/events/beaches-fine-arts-series-presents-galvin-cello-quartet', image_url: 'https://events.jacksonville.gov/getmedia/085014ee-e4e3-4166-8f76-89ea25b21c98/5%20Galvin%20Cello%20Quartet.jpg',
  },
  {
    ...beaches, slug: 'wang-2027-02-12', title: 'Angel Stanislav Wang',
    start_time: '2027-02-12T19:00:00-05:00',
    description: 'Pianist Angel Stanislav Wang performs in Jacksonville Beach as part of the Beaches Fine Arts Series.',
    ticket_url: 'https://events.jacksonville.gov/all-events/events/beaches-fine-arts-series-presents-angel-stanislav-wang', image_url: 'https://events.jacksonville.gov/getmedia/b833ad59-f2b6-46b6-b7c8-bc10c16151f9/6%20Angel%20Stanislav%20Wang%202.JPG',
  },
];

export const eventPicks = picks.map(({neighborhood, ...pick}): EventRow & { area?: string } => ({
  ...pick, id: 'listing-' + pick.slug, slug: 'listing-' + pick.slug,
  neighborhood_id: null, area: neighborhood, external_id: null, source_type: 'curated',
  end_time: pick.end_time ?? null, image_url: pick.image_url ?? null, short_description: pick.description,
  price_min: null, price_max: null, organizer_id: null, save_count: null, view_count: null,
  created_at: null, updated_at: null, status: 'approved', is_featured: false,
}));
