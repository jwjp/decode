import { decoders } from './decoders.js';
import { detectFormats } from './detect.js';

const MAX_STEPS = 10;

// Follows text that was encoded more than once. Returns each step's format and input, first step first.
export function findSteps(input, options) {
  const steps = [];
  let text = input;
  while (steps.length < MAX_STEPS) {
    const [format] = detectFormats(text);
    // Quotes around plain text are more likely part of the text than another layer.
    if (!format || (format === 'json' && !text.includes('\\'))) break;
    let result = null;
    try {
      result = decoders[format](text, options);
    } catch (error) {
      // Bytes that are not text, such as an image, can only be the last result.
      if (!error.bytes) break;
    }
    if (result === text) break;
    steps.push({ format, input: text });
    if (result === null) break;
    text = result;
  }
  return steps;
}
