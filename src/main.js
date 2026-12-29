import '@fontsource-variable/dm-sans/index.css';
import '@fontsource/dm-mono/latin-400.css';
import './style.css';
import { copy, encodeFormats, formats, modeCopy } from './content.js';
import { charsets, decoders, decodeText, parseToken } from './decoders.js';
import { decompress } from './decompress.js';
import { detectFormats } from './detect.js';
import { byteEncoders, bytesToHex, encoders } from './encoders.js';
import { createCharacterView } from './character-view.js';
import { createGallery } from './gallery.js';
import { formatJson, isJsonDocument } from './json.js';
import { inspectJwt } from './jwt.js';
import { canVerify, verifyJwt } from './jwt-verify.js';
import { canPlayMorse, playMorse } from './morse-sound.js';
import { initialOptions, isOptionShown, optionControls } from './options.js';
import { pageDescription, pageIntro, pagePath, pageTitle, parsePath } from './pages.js';
import { createResultView, setDotStatus } from './result-view.js';
import { findSteps } from './steps.js';
import { renderApp, renderGuide, renderHeading } from './template.js';
import { showTokenDetails } from './token-details.js';

// The Korean font has over 100 font-face rules, so its CSS must not delay the first paint.
import('@fontsource-variable/noto-sans-kr/index.css');

const app = document.querySelector('#app');
const BASE = import.meta.env.BASE_URL;
// pageFormat is null on the home pages, which do not belong to one format.
let { language, format: pageFormat, mode } = parsePath(location.pathname.slice(BASE.length));
if (language === 'en' && !pageFormat && mode === 'decode') {
  // Other addresses say which language they are in, so only the main page follows the saved choice.
  try {
    if (localStorage.getItem('decode.language') === 'ko') language = 'ko';
  } catch {
    // The site still works when storage is unavailable.
  }
}
let selected = pageFormat ?? 'url';
let inputValue = '';
// A file to encode, as { name, bytes }. It takes the place of the input text.
let file = null;
// Goes up whenever the input changes, so that a file that finishes loading late is ignored.
let inputVersion = 0;
let decoded = '';
// The bytes and file type of a decoded result that is not text.
let binary = null;
// Values of the option controls, which are kept when the page is drawn again.
const options = initialOptions();
// Steps found by "Decode all steps", and the one on screen. Any other change to the input or format clears them.
let steps = [];
let currentStep = 0;
let pendingUpdate;
// Goes up with every new result, so that slower work on an old one is dropped.
let resultVersion = 0;
// Stops the Morse code that is playing. Null when nothing plays.
let stopSound = null;
// The key for checking a JWT. It is kept only in memory.
const verification = { key: '', secretIsBase64: false };
// Receives files dropped anywhere on the page. render() replaces it.
let openFile;

// Longer input is converted after a pause in typing so that the page stays responsive.
const INSTANT_LIMIT = 100_000;
const UPDATE_DELAY = 200;
const MAX_SUGGESTIONS = 3;
const MAX_FILE_SIZE = 20_000_000;

function countCharacters(text) {
  let count = 0;
  for (const _ of text) count += 1;
  return count;
}

// Returns null if the bytes are not UTF-8 text.
function readText(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
}

function currentPage() {
  return { language, format: pageFormat, mode };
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

function setMode(nextMode) {
  if (mode === nextMode) return;
  mode = nextMode;
  steps = [];
  if (mode === 'encode' && selected === 'jwt') {
    selected = 'url';
    pageFormat = 'url';
  }
  if (file) {
    // Only encoding works on files, but the text of one can still be decoded.
    inputValue = readText(file.bytes) ?? '';
    file = null;
  }
  inputVersion += 1;
  render();
  app.querySelector(`[data-mode="${mode}"]`).focus();
}

// Keeps the address in step with the language, format, and mode. Input text is never put in the address.
function updateHead() {
  const page = currentPage();
  document.documentElement.lang = language;
  document.title = pageTitle(page);
  document.querySelector('meta[name="description"]').content = pageDescription(page);
  const setAddress = (link, target) => { link.href = new URL(BASE + pagePath(target), link.href).href; };
  setAddress(document.querySelector('link[rel="canonical"]'), page);
  document.querySelectorAll('link[hreflang]').forEach((link) => {
    setAddress(link, { ...page, language: link.hreflang === 'ko' ? 'ko' : 'en' });
  });
  const path = BASE + pagePath(page);
  if (location.pathname !== path) history.replaceState(null, '', path);
}

function convert() {
  if (mode === 'decode') return decoders[selected](inputValue, options);
  if (!file) return encoders[selected](inputValue, options);
  if (byteEncoders[selected]) return byteEncoders[selected](file.bytes, options);
  const text = readText(file.bytes);
  if (text === null) throw Object.assign(new Error(), { code: 'fileNotText' });
  return encoders[selected](text, options);
}

function saveResult() {
  const link = document.createElement('a');
  const url = URL.createObjectURL(binary
    ? new Blob([binary.bytes], { type: binary.type?.mime ?? 'application/octet-stream' })
    : new Blob([decoded], { type: 'text/plain' }));
  link.href = url;
  link.download = `${mode}d.${binary ? binary.type?.extension ?? 'bin' : 'txt'}`;
  link.click();
  // The browser needs the URL until the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Draws the whole page. This runs once at the start and again when the language or mode changes.
function render() {
  clearTimeout(pendingUpdate);
  stopSound?.();
  const charactersOpen = app.querySelector('#characters')?.open;
  const t = copy[language];
  const m = modeCopy[language][mode];
  app.innerHTML = renderApp({ page: currentPage(), selected, base: BASE });
  updateHead();

  const $ = (selector) => app.querySelector(selector);
  const view = createResultView(app, t);
  const input = $('#input');
  const copyButton = $('#copy-button');
  const useResultButton = $('#use-result-button');
  const saveButton = $('#save-button');
  const showGallery = createGallery($('#gallery'), t, language, (id) => {
    selectFormat(id);
    input.focus();
  });
  const allStepsButton = $('#all-steps-button');
  const showCharacters = createCharacterView($('#characters'), t);
  $('#characters').open = Boolean(charactersOpen);
  const soundButton = $('#sound-button');
  const decompressButton = $('#decompress-button');
  const suggestions = $('#suggestions');
  const fileInput = $('#file-input');

  function setCopyLabel(label, icon) {
    const symbol = document.createElement('span');
    symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = icon;
    copyButton.replaceChildren(document.createTextNode(`${label} `), symbol);
  }

  function updateFormat() {
    // The dots of Braille are hard to tell apart at the usual size.
    input.classList.toggle('dots', selected === 'braille' && mode === 'decode');
    $('#output').classList.toggle('dots', selected === 'braille' && mode === 'encode');
    const format = mode === 'encode' ? encodeFormats[selected][language] : formats.find((item) => item.id === selected)[language];
    input.placeholder = file ? t.fileLoaded(file.name) : format.placeholder;
    for (const control of optionControls.filter(({ formats: used }) => used)) {
      $(`[data-option="${control.name}"]`).hidden = !isOptionShown(control, mode, selected);
    }
    $('#format-help').textContent = format.description + (mode === 'decode' && selected === 'jwt' ? ` ${t.signatureNote}` : '');
  }

  function selectFormat(id) {
    selected = id;
    pageFormat = id;
    const page = currentPage();
    updateHead();
    $('#page-heading').innerHTML = renderHeading(page);
    $('#page-intro').textContent = pageIntro(page);
    $('#guide').innerHTML = renderGuide(page, BASE);
    app.querySelectorAll('.format-card').forEach((card) => card.setAttribute('aria-pressed', String(card.dataset.format === id)));
    updateFormat();
    updateResult();
  }

  async function offerAllSteps() {
    const version = resultVersion;
    const found = await findSteps(inputValue, options);
    if (version !== resultVersion) return;
    // One step that also decompresses does more than the format alone.
    allStepsButton.hidden = found.length < 2 && !found[0]?.unpack;
    if (allStepsButton.hidden) return;
    $('.keyboard-hint').hidden = true;
    allStepsButton.textContent = t.decodeAll(found.length);
    allStepsButton.onclick = () => {
      // Long input may have changed without a new result yet.
      if (found[0].input !== inputValue) return;
      steps = found;
      showStep(found.length - 1);
      input.focus();
    };
  }

  // Several formats can fit the same text, so suggest them instead of switching automatically.
  function updateSuggestions() {
    const detected = mode === 'decode' && inputValue.length <= INSTANT_LIMIT ? detectFormats(inputValue) : [];
    const ids = detected[0] === selected ? [] : detected.filter((id) => id !== selected).slice(0, MAX_SUGGESTIONS);
    $('.keyboard-hint').hidden = ids.length > 0;
    if (detected.length && !steps.length) offerAllSteps();
    else allStepsButton.hidden = true;
    // Unchanged suggestions stay in place so that screen readers do not repeat them.
    if (suggestions.dataset.ids === ids.join()) return;
    suggestions.dataset.ids = ids.join();
    suggestions.replaceChildren(...(ids.length ? [document.createTextNode(t.suggestion)] : []), ...ids.map((id) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'suggestion';
      button.textContent = formats.find((item) => item.id === id)[language].name;
      button.addEventListener('click', () => {
        steps = [];
        selectFormat(id);
        input.focus();
      });
      return button;
    }));
  }

  function showStep(index) {
    currentStep = index;
    inputVersion += 1;
    inputValue = steps[index].input;
    input.value = inputValue;
    selectFormat(steps[index].format);
  }

  function updateSteps() {
    const list = $('#steps');
    list.hidden = !steps.length;
    list.replaceChildren(...steps.map((step, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'step';
      if (index === currentStep) button.setAttribute('aria-current', 'step');
      const name = document.createElement('strong');
      name.textContent = formats.find((item) => item.id === step.format)[language].name;
      button.append(name, ' ', step.input.slice(0, 80));
      button.addEventListener('click', () => {
        showStep(index);
        list.children[index].firstChild.focus();
      });
      const item = document.createElement('li');
      item.append(button);
      return item;
    }));
  }

  // Shows what the function returns, or the error or bytes that it throws.
  function showResult(getText, message) {
    resultVersion += 1;
    decoded = '';
    binary = null;
    let isJson = false;
    try {
      decoded = getText();
      isJson = mode === 'decode' && selected !== 'jwt' && isJsonDocument(decoded);
      if (isJson && options.prettyJson) decoded = formatJson(decoded);
      const hasBom = mode === 'decode' && decoded.startsWith('\uFEFF');
      view.showText(decoded, hasBom ? `${message} · ${t.bomNote}` : message);
    } catch (error) {
      if (error.bytes) {
        binary = { bytes: error.bytes, type: view.showBytes(error.bytes, options.charset) };
        decoded = bytesToHex(error.bytes);
      } else {
        view.showError(t.errors[error.code] ?? m.error, m.failure);
        input.setAttribute('aria-invalid', 'true');
      }
    }
    $('[data-option="prettyJson"]').hidden = !isJson;
    updateResultControls();
  }

  function updateResultControls() {
    $('#output-count').textContent = binary ? t.byteCount(binary.bytes.length) : t.count(countCharacters(decoded));
    copyButton.disabled = !decoded;
    useResultButton.disabled = !decoded || Boolean(binary);
    saveButton.disabled = !decoded;
    setCopyLabel(t.copy, '⧉');
    decompressButton.hidden = !binary?.type?.compression;
    if (!decompressButton.hidden) decompressButton.textContent = t.decompress(binary.type.name);
    updateSoundButton();
    // Decoded text may hide characters that cause trouble elsewhere.
    showCharacters(mode === 'encode' ? inputValue : binary ? '' : decoded);
  }

  function updateSoundButton() {
    stopSound?.();
    soundButton.hidden = selected !== 'morse' || !decoded || !canPlayMorse();
    soundButton.textContent = t.playSound;
  }

  function toggleSound() {
    if (stopSound) {
      stopSound();
      return;
    }
    soundButton.textContent = t.stopSound;
    stopSound = playMorse(mode === 'encode' ? decoded : inputValue, () => {
      stopSound = null;
      soundButton.textContent = t.playSound;
    });
  }

  async function decompressResult({ focus = true } = {}) {
    const { bytes, type } = binary;
    const version = resultVersion;
    try {
      const unpacked = await decompress(bytes, type.compression);
      if (version !== resultVersion) return;
      showResult(() => decodeText(unpacked, options.charset), t.decompressed(type.name));
      if (focus) input.focus();
    } catch (error) {
      if (version === resultVersion) view.setStatus('failure', t.errors[error.code] ?? m.error);
    }
  }

  function updateTokenDetails() {
    const token = mode === 'decode' && selected === 'jwt' && decoded ? parseToken(inputValue) : null;
    showTokenDetails($('#token-details'), token ? inspectJwt(inputValue) : [], t, language);
    $('#verify').hidden = !token || !canVerify(token);
    if ($('#verify').hidden) return;
    $('#verify-base64-option').hidden = !token.sections[0].value.alg.startsWith('HS');
    updateVerification();
  }

  async function updateVerification() {
    const version = resultVersion;
    const { key, secretIsBase64 } = verification;
    if (!key.trim()) {
      setDotStatus($('#verify-status'), '', '');
      return;
    }
    let outcome;
    try {
      const matches = await verifyJwt(inputValue, key, { secretIsBase64 });
      outcome = matches ? ['success', t.verifyStates.match] : ['failure', t.verifyStates.mismatch];
    } catch (error) {
      outcome = ['warning', t.errors[error.code] ?? t.errors.invalidKey];
    }
    // The token or the key may have changed in the meantime.
    if (version === resultVersion && key === verification.key && secretIsBase64 === verification.secretIsBase64) {
      setDotStatus($('#verify-status'), ...outcome);
    }
  }

  function updateResult() {
    clearTimeout(pendingUpdate);
    input.removeAttribute('aria-invalid');
    $('#input-count').textContent = file
      ? `${file.name} · ${t.byteCount(file.bytes.length)}`
      : t.count(countCharacters(inputValue));
    if (inputValue || file) {
      showResult(convert, m.success);
    } else {
      resultVersion += 1;
      decoded = '';
      binary = null;
      view.showEmpty(m.outputEmpty);
      $('[data-option="prettyJson"]').hidden = true;
      updateResultControls();
    }
    updateSuggestions();
    updateSteps();
    updateTokenDetails();
    showGallery(mode === 'encode' ? inputValue : '', options);
    if (steps[currentStep]?.unpack && binary) decompressResult({ focus: false });
  }

  function scheduleUpdate() {
    if ((file ? file.bytes.length : inputValue.length) <= INSTANT_LIMIT) {
      updateResult();
      return;
    }
    clearTimeout(pendingUpdate);
    copyButton.disabled = true;
    useResultButton.disabled = true;
    saveButton.disabled = true;
    decompressButton.hidden = true;
    updateSoundButton();
    soundButton.hidden = true;
    // Drops work on the result of the earlier input.
    resultVersion += 1;
    view.setStatus('', t.converting);
    pendingUpdate = setTimeout(updateResult, UPDATE_DELAY);
  }

  function changeInput(text, nextFile = null) {
    inputVersion += 1;
    inputValue = text;
    file = nextFile;
    steps = [];
    updateFormat();
    scheduleUpdate();
  }

  // Keeps the exact text: reading it back from the textarea would turn CRLF into LF.
  function setInput(text, nextFile) {
    input.value = text;
    changeInput(text, nextFile);
    input.focus();
  }

  openFile = async (source) => {
    inputVersion += 1;
    const version = inputVersion;
    if (source.size > MAX_FILE_SIZE) {
      view.setStatus('failure', t.errors.fileTooLarge);
      return;
    }
    let bytes;
    try {
      bytes = new Uint8Array(await source.arrayBuffer());
    } catch {
      // Folders cannot be read, for example.
      if (version === inputVersion) view.setStatus('failure', t.errors.fileUnreadable);
      return;
    }
    if (version !== inputVersion) return;
    if (mode === 'encode') {
      setInput('', { name: source.name, bytes });
      return;
    }
    const text = readText(bytes);
    if (text === null) view.setStatus('failure', t.errors.fileNotText);
    else setInput(text);
  };

  app.querySelectorAll('.format-card').forEach((card) => {
    card.addEventListener('click', () => {
      steps = [];
      selectFormat(card.dataset.format);
    });
  });
  app.querySelectorAll('[data-language]').forEach((button) => {
    button.addEventListener('click', () => setLanguage(button.dataset.language));
  });
  app.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => setMode(button.dataset.mode));
  });

  $('#charset').append(...charsets.map((name) => new Option(name.toUpperCase(), name)));
  for (const { name } of optionControls) {
    const control = $(`#${name}`);
    const property = name === 'charset' ? 'value' : 'checked';
    control[property] = options[name];
    control.addEventListener('change', async () => {
      options[name] = control[property];
      // An option can change the result of any step, so follow the text again from the start.
      if (steps.length) {
        const version = inputVersion;
        const found = await findSteps(steps[0].input, options);
        if (version !== inputVersion) return;
        steps = found;
      }
      if (steps.length) showStep(Math.min(currentStep, steps.length - 1));
      else updateResult();
    });
  }

  input.value = inputValue;
  input.addEventListener('input', () => changeInput(input.value));
  $('#sample-button').addEventListener('click', () => {
    setInput(mode === 'encode' ? encodeFormats[selected][language].sample : formats.find((item) => item.id === selected)[language].sample);
  });
  $('#clear-button').addEventListener('click', () => {
    verification.key = '';
    $('#verify-key').value = '';
    setInput('');
  });
  $('#file-button').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) openFile(fileInput.files[0]);
    // Lets the same file be chosen again.
    fileInput.value = '';
  });
  $('#verify-key').value = verification.key;
  $('#verify').open = Boolean(verification.key);
  $('#verify-key').addEventListener('input', (event) => {
    verification.key = event.target.value;
    updateVerification();
  });
  $('#verify-base64').checked = verification.secretIsBase64;
  $('#verify-base64').addEventListener('change', (event) => {
    verification.secretIsBase64 = event.target.checked;
    updateVerification();
  });
  soundButton.addEventListener('click', toggleSound);
  decompressButton.addEventListener('click', () => decompressResult());
  saveButton.addEventListener('click', saveResult);
  useResultButton.addEventListener('click', () => setInput(decoded));
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(decoded);
      setCopyLabel(t.copied, '✓');
    } catch {
      view.setStatus('failure', t.copyFailed);
    }
  });

  updateFormat();
  updateResult();
}

// Without these, dropping a file outside the input would replace the page with the file.
window.addEventListener('dragover', (event) => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  document.body.classList.add('dragging');
});
window.addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) document.body.classList.remove('dragging');
});
window.addEventListener('drop', (event) => {
  document.body.classList.remove('dragging');
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  if (event.dataTransfer.files.length) openFile(event.dataTransfer.files[0]);
});

render();

// Keeps the files of the site for use without a connection.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${BASE}sw.js`).catch(() => { /* The site works without it. */ });
}
