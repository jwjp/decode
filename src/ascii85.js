const START = 0x21;

export function bytesToAscii85(bytes) {
  let result = '';
  for (let index = 0; index < bytes.length; index += 4) {
    const length = Math.min(4, bytes.length - index);
    let value = 0;
    for (let offset = 0; offset < 4; offset += 1) value = value * 256 + (bytes[index + offset] ?? 0);
    if (!value && length === 4) {
      result += 'z';
      continue;
    }
    let group = '';
    for (let digit = 0; digit < 5; digit += 1) {
      group = String.fromCharCode(START + (value % 85)) + group;
      value = Math.floor(value / 85);
    }
    result += group.slice(0, length + 1);
  }
  return `<~${result}~>`;
}

// Returns null if the text is not Ascii85. The <~ and ~> around it are optional.
export function ascii85ToBytes(input) {
  const text = input.replace(/\s/g, '').replace(/^<~/, '').replace(/~>$/, '');
  const bytes = [];
  let index = 0;
  while (index < text.length) {
    if (text[index] === 'z') {
      bytes.push(0, 0, 0, 0);
      index += 1;
      continue;
    }
    const group = text.slice(index, index + 5);
    if (group.length < 2 || /[^!-u]/.test(group)) return null;
    let value = 0;
    for (let digit = 0; digit < 5; digit += 1) value = value * 85 + (digit < group.length ? group.charCodeAt(digit) - START : 84);
    if (value > 0xffffffff) return null;
    for (let offset = 0; offset < group.length - 1; offset += 1) bytes.push(Math.floor(value / 256 ** (3 - offset)) % 256);
    index += 5;
  }
  return Uint8Array.from(bytes);
}
