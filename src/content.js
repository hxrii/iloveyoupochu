// ─────────────────────────────────────────────────────────────
//  Every word on the site lives here. Hari: change anything.
// ─────────────────────────────────────────────────────────────

export const NAME = 'Pochu';

// Every spot on the map.
export const SPOTS = {
  Calicut: [11.26, 75.78], Kannur: [11.87, 75.37], Varkala: [8.73, 76.71], Ooty: [11.41, 76.7], Coimbatore: [11.02, 76.96],
  Bangalore: [12.97, 77.59], Leh: [34.15, 77.58], Pangong: [33.75, 78.65], Delhi: [28.61, 77.23], Jaipur: [26.92, 75.79], Guruvayoor: [10.595, 76.039], Laos: [18.92, 102.45],
};

// In the order it happened. These chapters are told in pictures; only `name` is shown.
//   path: where the paper plane flies to get here.   leg: what it says on the way.
//   cue: where the "touch here" ring sits, in % of the screen.   alt: read out by screen readers.
export const PLACES = [
  { id: 'college', group: 'calicut', name: 'Calicut', path: ['Calicut'], cue: [60, 42], need: 3, alt: 'The two of us on the college steps: you in your white coat, me with my laptop.' },
  { id: 'scooty', group: 'calicut', name: 'Calicut', path: null, cue: [56, 48], need: 3, alt: 'You driving the scooty and me holding on behind, from your medical college to my campus gate.' },
  { id: 'fest', group: 'calicut', name: 'Calicut', path: null, cue: [50, 20], need: 3, alt: 'Fest night at NIT Calicut: Ragam lights, a Tathva robot, and drones drawing a heart.' },
  { id: 'concert', group: 'calicut', world: 'calicut', name: 'Calicut', path: null, cue: [60, 30], need: 3, alt: 'The two of us in the crowd at a concert on the beach.' },
  { id: 'beach', group: 'calicut', world: 'calicut', name: 'Calicut', path: null, cue: [40, 78], need: 3, alt: 'The two of us on Calicut beach at dusk, drawing hearts in the sand.' },
  { id: 'mandhi', group: 'calicut', name: 'Calicut', path: null, cue: [50, 68], need: 5, alt: 'The two of us sharing one enormous plate of mandhi.' },
  { id: 'varkala', name: 'Varkala', path: ['Calicut', 'Varkala'], leg: 'A trip from Calicut…', cue: [62, 60], need: 4, alt: 'The two of us kayaking through the mangroves.' },
  { id: 'ooty', group: 'ooty', name: 'Ooty', path: ['Calicut', 'Ooty'], leg: 'A new trip…', cue: [62, 40], need: 3, alt: 'A drone comes down over the tea hills and finds the toy train: you leaning out of the door, me filming you from a window in front.' },
  { id: 'pines', group: 'ooty', name: 'Ooty', path: null, cue: [56, 36], need: 3, alt: 'The two of us walking through the pine forest beside the lake.' },
  { id: 'pass', group: 'ladakh', name: 'Ladakh', path: ['Calicut', 'Leh'], leg: 'A new trip, a very long way up…', cue: [56, 42], need: 3, alt: 'A snow pass from the drone: giant white mountains, one road, and only our car.' },
  { id: 'ladakh', group: 'ladakh', name: 'Ladakh', path: null, cue: [52, 30], need: 9, alt: 'Frozen Pangong at night, a monastery, and nine bright stars that join into a heart.' },
  { id: 'delhi', name: 'Delhi', path: ['Leh', 'Delhi'], leg: 'And on the way home…', cue: [50, 55], wipe: true, need: 1, alt: 'A fogged window. Wipe it to find the two of us shopping in a Delhi market.' },
  { id: 'jaipur', group: 'jaipur', name: 'Rajasthan', path: ['Calicut', 'Jaipur'], leg: 'A new trip…', cue: [56, 26], need: 3, alt: 'The two of us flying kites from a rooftop below a Jaipur fort.' },
  { id: 'sheesh', group: 'jaipur', name: 'Rajasthan', path: null, cue: [66, 74], need: 4, alt: 'The two of us as tourists in Sheesh Mahal, one flame reflected in thousands of mirrors.' },
  { id: 'patrika', group: 'jaipur', name: 'Rajasthan', path: null, cue: [50, 46], need: 3, alt: 'The two of us under the painted arches of Patrika Gate.' },
  { id: 'coimbatore', name: 'Bangalore to Coimbatore', path: ['Calicut', 'Bangalore', 'Coimbatore'], leg: 'A new trip, with a long drive in it…', cue: [56, 24], need: 3, alt: 'Our car on the long drive, from night into day.' },
  { id: 'wonderla', group: 'wonderla', name: 'Wonderla', path: ['Kannur', 'Bangalore'], leg: 'College over. A new trip, from Kannur…', cue: [44, 78], need: 2, alt: 'Wonderla: the roller coaster, the giant swing, the drop tower and the water slides.' },
  { id: 'ride', group: 'wonderla', world: 'wonderla', name: 'Wonderla', path: null, cue: [60, 40], need: 3, alt: 'On the roller coaster, right behind the two of us, arms up through the loop.' },
  { id: 'grid', group: 'bangalore', name: 'Bangalore', path: null, cue: [44, 62], need: 4, alt: 'The two of us jumping on glowing tiles at Grid.' },
  { id: 'bowling', group: 'bangalore', world: 'grid', name: 'Bangalore', path: null, cue: [56, 46], need: 2, alt: 'Bowling a strike.' },
  { id: 'laser', group: 'bangalore', name: 'Bangalore', path: null, cue: [50, 40], need: 3, alt: 'The two of us slipping through a room of laser beams, switching off three locks to save the world.' },
  { id: 'bangalore', group: 'bangalore', name: 'Bangalore', path: null, cue: [78, 26], need: 3, alt: 'The two of us on a bench in Cubbon Park, under trees in blossom.' },
  { id: 'planetarium', group: 'bangalore', name: 'Bangalore', path: null, cue: [56, 30], need: 4, alt: 'The two of us in the planetarium, constellations drawing themselves overhead.' },
];

// The letter says very little. The sky does the rest.
export const LETTER = [
  'Every year, the Earth goes around the sun once.',
  'My life revolves around you, every moment.',
  'Sorry I was late. Happy New Year, Hridya.',
];

// Still to come. The best part of 2027.
//   Put the real date here when you want a live countdown, e.g. '2027-09-12T08:00:00+05:30'
export const WEDDING_DATE = null;
export const AHEAD = [
  {
    id: 'guruvayoor', tab: 'Our wedding', name: 'Coming up, later this year', path: ['Kannur', 'Guruvayoor'], leg: 'Now the part that hasn’t happened yet…',
    wish: 'This is the year I’ll marry you',
    cue: [24, 50], wipe: true,
    need: 5,
    next: 'And that evening?',
  },
  {
    id: 'reception', tab: 'The reception', name: 'Later that day, by the sea', path: null,
    wish: 'Then we’ll dance on a cliff',
    cue: [72, 62],
    need: 3,
    next: 'And after the wedding?',
  },
  {
    id: 'laos', tab: 'Laos', name: 'After the wedding', path: ['Guruvayoor', 'Laos'], leg: 'And then, just us…',
    wish: 'Then Laos, just you and me',
    cue: [52, 24],
    need: 3,
    next: 'Now look up',
  },
];

// The last chapter. She asks, and it keeps getting bigger.
export const LOVE = [
  { say: 'Go on, ask me', more: 'There’s one question left.', ask: 'How much do you love me?' },
  { say: 'This much', more: 'Arms all the way out.', ask: 'Only that much?' },
  { say: 'No, no. This much', more: 'The whole Earth, every road we’ve driven on it.', ask: 'Just one planet?' },
  { say: 'Okay, this much', more: 'The Sun, and everything that has ever gone around it.', ask: 'That’s it?' },
  { say: 'Wait. This much', more: 'The entire Milky Way. A few hundred billion stars.', ask: 'Hmm. Still small' },
  { say: 'I love you more than thaaaaat much', more: 'That’s the whole universe, Pochu. It never stops growing. Neither does this.', ask: null },
];
