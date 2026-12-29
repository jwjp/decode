// Deeper levels are not indented further. Otherwise a short text such as "[[[[…" could take gigabytes.
const MAX_INDENT = 50;

// Reports whether the text is a JSON object or array. Other values gain nothing from formatting.
export function isJsonDocument(text) {
  if (!/^\s*[{[]/.test(text)) return false;
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

// Indents JSON without rebuilding its values, so large integers keep every digit.
// The source must already be valid JSON.
export function formatJson(source) {
  const tokens = source.match(/"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g);
  let depth = 0;
  let result = '';
  const newline = () => `\n${'  '.repeat(Math.min(depth, MAX_INDENT))}`;

  tokens.forEach((token, index) => {
    if (token === '{' || token === '[') {
      depth += 1;
      result += token;
      if (tokens[index + 1] !== '}' && tokens[index + 1] !== ']') result += newline();
    } else if (token === '}' || token === ']') {
      depth -= 1;
      if (tokens[index - 1] !== '{' && tokens[index - 1] !== '[') result += newline();
      result += token;
    } else if (token === ',') {
      result += `,${newline()}`;
    } else if (token === ':') {
      result += ': ';
    } else {
      result += token[0] === '"' ? JSON.stringify(JSON.parse(token)) : token;
    }
  });
  return result;
}
