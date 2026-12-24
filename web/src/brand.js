// The colours a foundation can pick: [hex, name, text on it].
export const COLOURS = [
  ['#FFCE1B', 'Yellow', '#0E2A21'], ['#1B7F47', 'Green', '#FFFFFF'], ['#0B4F8A', 'Blue', '#FFFFFF'],
  ['#C8372D', 'Red', '#FFFFFF'], ['#F28A1E', 'Orange', '#0E2A21'], ['#FFFFFF', 'White', '#0E2A21'],
];

// Put this on the style of an element, and everything inside it takes the foundation's colour.
export function brandVars(hex) {
  const [colour, , on] = COLOURS.find(c => c[0] === hex) || COLOURS[0];
  const dark = on === '#FFFFFF', white = colour === '#FFFFFF';
  return {
    '--brand': colour, '--on-brand': on,
    '--brand-alert': dark ? '#FFFFFF' : '#8C1D0C', // an error message on the colour
    '--brand-button': white ? '#0E2A21' : colour, '--on-button': white ? '#FFFFFF' : on, // a button on a white page
    '--nav-on': dark ? '#FFFFFF' : colour, '--nav-off': dark || white ? '#9DB5AB' : '#FFFFFF', // the bar of the phone app
    '--brand-line': dark ? colour : '#0E2A21', // a thin shape on white
    '--brand-edge': white ? '0 0 0 2px #DCE5E0' : 'none',
  };
}
