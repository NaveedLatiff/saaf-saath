// Sample data from the design. Every name, number and kilo here is made up.
export const ORG = { slug: 'roshan-karachi', name: 'Roshan Karachi Trust', app: 'Saaf Saath', colour: '#FFCE1B', headline: 'Every second Sunday, one wall gets its colour back' };

// The places on the foundation's page. A tag is a tree, and the server writes its day.
export const PLACES = [
  { image: 't1', pos: '50% 60%', alt: 'A clean painted wall', text: 'School wall, clean since Sunday' },
  { image: 's2', pos: '50% 50%', alt: 'A young neem in a guard', tag: '0412' },
  { image: 'w3', pos: '40% 50%', alt: 'Grown trees shading a pavement', text: 'Bahadurabad, planted 2021' },
  { image: 'g1', pos: '40% 70%', alt: 'Sorted recycling', text: 'Empress Market, sorted monthly' },
];

export const REPORT = {
  year: 2026,
  wrong: 'Nine trees died, five of them in one row with shallow soil. The Gulshan drain filled again in three weeks, so we go back on 10 January with a truck.',
  after: '3,190 kg went to the landfill on town trucks. 1,190 kg was sorted and sold. That paid for the gloves and bags of the next four events.',
};

export const TEAM = [
  ['Sana Mirza', 'admin', 'Programme head'],
  ['Imran Qureshi', 'admin', 'Field manager'],
  ['Maryam Aziz', 'viewer', 'Reports only'],
];

// name, level the foundation gave, events, hours, day they last came
export const PEOPLE = [
  ['Bilal Ahmed', 'Organiser', 10, 41, '2026-10-18'],
  ['Rabia Khan', 'Organiser', 9, 38, '2026-10-28'],
  ['Usman Tariq', 'Organiser', 8, 30, '2026-10-18'],
  ['Hira Saleem', 'Leader', 7, 27, '2026-11-29'],
  ['Zainab Iqbal', 'Leader', 6, 24, '2026-12-13'],
  ['Sana Yousuf', '', 5, 19, '2026-12-13'],
  ['Danish Rafiq', '', 5, 18, '2026-11-29'],
  ['Faraz Ali', '', 5, 17, '2026-12-13'],
  ['Noor Fatima', '', 5, 16, '2026-12-13'],
  ['Owais Memon', '', 5, 15, '2026-11-29'],
  ['Ayesha Siddiqui', '', 3, 9, '2026-10-28'],
  ['Hamza Sheikh', '', 1, 3, '2026-12-13'],
];
export const PEOPLE_TOTAL = 214;
export const FIRST = ['Kashif', 'Sidra', 'Taha', 'Mahnoor', 'Faizan', 'Areeba', 'Saad', 'Iqra', 'Adeel', 'Hina', 'Junaid', 'Laiba', 'Waqas', 'Mehwish'];
export const LAST = ['Raza', 'Hussain', 'Baig', 'Malik', 'Shaikh', 'Abbasi', 'Lodhi', 'Jamal', 'Farooqi', 'Ansari', 'Nadeem', 'Haider', 'Soomro', 'Baloch', 'Mirani'];

// day, kind, name, place, people who came, kilos, organiser, map x, map y
export const PAST = [
  ['2026-02-08', 'Clean', 'Lyari lane 4', 'Lyari', 38, 210, 'Bilal Ahmed', 240, 560],
  ['2026-03-15', 'Clean', 'Model Colony park', 'Model Colony', 52, 340, 'Bilal Ahmed', 1000, 520],
  ['2026-03-29', 'Plant', 'Neem in Nazimabad', 'Nazimabad', 24, null, 'Bilal Ahmed', 340, 260],
  ['2026-04-19', 'Clean', 'Korangi No. 5 school', 'Korangi No. 5', 47, 290, 'Bilal Ahmed', 840, 330],
  ['2026-04-26', 'Plant', 'Neem in Bahadurabad', 'Bahadurabad', 22, null, 'Bilal Ahmed', 480, 380],
  ['2026-05-10', 'Clean', 'Sea View, north end', 'Sea View', 96, 480, 'Bilal Ahmed', 200, 330],
  ['2026-06-07', 'Clean', 'Gulshan drain, first go', 'Gulshan Block 7', 31, 150, 'Bilal Ahmed', 720, 572],
  ['2026-08-23', 'Clean', 'After the rain, Nazimabad', 'Nazimabad', 88, 390, 'Bilal Ahmed', 380, 264],
  ['2026-09-19', 'Plant', 'Neem in Gulshan', 'Gulshan Block 7', 20, null, 'Rabia Khan', 700, 350],
  ['2026-09-20', 'Clean', 'World Cleanup Day, Saddar', 'Saddar', 104, 610, 'Bilal Ahmed', 340, 405],
  ['2026-10-18', 'Sort', 'Empress Market sorting', 'Empress Market', 66, 670, 'Usman Tariq', 268, 475],
  ['2026-10-28', 'Plant', 'Neem in Korangi', 'Korangi No. 5', 12, null, 'Rabia Khan', 900, 520],
  ['2026-11-29', 'Clean', 'Clifton Block 5 lane', 'Clifton Block 5', 62, 620, 'Hira Saleem', 440, 480],
  ['2026-12-13', 'Clean', 'Orangi market road', 'Orangi', 56, 620, 'Zainab Iqbal', 588, 207],
];

export const NEXT = [
  { day: '2026-12-27', kind: 'Clean', name: 'Clear the school wall', place: 'Nazimabad No. 3', x: 320, y: 233, coming: 42, capacity: 60, status: 'open', by: 'Bilal Ahmed', image: 'w0', pos: '40% 80%',
    need: 'Gloves and bags are there. The town truck takes everything at 11:30.', hauler: ['Town truck', 'Rashid', '1128'],
    permission: 'The school asked us', ok: 1, at: '11:30', spot: 'behind the girls school', bring: 'A full bottle of water, a cap, and shoes you can wash.', supplies: 'Gloves, 120 bags, a first aid box, and tea at 10.', safety: 'Gloves for 60, first aid box, glass goes to leaders' },
  { day: '2027-01-03', kind: 'Plant', name: 'Plant twelve neem', place: 'Bahadurabad, Lane 6', x: 468, y: 365, coming: 9, capacity: 12, status: 'open', by: 'Rabia Khan', image: 's2', pos: '50% 40%',
    need: 'Each tree goes to a school, a shop or a mosque that promised to water it.', hauler: ['Waterer', 'Lane 6 shopkeepers', ''],
    permission: 'Town parks office, number 118', ok: 1, bring: 'A full bottle of water, a cap, and shoes you can wash.', supplies: 'Saplings, guards, spades and water.', safety: 'Pits are dug the day before' },
  { day: '2027-01-10', kind: 'Sort', name: 'Sort the market heap', place: 'Empress Market', x: 268, y: 475, coming: 18, capacity: 40, status: 'open', by: 'Usman Tariq', image: 'g1', pos: '40% 78%',
    need: 'Plastic, paper, metal. The kabari weighs it and buys the next gloves.', hauler: ['Kabari only', 'Aslam', ''],
    permission: 'Market union', ok: 1, at: '11:00', spot: 'tower side', bring: 'A full bottle of water, a cap, and shoes you can wash.', supplies: 'Thick gloves, bags and a first aid box.', safety: 'Thick gloves, no medical waste' },
  // Waits for the foundation's yes. Approving it is a step in the demo.
  { day: '2027-01-10', kind: 'Clean', name: 'Drain behind the park', place: 'Gulshan Block 7', x: 720, y: 330, coming: 0, capacity: 60, status: 'waiting', by: 'Hira Saleem', image: 't0', pos: '50% 72%',
    need: 'Boots needed. Nobody goes into the water.', hauler: ['Town truck', 'Waseem', '1128'],
    permission: 'Letter from the Gulshan town office', ok: 1, at: '12:00', bring: 'Boots, a full bottle of water, and clothes that can get dirty.', supplies: 'Gloves, rakes, bags and a first aid box.', safety: 'Boots on the list, nobody enters the water' },
  { day: '2027-01-17', kind: 'Plant', name: 'Shade for the bus stop', place: 'Korangi No. 5', x: 900, y: 520, coming: 12, capacity: 20, status: 'open', by: 'Rabia Khan', image: 'w2', pos: '30% 74%',
    need: 'The pits are dug on Saturday. We plant on Sunday.', hauler: ['Waterer', 'Korangi Tech', ''],
    permission: 'Town parks office', ok: 1, bring: 'A full bottle of water, a cap, and shoes you can wash.', supplies: 'Saplings, guards, spades and water.', safety: 'Pits are dug the day before' },
  // Nobody is named to take the waste, so this one cannot be approved.
  { day: '2027-01-24', kind: 'Clean', name: 'Beach after the weekend', place: 'Sea View, north end', x: 200, y: 330, coming: 0, capacity: 100, status: 'waiting', by: 'Danish Rafiq', image: 'w0', pos: '20% 82%', time: '07:30',
    need: 'Low tide at 8 am. Bring a cap and water.', hauler: ['', '', ''],
    permission: 'Asked the board on 20 December, no answer yet', ok: 0, bring: 'A full bottle of water, a cap, and shoes you can wash.', supplies: 'Gloves, bags and a first aid box.', safety: 'Low tide at 8 am, first aid box on the list' },
];

// Teams of the first event: who leads, and what they lift
export const LEADERS = ['Hira', 'Usman', 'Zainab', 'Faraz', 'Danish', 'Sana'];

export const TREE_HOMES = ['Nazimabad Girls College', 'Lane 6 shopkeepers', 'Jamia Masjid Noor', 'Korangi Tech', 'Gulshan Campus', 'City Pharmacy'];
export const TREE_PEOPLE = ['Ayesha', 'Hamza', 'Sana', 'Faraz', 'Noor', 'Owais', 'Rabia', 'Hira', 'Kashif', 'Sidra'];
export const TREE_PLACES = ['Nazimabad', 'Bahadurabad, Lane 6', 'Korangi No. 5', 'Gulshan Block 7'];
export const FIRST_TREE = 294;
export const TREE_COUNT = 120;
export const DEAD_TREES = [7, 19, 23, 38, 44, 57, 63, 71, 90];
export const isLateTree = i => i > 84 && i < 118 && i % 2 === 0 && i !== 90;
// first tree of each planting morning
export const PLANTINGS = [[0, '2026-03-29'], [42, '2026-04-26'], [84, '2026-09-19'], [118, '2026-10-28']];
