import { bytesToHex } from './encoders.js';
import { detectFileType } from './filetype.js';

// Laying out the hex of a large file, or very long text, would freeze the page.
const MAX_BYTES_SHOWN = 10_000;
const MAX_TEXT_SHOWN = 200_000;

function shorten(text, note) {
  if (text.length <= MAX_TEXT_SHOWN) return text;
  // Do not cut a surrogate pair in half.
  const end = /[\uD800-\uDBFF]/.test(text[MAX_TEXT_SHOWN - 1]) ? MAX_TEXT_SHOWN - 1 : MAX_TEXT_SHOWN;
  return `${text.slice(0, end)}\n\n${note}`;
}

export function setDotStatus(element, dotClass, message) {
  // Leave an unchanged status alone so that screen readers do not repeat it on every keystroke.
  if (element.textContent === message && element.firstChild?.className === `small-dot ${dotClass}`) return;
  if (!message) {
    element.replaceChildren();
    return;
  }
  const dot = document.createElement('span');
  dot.className = `small-dot ${dotClass}`;
  element.replaceChildren(dot, document.createTextNode(message));
}

// Shows a result, its status, and an image preview. It holds no result of its own.
export function createResultView(root, t) {
  const output = root.querySelector('#output');
  const status = root.querySelector('#result-status');
  const preview = root.querySelector('#preview');
  let previewUrl;

  const setStatus = (dotClass, message) => setDotStatus(status, dotClass, message);

  function show(text, { empty = false, error = false } = {}) {
    output.textContent = text;
    output.classList.toggle('empty', empty);
    output.classList.toggle('error', error);
    URL.revokeObjectURL(previewUrl);
    preview.hidden = true;
    preview.replaceChildren();
  }

  function showPreview(bytes, type) {
    previewUrl = URL.createObjectURL(new Blob([bytes], { type: type.mime }));
    const image = document.createElement('img');
    image.alt = t.previewAlt;
    // Damaged images stay hidden.
    image.addEventListener('load', () => { preview.hidden = false; });
    image.src = previewUrl;
    preview.append(image);
  }

  return {
    setStatus,
    showEmpty(message) {
      show(message, { empty: true });
      setStatus('', t.waiting);
    },
    showText(text, message) {
      show(shorten(text, t.textTruncated) || t.emptyResult, { empty: !text });
      setStatus('success', message);
    },
    showError(text, message) {
      show(text, { error: true });
      setStatus('failure', message);
    },
    // Returns the file type, or null if it is not a known one.
    showBytes(bytes, charset) {
      const type = detectFileType(bytes);
      show(bytes.length > MAX_BYTES_SHOWN
        ? `${bytesToHex(bytes.subarray(0, MAX_BYTES_SHOWN))}\n\n${t.bytesTruncated(MAX_BYTES_SHOWN, bytes.length)}`
        : bytesToHex(bytes));
      setStatus('warning', type ? t.fileFound(type.name) : t.bytesShown(charset.toUpperCase()));
      if (type?.mime.startsWith('image/')) showPreview(bytes, type);
      return type;
    },
  };
}
