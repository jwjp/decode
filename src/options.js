// Options of the converters. Each one is shown only where it changes the result.
const byteFormats = ['url', 'base64', 'hex', 'binary', 'quoted-printable'];

// The label is a key of the texts in content.js. Every option except charset is a checkbox.
export const optionControls = [
  { name: 'charset', label: 'charset', initial: 'utf-8', mode: 'decode', formats: byteFormats },
  { name: 'plusAsSpace', label: 'plusAsSpace', initial: true, mode: 'decode', formats: ['url'] },
  { name: 'spaceAsPlus', label: 'spaceAsPlus', initial: true, mode: 'encode', formats: ['url'] },
  { name: 'surrogatePairs', label: 'surrogatePairs', initial: false, mode: 'encode', formats: ['unicode'] },
  { name: 'urlSafe', label: 'urlSafe', initial: false, mode: 'encode', formats: ['base64'] },
  { name: 'separateBytes', label: 'separateBytes', initial: true, mode: 'encode', formats: ['hex', 'binary'] },
  { name: 'emailHeader', label: 'emailHeader', initial: false, mode: 'encode', formats: ['quoted-printable'] },
];

export function initialOptions() {
  return Object.fromEntries(optionControls.map(({ name, initial }) => [name, initial]));
}

export function isOptionShown(control, mode, format) {
  return control.mode === mode && control.formats.includes(format);
}
