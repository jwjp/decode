import { decoders, decodeText } from './decoders.js';
import { decompress } from './decompress.js';
import { detectFormats } from './detect.js';
import { detectFileType } from './filetype.js';

const MAX_STEPS = 10;
// Steps are looked for while the user types, so longer text is not followed.
const MAX_LENGTH = 100_000;
const MAX_UNPACKED = 1_000_000;

// Returns the text in compressed bytes, or null if there is none.
async function unpackText(bytes, charset) {
  const { compression } = detectFileType(bytes) ?? {};
  if (!compression) return null;
  try {
    return decodeText(await decompress(bytes, compression, MAX_UNPACKED), charset);
  } catch {
    return null;
  }
}

// Follows text that was encoded more than once. Returns each step's format and input, first step first.
// A step with unpack: true also decompresses its result.
export async function findSteps(input, options = {}) {
  const steps = [];
  let text = input;
  while (steps.length < MAX_STEPS && text.length <= MAX_LENGTH) {
    const [format] = detectFormats(text);
    // Quotes around plain text are more likely part of the text than another layer.
    if (!format || (format === 'json' && !text.includes('\\'))) break;
    const step = { format, input: text };
    let result = null;
    try {
      result = decoders[format](text, options);
    } catch (error) {
      if (!error.bytes) break;
      result = await unpackText(error.bytes, options.charset);
      if (result !== null) step.unpack = true;
    }
    if (result === text) break;
    steps.push(step);
    // Bytes that are not text, such as an image, can only be the last result.
    if (result === null) break;
    text = result;
  }
  return steps;
}
