import { book } from './book.ts';

export type Prize = { place: string; amount: number; note?: string };

export type Division = {
  name: string;
  ages: string;
  fee: number;
  prizes: Prize[];
};

export type ResultPlace = { rank: number; name: string };

export type ResultBoard = {
  division: string;
  ages: string;
  places: ResultPlace[];
  poster: string;
  posterWidth: number;
  posterHeight: number;
};

export type Event = {
  slug: string;
  name: string;
  shortName: string;
  kicker: string;
  date: string; // ISO date
  dateLabel: string;
  day: string;
  month: string;
  year: string;
  start: string;
  end: string;
  timeLabel: string;
  venue: string;
  venueShort: string;
  address: string;
  mapsQuery: string;
  status: 'upcoming' | 'past';
  poster?: string;
  posterWidth?: number;
  posterHeight?: number;
  divisions: Division[];
  results?: ResultBoard[];
  highlight: string;
  note?: string;
  ics?: string;
  recurrence?: string;
  detailsPending?: boolean;
  venuePending?: boolean;
  partner?: string;
  city?: string;
  region?: string;
};

/* `id` doubles as the icon name, so it is narrowed to the accounts the site has
   artwork for. */
export type SocialAccount = {
  id: 'facebook' | 'instagram' | 'youtube';
  label: string;
  href: string;
};

export const site = {
  name: 'Chess United',
  legalName: 'Chess United',
  tagline: 'Chess for everyone.',
  mission: 'CHESS UNITED is a Global Movement to promote CHESS ADVOCACY globally',
  description:
    'CHESS UNITED is a Global Movement to promote CHESS ADVOCACY globally.',
  city: 'San Fernando City',
  region: 'La Union',
  country: 'Philippines',
  groupName: 'CHESS UNITED – REGION 1 NETWORK',
  groupUrl: 'https://m.me/j/HytA8igzNnAWDEXo/?send_source=gc:qr_code_scan_c',
  /* Official club social accounts, run by the club's VA (Bryl).
     Leave a href as an empty string until the account exists — empty entries are
     hidden everywhere they are rendered, so nothing half-live is ever published. */
  social: [
    { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/chessunited.global' },
    { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/chessunited.global/' },
    { id: 'youtube', label: 'YouTube', href: '' },
  ] as SocialAccount[],
  nav: [
    { href: '/manila/', label: 'Manila' },
    { href: '/calendar/2027-01/', label: 'January 2027' },
    { href: '/school/', label: 'School' },
    { href: '/coaching/', label: 'Coaching' },
    { href: '/events/', label: 'Events' },
    { href: '/videos/', label: 'Videos' },
    { href: '/shop/', label: 'Merchandise' },
  ],
  moreNav: [
    { href: '/cube-united/', label: 'Cube United' },
    { href: '/team/', label: 'Team' },
    { href: '/about/', label: 'About' },
    { href: '/book/', label: 'Book' },
    { href: '/services/', label: 'Website services' },
    { href: '/membership/', label: 'Membership' },
    { href: '/gallery/', label: 'Gallery' },
    { href: '/partners/', label: 'Partner clubs' },
    { href: '/visit/', label: 'Visit' },
  ],
};

/* ---------------------------------------------------------------------------
   Club registration — player details and guests, acknowledged without a number.
   A printed card with the club lanyard is the club's ₱200 option.
   --------------------------------------------------------------------------- */
export const membership = {
  printFee: 200,
  printIncludes: 'The printed membership ID card and a club lanyard',
  cardPath: '/membership/?m=',
};

/* ---------------------------------------------------------------------------
   GCash — the club takes payment by QR scan, not by card. Buyers scan the
   club's GCash QR, then paste the 13-digit reference number from their receipt;
   a club officer matches it by hand before the entry or order is confirmed.
   --------------------------------------------------------------------------- */
export const gcash = {
  referenceLength: 13,
  instructions:
    'Scan the Chess United GCash QR, pay the exact amount, then copy the 13-digit reference number from your GCash receipt.',
};

/* ---------------------------------------------------------------------------
   Shipping — the club ships nationwide for now. `fee` is what each courier
   costs to add to an order; the club has not given the amounts yet, so a null
   fee is shown as quoted rather than guessed. The same numbers live in
   `functions/api/_catalog.js`, which is what actually prices an order.
   --------------------------------------------------------------------------- */
export type Courier = {
  id: string;
  label: string;
  note: string;
  fee: number | null;
};

export const couriers: Courier[] = [
  { id: 'lbc', label: 'LBC', note: 'Nationwide.', fee: null },
  { id: 'jt', label: 'J&T Express', note: 'Nationwide.', fee: null },
  { id: 'pickup', label: 'Pick up', note: 'Arrange with the club.', fee: 0 },
];


export const events: Event[] = [
  {
    slug: 'tournament-2-0',
    name: 'Chess United Tournament 2.0',
    shortName: 'Tournament 2.0',
    kicker: 'Completed',
    date: '2026-11-07',
    dateLabel: 'Saturday, 7 November 2026',
    day: '07',
    month: 'NOV',
    year: '2026',
    start: '10:00',
    end: '18:00',
    timeLabel: '10:00 AM – 6:00 PM',
    venue: 'Robinsons Mall La Union',
    venueShort: 'Robinsons Mall, San Fernando',
    address: 'Robinsons Place La Union, San Fernando City, La Union',
    mapsQuery: 'Robinsons Mall La Union, San Fernando City, La Union',
    status: 'past',
    poster: '/images/posters/tournament-2-0-900.webp',
    posterWidth: 900,
    posterHeight: 675,
    highlight: '₱5,000 Open champion',
    ics: '/calendar/chess-united-tournament-2-0.ics',
    divisions: [
      {
        name: 'Open Division',
        ages: '13 & above',
        fee: 350,
        prizes: [
          { place: 'Champion', amount: 5000, note: 'plus trophy' },
          { place: '2nd place', amount: 3000, note: 'plus medal' },
          { place: '3rd place', amount: 2000, note: 'plus medal' },
          { place: '4th place', amount: 1000 },
          { place: '5th place', amount: 700 },
          { place: '6th–10th place', amount: 500 },
          { place: 'Top Lady', amount: 500 },
          { place: 'Top Senior', amount: 500 },
          { place: 'Top Junior', amount: 500, note: '13–16 years old' },
          { place: 'Top San Fernando', amount: 500 },
          { place: 'Top La Union', amount: 500 },
        ],
      },
      {
        name: 'Kiddies Division',
        ages: '12 & below',
        fee: 300,
        prizes: [
          { place: 'Champion', amount: 3000, note: 'plus trophy' },
          { place: '2nd place', amount: 2000, note: 'plus medal' },
          { place: '3rd place', amount: 1000, note: 'plus medal' },
          { place: '4th place', amount: 700 },
          { place: '5th place', amount: 500 },
          { place: '6th–10th place', amount: 300 },
          { place: 'Youngest participant', amount: 300 },
        ],
      },
    ],
  },
  {
    // Keep the old slug so shared links and existing registration records survive.
    slug: 'super-mario-cup',
    name: 'Chess United Tournament 3.0',
    shortName: 'Tournament 3.0',
    kicker: 'Date & venue confirmed',
    date: '2026-12-12',
    dateLabel: 'Saturday, 12 December 2026',
    day: '12', month: 'DEC', year: '2026',
    start: '', end: '', timeLabel: 'Time to be announced',
    venue: 'SM City La Union', venueShort: 'SM City La Union',
    address: 'SM City La Union, San Fernando City, La Union',
    mapsQuery: 'SM City La Union, San Fernando City, La Union',
    status: 'upcoming', detailsPending: true,
    highlight: 'New poster coming soon',
    note: 'The tournament has moved to 12 December at SM City La Union. Register online. Standard fees: Open (Adult) ₱350, Kids ₱300; available offers are shown on the registration form. The official poster will confirm the time and remaining tournament details.',
    ics: '/calendar/chess-united-super-mario-cup.ics',
    divisions: [],
  },
  {
    slug: 'manila-december-19',
    name: 'Manila partner tournament · December 19',
    shortName: 'Manila partner tournament · Dec 19',
    kicker: '19 December · Manila',
    partner: 'Chess United Manila',
    date: '2026-12-19',
    dateLabel: 'Saturday, 19 December 2026',
    day: '19', month: 'DEC', year: '2026',
    start: '', end: '', timeLabel: 'Time to be announced',
    venue: 'Manila · Venue to be announced',
    venueShort: 'Manila · Venue to be announced',
    address: 'Manila, Metro Manila', mapsQuery: '',
    city: 'Manila', region: 'Metro Manila',
    status: 'upcoming', detailsPending: true, venuePending: true,
    divisions: [], highlight: 'Details coming soon',
    note: 'Chess United Manila is partnering with this tournament on December 19. The official tournament name, venue, time, organiser and registration details will be announced.',
    ics: '/calendar/chess-united-manila-december-19.ics',
  },
  {
    slug: 'manila-december-20',
    name: 'Manila partner tournament · December 20',
    shortName: 'Manila partner tournament · Dec 20',
    kicker: '20 December · Manila',
    partner: 'Chess United Manila',
    date: '2026-12-20',
    dateLabel: 'Sunday, 20 December 2026',
    day: '20', month: 'DEC', year: '2026',
    start: '', end: '', timeLabel: 'Time to be announced',
    venue: 'Manila · Venue to be announced',
    venueShort: 'Manila · Venue to be announced',
    address: 'Manila, Metro Manila', mapsQuery: '',
    city: 'Manila', region: 'Metro Manila',
    status: 'upcoming', detailsPending: true, venuePending: true,
    divisions: [], highlight: 'Details coming soon',
    note: 'Chess United Manila is partnering with this tournament on December 20. The official tournament name, venue, time, organiser and registration details will be announced.',
    ics: '/calendar/chess-united-manila-december-20.ics',
  },
  {
    slug: 'tournament-1-0',
    name: 'Chess United Tournament 1.0',
    shortName: 'Tournament 1.0',
    kicker: 'In the books',
    date: '2026-10-17',
    dateLabel: 'Saturday, 17 October 2026',
    day: '17',
    month: 'OCT',
    year: '2026',
    start: '10:00',
    end: '18:00',
    timeLabel: '10:00 AM – 6:00 PM',
    venue: 'Rovers Coffee',
    venueShort: 'Rovers Coffee, Lingsat',
    address:
      'Rovers Coffee, MacArthur Highway, opposite Saint Louis College, Barangay Lingsat, San Fernando City, La Union',
    mapsQuery: 'Rovers Coffee, MacArthur Highway, Lingsat, San Fernando City, La Union',
    status: 'past',
    poster: '/images/posters/tournament-1-0-900.webp',
    posterWidth: 900,
    posterHeight: 675,
    highlight: 'The first tournament day',
    divisions: [
      {
        name: 'Open Division',
        ages: '13 & above',
        fee: 300,
        prizes: [
          { place: 'Champion', amount: 3000, note: 'plus medal' },
          { place: '2nd place', amount: 2000, note: 'plus medal' },
          { place: '3rd place', amount: 1000, note: 'plus medal' },
          { place: '4th place', amount: 500 },
          { place: '5th place', amount: 500 },
          { place: 'Top Lady', amount: 300 },
        ],
      },
      {
        name: 'Kiddies Division',
        ages: '12 & below',
        fee: 250,
        prizes: [
          { place: 'Champion', amount: 2000, note: 'plus medal' },
          { place: '2nd place', amount: 1500, note: 'plus medal' },
          { place: '3rd place', amount: 700, note: 'plus medal' },
          { place: '4th place', amount: 500 },
          { place: '5th place', amount: 500 },
          { place: '6th–10th place', amount: 300 },
        ],
      },
    ],
    results: [
      {
        division: 'Open Division',
        ages: '13 & above',
        poster: '/images/posters/top10-open-900.webp',
        posterWidth: 900,
        posterHeight: 1273,
        places: [
          { rank: 1, name: 'Quiban Fernan' },
          { rank: 2, name: 'Subido Joel' },
          { rank: 3, name: 'Halabaso Adriel Josh' },
          { rank: 4, name: 'Dawa Abimelech' },
          { rank: 5, name: 'Agaton Conrado' },
          { rank: 6, name: 'Tadina Fernando' },
          { rank: 7, name: 'Dayap Larry' },
          { rank: 8, name: 'Cabading Verne Jules' },
          { rank: 9, name: 'Foronda Mario' },
          { rank: 10, name: 'Tadina Hector' },
        ],
      },
      {
        division: 'Kiddies Division',
        ages: '12 & below',
        poster: '/images/posters/top10-kiddies-900.webp',
        posterWidth: 900,
        posterHeight: 1273,
        places: [
          { rank: 1, name: 'Macaraig Jayniel Carl' },
          { rank: 2, name: 'Carreon Rhenzzell Charl' },
          { rank: 3, name: 'Agaton Hiraya Rocia' },
          { rank: 4, name: 'Cagdan Maxyne Jocheb' },
          { rank: 5, name: 'Lestino Drake Jordan' },
          { rank: 6, name: 'Laconsay Riannne' },
          { rank: 7, name: 'Lucio Andriel Judah' },
          { rank: 8, name: 'Abaya Ma. Antoinette Hope' },
          { rank: 9, name: 'Corre Kathaleyah' },
          { rank: 10, name: 'Laygo Jevaun Kyle' },
        ],
      },
    ],
  },
];

export type WeeklySession = {
  name: string;
  when: string;
  time: string;
  venue: string;
  address: string;
  mapsQuery: string;
  poster?: string;
  posterWidth?: number;
  posterHeight?: number;
  blurb: string;
};

/* The standing weekly table, published on the club's own poster. The second
   Saturday table the club used to run is no longer on the schedule. */
export const weeklySessions: WeeklySession[] = [
  {
    name: 'SM City La Union',
    when: 'Every Saturday',
    time: '10:00 AM – 2:00 PM',
    venue: 'SM City La Union',
    address: 'SM City La Union, San Fernando City, La Union',
    mapsQuery: 'SM City La Union, San Fernando City, La Union',
    blurb:
      'The weekly session: a four-hour table in the mall for kids, teens and adults, whether you are learning the moves or preparing for tournament day.',
  },
];

export const upcomingEvents = events.filter((e) => e.status === 'upcoming');

/** The recurring community session is featured separately from paid tournaments.
 * The calendar anchor is the first Saturday after the November schedule update;
 * recurrence keeps subsequent Saturdays available without a dated countdown.
 */
export const saturdayEvent: Event = {
  slug: 'saturday-chess',
  name: 'Saturday chess at SM City La Union',
  shortName: 'Saturday chess',
  kicker: 'Next up · Every Saturday',
  date: '2026-11-21',
  dateLabel: 'Every Saturday',
  day: 'SAT', month: 'WEEKLY', year: 'ALL AGES',
  start: '10:00', end: '14:00', timeLabel: '10:00 AM – 2:00 PM',
  venue: weeklySessions[0].venue,
  venueShort: weeklySessions[0].venue,
  address: weeklySessions[0].address,
  mapsQuery: weeklySessions[0].mapsQuery,
  poster: weeklySessions[0].poster,
  posterWidth: weeklySessions[0].posterWidth,
  posterHeight: weeklySessions[0].posterHeight,
  status: 'upcoming', divisions: [], highlight: 'Kids, teens & adults',
  recurrence: 'FREQ=WEEKLY;BYDAY=SA',
  ics: '/calendar/chess-united-saturday-chess.ics',
};

export const saturdayJsonLd = (origin: string) => ({
  '@context': 'https://schema.org', '@type': 'SportsEvent',
  name: saturdayEvent.name,
  description: 'Community chess for kids, teens and adults. Every Saturday, 10:00 AM–2:00 PM, at SM City La Union.',
  url: new URL('/events/#saturday-chess', origin).href,
  image: new URL('/images/partners/sm-city-la-union-blue-1200.webp', origin).href,
  eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
  eventSchedule: {
    '@type': 'Schedule', repeatFrequency: 'P1W', byDay: 'https://schema.org/Saturday',
    startTime: '10:00:00', endTime: '14:00:00', scheduleTimezone: 'Asia/Manila',
  },
  location: { '@type': 'Place', name: saturdayEvent.venue,
    address: { '@type': 'PostalAddress', streetAddress: saturdayEvent.address,
      addressLocality: 'San Fernando City', addressRegion: 'La Union', addressCountry: 'PH' } },
  organizer: { '@type': 'Organization', name: site.name, url: origin },
});

/* `id` is the key the order form posts and the key `functions/api/_catalog.js`
   prices server-side. The two lists must stay in step. `sizes` is the list of
   sizes a buyer chooses on the card; the price is the same for every size. */
export type MerchItem = {
  id: string;
  name: string;
  price: number;
  note?: string;
  sizes?: string[];
};
export type MerchGroup = { name: string; blurb: string; items: MerchItem[] };

export const merch: MerchGroup[] = [
  {
    name: 'Apparel',
    blurb: 'Club colours for tournament day and everywhere else.',
    items: [
      { id: 'tshirt', name: 'Cotton T-shirt', price: 300, sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
      { id: 'polo-shirt', name: 'Polo shirt', price: 500 },
      { id: 'sublimation-shirt', name: 'Sublimation shirt', price: 600 },
      { id: 'cap', name: 'Cap', price: 150 },
    ],
  },
  {
    name: 'Chess gear',
    blurb: 'The kit that earns its place in the bag.',
    items: [
      { id: 'chess-set', name: 'Chess set', price: 800 },
      { id: 'tumbler', name: 'Tumbler', price: 250 },
      { id: 'mug', name: 'Mug', price: 120 },
      { id: 'magic-mug', name: 'Magic mug', price: 180 },
      { id: 'mousepad', name: 'Mousepad', price: 100 },
      { id: 'lanyard', name: 'Lanyard', price: 100 },
      { id: 'member-id', name: 'Member ID', price: 100 },
    ],
  },
  {
    name: 'Desk & study',
    blurb: 'For the player who studies the game away from the board.',
    items: [
      { id: 'wall-clock', name: 'Wall clock', price: 275 },
      { id: 'table-clock', name: 'Table clock', price: 250 },
      { id: 'notebook', name: 'Notebook', price: 150 },
      { id: 'pen', name: 'Pen', price: 50 },
    ],
  },
  {
    name: 'Small things',
    blurb: 'Pocket-sized club spirit.',
    items: [
      { id: 'hand-fan', name: 'Hand fan', price: 120 },
      { id: 'pocket-mirror', name: 'Pocket mirror', price: 75 },
      { id: 'keychain', name: 'Keychain', price: 50 },
      { id: 'ref-magnet', name: 'Ref magnet', price: 50 },
      { id: 'stickers', name: 'Stickers', price: 5 },
    ],
  },
  {
    name: 'Books',
    blurb: 'Chess Mastery by Ricky Shetty, Founder of Chess United.',
    items: [{ id: 'chess-mastery', name: book.title, price: book.price, note: `By ${book.author}. Global release: ${book.releaseLabel} at ${book.venue}.` }],
  },
];

/* ---------------------------------------------------------------------------
   Confirmed but not yet published in full: the club has announced the date and
   venue, and the divisions, fees and poster follow. Deliberately kept out of
   `events` so no unannounced prize money or entry fee is ever shown.
   --------------------------------------------------------------------------- */
export type AnnouncedEvent = {
  slug: string;
  name: string;
  date: string;
  dateLabel: string;
  month: string;
  year: string;
  venue: string;
  address: string;
  mapsQuery: string;
  note: string;
};

export const announcedEvents: AnnouncedEvent[] = [
  {
    slug: 'sm-la-union',
    name: 'Chess United Tournament — SM La Union',
    date: '2026-12-12',
    dateLabel: 'Saturday, 12 December 2026',
    month: 'DEC',
    year: '2026',
    venue: 'SM City La Union',
    address: 'SM City La Union, San Fernando City, La Union',
    mapsQuery: 'SM City La Union, San Fernando City, La Union',
    note: 'Date and venue confirmed by the club. Divisions, entry fees and prizes are announced with the official poster.',
  },
];


// Community partners supplied separately from the Tournament 1.0 tier poster.
export const communityPartners = [
  "Chess Player’s Parents Association of the Philippines (CPPAP)",
  'Trainer Fish Chess Academy',
  'Central La Union Chess Knights',
  'Signs, Wonders and Miracles',
  'Love God and Thy Neighbor Fellowship',
  'Freedom in Christ Center Fellowship Bangcusay Inc.',
];

export const partnerTiers = [
  {
    tier: 'King',
    partners: [
      'Province of La Union',
      'City of San Fernando, La Union',
      'SM City La Union',
      'CSI Mall La Union',
      'Manna Mall',
      'Rovers',
      'Let There Be Matcha',
    ],
  },
  {
    tier: 'Queen',
    partners: [
      'Hon. Mario Eduardo C. Ortega, MDA',
      'Hon. Hermenegildo "Dong" A. Gualberto',
      'Aloha Cares',
      'Rotary',
      'Lions International',
      'Philippine Eagles',
    ],
  },
  {
    tier: 'Knight',
    partners: ['Freedom Church', 'Influencers United', 'Healthy Globe', 'Daddy Blogger', 'Rickyshetty'],
  },
  {
    tier: 'Bishop',
    partners: ['Media & Vloggers', 'Elyuscraper', '101.7 Love Radio'],
  },
  {
    tier: 'Rook',
    partners: ['Metro Vision Customized Printing', 'TARP KO', 'Fixel Printing Services', 'Channel Print'],
  },
];

/* Chess United GLOBAL — the network behind the local club.
   Marker positions are percentages of the 1600x800 equirectangular map in
   public/images/world-map.svg (generated by scripts/make_world_map.mjs). */
export type GlobalHub = {
  location: string;
  role: string;
  blurb: string;
};

export type GlobalNetwork = {
  name: string;
  where: string;
  status: 'active' | 'building';
  marker: string;
  note: string;
};

export const globalHubs: GlobalHub[] = [
  { location: 'San Fernando City, La Union', role: 'Asian HQ', blurb: 'The home table: weekly Saturdays in the mall and every tournament division.' },
  { location: 'Vancouver, Canada', role: 'North American HQ', blurb: 'The founding hub that carries the club across the Pacific.' },
  { location: 'Bombay, India', role: 'South Asian HQ', blurb: 'Building the network where the game has been played for a thousand years.' },
];

export const globalNetworks: GlobalNetwork[] = [
  { name: 'CU Luzon Network', where: 'Luzon, Philippines', status: 'active', marker: 'luzon', note: 'The strongest regional network — anchored by Region 1 and San Fernando City.' },
  { name: 'CU Visayas Network', where: 'Samar and Cebu, Philippines', status: 'building', marker: 'visayas', note: 'Taking shape in Samar and Cebu.' },
  { name: 'CU Mindanao Network', where: 'General Santos, Philippines', status: 'building', marker: 'mindanao', note: 'Taking shape in General Santos.' },
];

export const globalMarkers: Record<string, { x: number; y: number }> = {
  vancouver: { x: 15.8, y: 22.62 },
  'san-fernando': { x: 83.42, y: 40.77 },
  bombay: { x: 70.23, y: 39.4 },
  jerusalem: { x: 59.78, y: 32.35 },
  luzon: { x: 83.61, y: 41.89 },
  visayas: { x: 84.44, y: 43.89 },
  mindanao: { x: 84.75, y: 46.17 },
};

export type TeamMember = { name: string; role: string; photo?: string; photoAlt?: string };
export type TeamGroup = { id: string; title: string; members: TeamMember[] };

export const teamGroups: TeamGroup[] = [
  {
    id: 'founder', title: 'Founder', members: [
      { name: 'Ricky Shetty', role: 'Founder' },
    ],
  },
  {
    id: 'marketing', title: 'Marketing team', members: [
      { name: 'Ram Martínez', role: 'Website Designer' },
      { name: 'Bryldon Bico', role: 'VA Manager & Social Media Manager' },
      { name: 'Michelle Morales Jolo', role: 'VA (Graphic Designer)' },
      { name: 'Marck Paolo Casuga Mallare', role: 'Media Team – Photo & Video' },
      { name: 'Lacuata Rivera Eugene', role: 'Drone Pilot & DJI Video Editor' },
      { name: 'Jayvee Amigable', role: 'Video Team' },
      { name: 'Noel Infante', role: 'Official Photographer' },
      { name: 'Jomz delos Reyes', role: 'Sound & Lighting' },
      { name: 'Nheall Arish', role: 'Chess United Visayas Director' },
      { name: 'Eddie Vicente', role: 'Chess Vlogger, DJ & Promotional Partner' },
      { name: 'Joel Subido', role: 'Promotional Partner' },
      { name: 'Joan Del', role: 'Print Partner – Uniforms, IDs, Lanyards, Notebooks, Trophies, Medals, Merchandise' },
    ],
  },
  {
    id: 'production-events', title: 'Book production & tournaments', members: [
      { name: 'Ken', role: 'VA (Book Producer)' },
      { name: 'Blair', role: 'Judges Team' },
    ],
  },
];


export const formatPeso = (amount: number) =>
  '₱' + amount.toLocaleString('en-PH');

export const mapsUrl = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/* Google's event template opens in the visitor's browser and files the event
   under whichever Google account is already signed in — the closest a static
   site gets to "add to my calendar". Anyone who lives in a different calendar
   app takes the .ics instead. */
const utcStamp = (date: string, time: string) => {
  const utc = new Date(`${date}T${time}:00+08:00`);
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${utc.getUTCFullYear()}${pad(utc.getUTCMonth() + 1)}${pad(utc.getUTCDate())}` +
    `T${pad(utc.getUTCHours())}${pad(utc.getUTCMinutes())}00Z`
  );
};

export const googleCalendarUrl = (event: Event, link: string) => {
  const fees = event.divisions
    .map((division) => `${division.name} (${division.ages}) registration ${formatPeso(division.fee)}`)
    .join('; ');
  const nextDay = new Date(`${event.date}T00:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const dates = event.detailsPending
    ? `${event.date.replaceAll('-', '')}/${nextDay.toISOString().slice(0, 10).replaceAll('-', '')}`
    : `${utcStamp(event.date, event.start)}/${utcStamp(event.date, event.end)}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.name,
    dates,
    details: `${event.dateLabel}, ${event.timeLabel} at ${event.venue}. ${fees ? fees + '. ' : ''}${link}`,
    location: event.address,
    ctz: 'Asia/Manila',
  });
  if(event.recurrence)params.set('recur','RRULE:'+event.recurrence);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};
