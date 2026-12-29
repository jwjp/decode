const digits58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
// The whole value is one number, so the time grows with the square of the length.
const MAX_LENGTH = 10_000;

// Converts between number bases, most significant digit first. Zeros at the start are kept.
function convertBase(source, from, to) {
  if (source.length > MAX_LENGTH) throw Object.assign(new Error('base58TooLong'), { code: 'base58TooLong' });
  let zeros = 0;
  while (zeros < source.length && source[zeros] === 0) zeros += 1;
  const result = [];
  for (let index = zeros; index < source.length; index += 1) {
    let carry = source[index];
    for (let position = 0; position < result.length; position += 1) {
      carry += result[position] * from;
      result[position] = carry % to;
      carry = Math.floor(carry / to);
    }
    for (; carry; carry = Math.floor(carry / to)) result.push(carry % to);
  }
  return [...new Array(zeros).fill(0), ...result.reverse()];
}

export function bytesToBase58(bytes) {
  return convertBase(bytes, 256, 58).map((digit) => digits58[digit]).join('');
}

// Returns null if the text is not Base58.
export function base58ToBytes(input) {
  const values = [...input.replace(/\s/g, '')].map((character) => digits58.indexOf(character));
  return !values.length || values.includes(-1) ? null : Uint8Array.from(convertBase(values, 58, 256));
}
