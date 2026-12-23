// Road signs drawn as SVG, with the quiz that uses them.
const tri = i => `<path d="M50 8 94 86H6z" fill="#fff" stroke="#d3141f" stroke-width="10" stroke-linejoin="round"/>${i}`, ring = i => `<circle cx="50" cy="50" r="41" fill="#fff" stroke="#d3141f" stroke-width="11"/>${i}`, blue = i => `<circle cx="50" cy="50" r="46" fill="#0a56a8"/>${i}`, slash = '<path d="M21 21 79 79" stroke="#d3141f" stroke-width="10"/>';
const S = {
  stop: '<path d="M30 4h40l26 26v40L70 96H30L4 70V30z" fill="#d3141f"/><text x="50" y="61" text-anchor="middle" font-family="Overpass" font-weight="900" font-size="31" fill="#fff">STOP</text>',
  give: '<path d="M50 92 6 14h88z" fill="#fff" stroke="#d3141f" stroke-width="11" stroke-linejoin="round"/>',
  noentry: '<circle cx="50" cy="50" r="46" fill="#d3141f"/><path d="M18 41h64v18H18z" fill="#fff"/>',
  bump: tri('<path d="M24 74h52c-10-3-14-20-26-20S34 71 24 74z"/>'),
  fifty: ring('<text x="50" y="64" text-anchor="middle" font-family="Overpass" font-weight="900" font-size="40">50</text>'),
  round: blue([0, 120, 240].map(a => `<g transform="rotate(${a} 50 50)"><path d="M31.6 34.6A24 24 0 0 1 60 28" fill="none" stroke="#fff" stroke-width="9"/><path d="M58 17 77 34 53 40z" fill="#fff"/></g>`).join('')),
  uturn: ring('<path d="M38 74V44a12 12 0 0 1 24 0v14" fill="none" stroke="#111" stroke-width="9"/><path d="m51 56h22L62 71z"/>' + slash),
  lights: tri('<rect x="41" y="34" width="18" height="44" rx="5"/><circle cx="50" cy="42" r="5" fill="#d3141f"/><circle cx="50" cy="56" r="5" fill="#ffb400"/><circle cx="50" cy="70" r="5" fill="#0a9a4a"/>'),
};
export const svg = (k, label = '') => `<svg viewBox="0 0 100 100" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${S[k]}</svg>`;
export const QS = [
  ['stop', 'You reach this sign and the road looks empty.', ['Slow down and roll through', 'Stop fully, look, then go', 'Hoot and go'], 1, 'A stop sign means a full stop every time, even with nobody around.'],
  ['give', 'What does this sign ask you to do?', ['Give way to traffic on the other road', 'Stop for five seconds', 'Speed up to join'], 0, 'Give way: you only stop if somebody is coming.'],
  ['round', 'At a roundabout in Kenya, who goes first?', ['Traffic coming from your left', 'The bigger vehicle', 'Traffic already on it, coming from your right'], 2, 'We drive on the left, so give way to traffic from your right.'],
  ['noentry', 'You see this at the end of a street.', ['You may enter slowly', 'No vehicles may enter here', 'Parking is full'], 1, 'No entry. It is usually the wrong end of a one-way street.'],
  ['fifty', 'What is the 50 telling you?', ['The fastest you may drive here', 'The slowest you may drive here', '50 metres to the junction'], 0, 'Red ring signs give orders. This one sets the top speed.'],
  ['bump', 'What should you do here?', ['Swerve around it', 'Slow down before you reach it', 'Brake while on top of it'], 1, 'Do your braking before the bump, then roll over it.'],
  ['uturn', 'What is not allowed here?', ['Overtaking', 'Turning left', 'Turning back the way you came'], 2, 'No U-turn. Go on and find a safe place to turn.'],
  ['lights', 'What is coming up?', ['Traffic lights', 'A railway crossing', 'A police check'], 0, 'A red triangle warns you. Get ready to stop.'],
];
