// Options of the converters. Each one is shown only where it changes the result.
const byteFormats = ['url', 'base64', 'base32', 'hex', 'binary', 'quoted-printable', 'base58', 'ascii85'];

// The names are also keys of the texts in content.js. Every option except charset is a checkbox.
export const optionControls = [
  { name: 'charset', initial: 'utf-8', mode: 'decode', formats: byteFormats },
  { name: 'plusAsSpace', initial: true, mode: 'decode', formats: ['url'] },
  { name: 'koreanMorse', initial: false, mode: 'decode', formats: ['morse'] },
  { name: 'spaceAsPlus', initial: true, mode: 'encode', formats: ['url'] },
  // Shown when the result is JSON, whatever the format is.
  { name: 'prettyJson', initial: false },
  { name: 'surrogatePairs', initial: false, mode: 'encode', formats: ['unicode'] },
  { name: 'urlSafe', initial: false, mode: 'encode', formats: ['base64'] },
  { name: 'separateBytes', initial: true, mode: 'encode', formats: ['hex', 'binary'] },
  { name: 'emailHeader', initial: false, mode: 'encode', formats: ['quoted-printable'] },
];

export function initialOptions() {
  return Object.fromEntries(optionControls.map(({ name, initial }) => [name, initial]));
}

export function isOptionShown(control, mode, format) {
  return control.mode === mode && Boolean(control.formats?.includes(format));
}
