import '@fontsource-variable/dm-sans/index.css';
import '@fontsource-variable/noto-sans-kr/index.css';
import '@fontsource/dm-mono/latin-400.css';
import './style.css';
import { copy, encodeFormats, formats, modeCopy } from './content.js';
import { charsets, decoders } from './decoders.js';
import { detectFormats } from './detect.js';
import { bytesToHex, encoders } from './encoders.js';
import { detectFileType } from './filetype.js';
import { inspectJwt } from './jwt.js';
import { pageDescription, pageIntro, pagePath, pageTitle, parsePath } from './pages.js';
import { renderApp, renderGuide, renderHeading } from './template.js';

const app = document.querySelector('#app');
const BASE = import.meta.env.BASE_URL;
// pageFormat is null on the home page, which does not belong to one format.
let { language, format: pageFormat } = parsePath(location.pathname.slice(BASE.length));
if (language === 'en' && !pageFormat) {
  // Other addresses say which language they are in, so only the main page follows the saved choice.
  try {
    if (localStorage.getItem('decode.language') === 'ko') language = 'ko';
  } catch {
    // The site still works when storage is unavailable.
  }
}
let selected = pageFormat ?? 'url';
let mode = 'decode';
let inputValue = '';
let decoded = '';
// The bytes of a decoded result that is not text.
let binary = null;
let plusAsSpace = true;
let spaceAsPlus = true;
let urlSafe = false;
let charset = 'utf-8';
let previewUrl;
let pendingUpdate;

// Longer input is converted after a pause in typing so that the page stays responsive.
const INSTANT_LIMIT = 100_000;
const UPDATE_DELAY = 200;
const MAX_SUGGESTIONS = 3;
// Laying out the hex of a large file would freeze the page.
const MAX_BYTES_SHOWN = 10_000;
const MAX_TEXT_SHOWN = 200_000;
const BYTE_FORMATS = new Set(['url', 'base64', 'hex', 'binary']);

function countCharacters(text) {
  let count = 0;
  for (const _ of text) count += 1;
  return count;
}

function setLanguage(nextLanguage) {
  if (language === nextLanguage) return;
  language = nextLanguage;
  try {
    localStorage.setItem('decode.language', language);
  } catch {
    // A private browsing session may not allow storage.
  }
  render();
  app.querySelector(`[data-language="${language}"]`).focus();
}

// Keeps the address in step with the language and format. Input text is never put in the address.
function updateHead() {
  const page = { language, format: pageFormat };
  document.documentElement.lang = language;
  document.title = pageTitle(page, mode);
  document.querySelector('meta[name="description"]').content = pageDescription(page, mode);
  const path = BASE + pagePath(page);
  if (location.pathname !== path) history.replaceState(null, '', path);
}

function render() {
  clearTimeout(pendingUpdate);
  const t = copy[language];
  const m = modeCopy[language][mode];
  app.innerHTML = renderApp({ page: { language, format: pageFormat }, mode, selected, base: BASE });
  updateHead();

  const grid = app.querySelector('.format-grid');
  const input = app.querySelector('#input');
  const output = app.querySelector('#output');
  const copyButton = app.querySelector('#copy-button');
  const useResultButton = app.querySelector('#use-result-button');
  const suggestions = app.querySelector('#suggestions');
  const hint = app.querySelector('.keyboard-hint');
  const saveButton = app.querySelector('#save-button');
  const preview = app.querySelector('#preview');
  const charsetOption = app.querySelector('#charset-option');
  const charsetSelect = app.querySelector('#charset');
  const plusOption = app.querySelector('#plus-option');
  const spaceOption = app.querySelector('#space-option');
  const spaceCheckbox = app.querySelector('#space-as-plus');
  const urlSafeOption = app.querySelector('#url-safe-option');
  const urlSafeCheckbox = app.querySelector('#url-safe');
  const plusCheckbox = app.querySelector('#plus-as-space');
  const status = app.querySelector('#result-status');
  const inputCount = app.querySelector('#input-count');
  const outputCount = app.querySelector('#output-count');
  const tokenDetails = app.querySelector('#token-details');
  const help = app.querySelector('#format-help');

  function setStatus(dotClass, message) {
    // Leave an unchanged status alone so that screen readers do not repeat it on every keystroke.
    if (status.textContent === message && status.firstChild.className === `small-dot ${dotClass}`) return;
    const dot = document.createElement('span');
    dot.className = `small-dot ${dotClass}`;
    status.replaceChildren(dot, document.createTextNode(message));
  }

  function setCopyLabel(label, icon) {
    const symbol = document.createElement('span');
    symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = icon;
    copyButton.replaceChildren(document.createTextNode(`${label} `), symbol);
  }

  function updateFormat() {
    const format = mode === 'encode' ? encodeFormats[selected][language] : formats.find((item) => item.id === selected)[language];
    input.placeholder = format.placeholder;
    charsetOption.hidden = mode !== 'decode' || !BYTE_FORMATS.has(selected);
    plusOption.hidden = mode !== 'decode' || selected !== 'url';
    spaceOption.hidden = mode !== 'encode' || selected !== 'url';
    urlSafeOption.hidden = mode !== 'encode' || selected !== 'base64';
    help.textContent = format.description + (mode === 'decode' && selected === 'jwt' ? ` ${t.signatureNote}` : '');
  }

  function selectFormat(id) {
    selected = id;
    pageFormat = id;
    const page = { language, format: id };
    updateHead();
    app.querySelector('#page-heading').innerHTML = renderHeading(page, mode);
    app.querySelector('#page-intro').textContent = pageIntro(page, mode);
    app.querySelector('#guide').innerHTML = renderGuide(page, BASE);
    grid.querySelectorAll('.format-card').forEach((card) => card.setAttribute('aria-pressed', String(card.dataset.format === id)));
    updateFormat();
    updateResult();
  }

  // Several formats can fit the same text, so suggest them instead of switching automatically.
  function updateSuggestions() {
    const detected = mode === 'decode' && inputValue.length <= INSTANT_LIMIT ? detectFormats(inputValue) : [];
    const ids = detected[0] === selected ? [] : detected.filter((id) => id !== selected).slice(0, MAX_SUGGESTIONS);
    hint.hidden = ids.length > 0;
    // Unchanged suggestions stay in place so that screen readers do not repeat them.
    if (suggestions.dataset.ids === ids.join()) return;
    suggestions.dataset.ids = ids.join();
    suggestions.replaceChildren(...(ids.length ? [document.createTextNode(t.suggestion)] : []), ...ids.map((id) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'suggestion';
      button.textContent = formats.find((item) => item.id === id)[language].name;
      button.addEventListener('click', () => {
        selectFormat(id);
        input.focus();
      });
      return button;
    }));
  }

  function describeDetail(detail) {
    if (detail.type !== 'time') return { text: t[detail.type], level: 'warning' };
    const parts = [];
    if (detail.time !== undefined) {
      parts.push(new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'long' }).format(detail.time));
    }
    if (detail.state !== 'info') parts.push(t.claimStates[detail.state]);
    const level = { info: '', valid: 'success', expired: 'failure' }[detail.state] ?? 'warning';
    return { label: `${t.claims[detail.claim]} (${detail.claim})`, text: parts.join(' · '), level };
  }

  function updateTokenDetails() {
    const details = mode === 'decode' && selected === 'jwt' && decoded ? inspectJwt(inputValue) : [];
    tokenDetails.hidden = !details.length;
    tokenDetails.replaceChildren(...details.map((detail) => {
      const { label, text, level } = describeDetail(detail);
      const item = document.createElement('li');
      const dot = document.createElement('span');
      dot.className = `small-dot ${level}`;
      item.append(dot);
      if (label) {
        const name = document.createElement('strong');
        name.textContent = label;
        item.append(name, ' ');
      }
      item.append(text);
      return item;
    }));
  }

  function convert() {
    return mode === 'encode' ? encoders[selected](inputValue, { spaceAsPlus, urlSafe }) : decoders[selected](inputValue, { plusAsSpace, charset });
  }

  // Keeps the exact text: reading it back from the textarea would turn CRLF into LF.
  function setInput(value) {
    inputValue = value;
    input.value = value;
    updateResult();
    input.focus();
  }

  function scheduleUpdate() {
    inputValue = input.value;
    if (inputValue.length <= INSTANT_LIMIT) {
      updateResult();
      return;
    }
    clearTimeout(pendingUpdate);
    copyButton.disabled = true;
    useResultButton.disabled = true;
    saveButton.disabled = true;
    setStatus('', t.converting);
    pendingUpdate = setTimeout(updateResult, UPDATE_DELAY);
  }

  function showBytes(bytes) {
    const type = detectFileType(bytes);
    binary = { bytes, type };
    decoded = bytesToHex(bytes);
    output.textContent = bytes.length > MAX_BYTES_SHOWN
      ? `${bytesToHex(bytes.subarray(0, MAX_BYTES_SHOWN))}\n\n${t.bytesTruncated(MAX_BYTES_SHOWN, bytes.length)}`
      : decoded;
    setStatus('warning', type ? t.fileFound(type.name) : t.bytesShown(charset.toUpperCase()));
  }

  function shownText(text) {
    if (text.length <= MAX_TEXT_SHOWN) return text;
    // Do not cut a surrogate pair in half.
    const end = /[\uD800-\uDBFF]/.test(text[MAX_TEXT_SHOWN - 1]) ? MAX_TEXT_SHOWN - 1 : MAX_TEXT_SHOWN;
    return `${text.slice(0, end)}\n\n${t.textTruncated}`;
  }

  function updatePreview() {
    URL.revokeObjectURL(previewUrl);
    preview.hidden = true;
    preview.replaceChildren();
    if (!binary?.type?.mime.startsWith('image/')) return;
    previewUrl = URL.createObjectURL(new Blob([binary.bytes], { type: binary.type.mime }));
    const image = document.createElement('img');
    image.alt = t.previewAlt;
    // Damaged images stay hidden.
    image.addEventListener('load', () => { preview.hidden = false; });
    image.src = previewUrl;
    preview.append(image);
  }

  function updateResult() {
    clearTimeout(pendingUpdate);
    binary = null;
    inputCount.textContent = t.count(countCharacters(inputValue));
    output.classList.remove('error');
    input.removeAttribute('aria-invalid');
    if (!inputValue) {
      decoded = '';
      output.textContent = m.outputEmpty;
      output.classList.add('empty');
      setStatus('', t.waiting);
    } else {
      try {
        decoded = convert();
        output.textContent = shownText(decoded) || t.emptyResult;
        output.classList.toggle('empty', !decoded);
        const hasBom = mode === 'decode' && decoded.startsWith('\uFEFF');
        setStatus('success', hasBom ? `${m.success} · ${t.bomNote}` : m.success);
      } catch (error) {
        output.classList.remove('empty');
        if (error.bytes) {
          showBytes(error.bytes);
        } else {
          decoded = '';
          output.textContent = mode === 'encode' ? m.error : (t.errors[error.code] || t.errors.unknown);
          output.classList.add('error');
          input.setAttribute('aria-invalid', 'true');
          setStatus('failure', m.failure);
        }
      }
    }
    outputCount.textContent = binary ? t.byteCount(binary.bytes.length) : t.count(countCharacters(decoded));
    copyButton.disabled = !decoded;
    useResultButton.disabled = !decoded || Boolean(binary);
    saveButton.disabled = !decoded;
    setCopyLabel(t.copy, '⧉');
    updateSuggestions();
    updateTokenDetails();
    updatePreview();
  }

  grid.querySelectorAll('.format-card').forEach((card) => {
    card.addEventListener('click', () => selectFormat(card.dataset.format));
  });

  app.querySelectorAll('[data-language]').forEach((button) => {
    button.addEventListener('click', () => setLanguage(button.dataset.language));
  });
  app.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      if (mode === button.dataset.mode) return;
      mode = button.dataset.mode;
      if (mode === 'encode' && selected === 'jwt') {
        selected = 'url';
        pageFormat = 'url';
      }
      render();
      app.querySelector(`[data-mode="${mode}"]`).focus();
    });
  });
  input.value = inputValue;
  input.addEventListener('input', scheduleUpdate);
  charsetSelect.append(...charsets.map((name) => new Option(name.toUpperCase(), name, false, name === charset)));
  charsetSelect.addEventListener('change', () => {
    charset = charsetSelect.value;
    updateResult();
  });
  plusCheckbox.checked = plusAsSpace;
  plusCheckbox.addEventListener('change', () => {
    plusAsSpace = plusCheckbox.checked;
    updateResult();
  });
  spaceCheckbox.checked = spaceAsPlus;
  spaceCheckbox.addEventListener('change', () => {
    spaceAsPlus = spaceCheckbox.checked;
    updateResult();
  });
  urlSafeCheckbox.checked = urlSafe;
  urlSafeCheckbox.addEventListener('change', () => {
    urlSafe = urlSafeCheckbox.checked;
    updateResult();
  });
  app.querySelector('#sample-button').addEventListener('click', () => {
    setInput(mode === 'encode' ? encodeFormats[selected][language].sample : formats.find((item) => item.id === selected)[language].sample);
  });
  app.querySelector('#clear-button').addEventListener('click', () => setInput(''));
  saveButton.addEventListener('click', () => {
    const link = document.createElement('a');
    const url = URL.createObjectURL(binary
      ? new Blob([binary.bytes], { type: binary.type?.mime ?? 'application/octet-stream' })
      : new Blob([decoded], { type: 'text/plain' }));
    link.href = url;
    link.download = `${mode}d.${binary ? binary.type?.extension ?? 'bin' : 'txt'}`;
    link.click();
    // The browser needs the URL until the download has started.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });
  useResultButton.addEventListener('click', () => setInput(decoded));
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(decoded);
      setCopyLabel(t.copied, '✓');
    } catch {
      setStatus('failure', t.copyFailed);
    }
  });

  updateFormat();
  updateResult();
}

render();
