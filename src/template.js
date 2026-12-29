import { copy, encodeFormats, formats, modeCopy } from './content.js';
import { encodeHtml, encoders } from './encoders.js';
import { optionControls } from './options.js';
import { guides, pageGuide, pageIntro, pagePath, pageText } from './pages.js';

// These functions build the page in the browser and, at build time, the static HTML files.

export function renderHeading(page) {
  const { heroFirst, heroSecond } = page.format ? pageText(page) : modeCopy[page.language][page.mode];
  return `${encodeHtml(heroFirst)} <em>${encodeHtml(heroSecond)}</em>`;
}

function renderFormatCards(language, mode, selected) {
  return formats.filter(({ id }) => mode === 'decode' || encodeFormats[id]).map((format) => (
    `<button class="format-card" type="button" data-format="${format.id}" aria-pressed="${format.id === selected}">`
    + `<span class="format-code">${encodeHtml(format.code)}</span><span class="format-name">${format[language].name}</span>`
    + '<span class="format-arrow" aria-hidden="true">↗</span></button>'
  )).join('');
}

function renderExample({ language, format, mode }) {
  if (!format) return '';
  const t = copy[language];
  const sample = mode === 'encode' && encodeFormats[format][language].sample;
  const rows = mode === 'encode'
    ? [[t.exampleText, sample], [t.exampleInput, encoders[format](sample)]]
    : [[t.exampleInput, formats.find(({ id }) => id === format)[language].sample], [t.exampleOutput, guides[format][language].result]];
  return `
          <dl class="guide-example">${rows.map(([label, text]) => `<dt>${label}</dt><dd><code>${encodeHtml(text)}</code></dd>`).join('')}</dl>`;
}

export function renderGuide(page, base) {
  const { language, format, mode } = page;
  const guide = pageGuide(page);
  const t = copy[language];
  const link = (target, text) => `<li><a href="${base}${pagePath({ language, mode, ...target })}">${text}</a></li>`;
  const links = formats.filter(({ id }) => id !== format && (mode === 'decode' || encodeFormats[id]))
    .map((item) => link({ format: item.id }, item[language].name));
  if (format !== 'jwt') {
    const otherMode = mode === 'decode' ? 'encode' : 'decode';
    const name = formats.find(({ id }) => id === format)?.[language].name ?? t.anyText;
    links.unshift(link({ format, mode: otherMode }, `${name} ${otherMode === 'encode' ? t.encoder : t.decoder}`));
  }
  return `
          <h2>${guide.title}</h2>
          ${guide.paragraphs.map((text) => `<p>${encodeHtml(text)}</p>`).join('')}${renderExample(page)}
          <nav aria-label="${t.formatPages}"><h3>${t.formatPages}</h3><ul>${links.join('')}</ul></nav>`;
}

function renderOptions(t) {
  return optionControls.map(({ name }) => (name === 'charset'
    ? `<label class="option" data-option="${name}">${t[name]} <select id="${name}"></select></label>`
    : `<label class="option" data-option="${name}"><input type="checkbox" id="${name}"> ${t[name]}</label>`)).join('');
}

export function renderApp({ page, selected, base }) {
  const { mode } = page;
  const t = copy[page.language];
  const m = modeCopy[page.language][mode];
  const homePath = base + pagePath({ language: page.language, format: null, mode: 'decode' });
  return `
    <div class="shell">
      <header class="topbar">
        <a class="brand" href="${homePath}" aria-label="${t.home}"><span class="brand-mark">d<span>.</span></span><span>decode</span></a>
        <div class="top-actions">
          <span class="top-note"><span class="status-dot"></span> ${t.browserNote}</span>
          <div class="language-switch" role="group" aria-label="${t.language}">
            <button type="button" data-language="en" lang="en" aria-pressed="${page.language === 'en'}">EN</button>
            <button type="button" data-language="ko" lang="ko" aria-pressed="${page.language === 'ko'}">한국어</button>
          </div>
        </div>
      </header>

      <main>
        <div class="intro">
          <h1 id="page-heading">${renderHeading(page)}</h1>
          <p id="page-intro">${pageIntro(page)}</p>
        </div>

        <noscript><p class="no-script">${t.noScript}</p></noscript>
        <section class="workspace" aria-label="${m.workspaceLabel}">
          <div class="workspace-heading">
            <div><span class="section-kicker">01 / FORMAT</span><h2>${m.formatHeading}</h2></div>
            <div class="mode-switch" role="group" aria-label="${modeCopy[page.language].modeLabel}">
              <button type="button" data-mode="decode" aria-pressed="${mode === 'decode'}">Decode</button>
              <button type="button" data-mode="encode" aria-pressed="${mode === 'encode'}">Encode</button>
            </div>
          </div>
          <div class="format-grid" role="group" aria-label="${m.formatLabel}">${renderFormatCards(page.language, mode, selected)}</div>

          <div class="editor-heading"><div><span class="section-kicker">02 / WORKSPACE</span><h2>${m.workspaceHeading}</h2></div><div class="options">${renderOptions(t)}</div><div class="suggestions" id="suggestions" role="status"></div><button class="suggestion" id="all-steps-button" type="button" hidden></button><button class="suggestion" id="decompress-button" type="button" hidden></button><button class="suggestion" id="sound-button" type="button" hidden></button><span class="keyboard-hint">${t.instant}</span></div>
          <div class="editor-grid">
            <section class="editor-panel input-panel" aria-labelledby="input-title">
              <div class="panel-top"><div><span class="panel-index">IN / 01</span><h3 id="input-title">${t.input}</h3></div><button class="text-button" id="sample-button" type="button">${t.sample} <span aria-hidden="true">↗</span></button></div>
              <textarea id="input" spellcheck="false" aria-errormessage="output" aria-label="${m.inputLabel}"></textarea>
              <div class="panel-bottom"><span id="input-count"></span><input type="file" id="file-input" hidden><button class="text-button" id="file-button" type="button">${t.openFile}</button><button class="text-button" id="clear-button" type="button">${t.clear}</button></div>
            </section>
            <div class="arrow" aria-hidden="true">→</div>
            <section class="editor-panel output-panel" aria-labelledby="output-title">
              <div class="panel-top"><div><span class="panel-index">OUT / 02</span><h3 id="output-title">${t.output}</h3></div><div class="result-actions"><button class="text-button" id="use-result-button" type="button" disabled>${t.useResult} <span aria-hidden="true">↩</span></button><button class="text-button" id="save-button" type="button" disabled>${t.save} <span aria-hidden="true">↓</span></button><button class="copy-button" id="copy-button" type="button" disabled></button></div></div>
              <pre id="output" class="output empty"></pre>
              <div class="panel-bottom"><span id="result-status" role="status"></span><span id="output-count"></span></div>
            </section>
          </div>
          <ol class="steps" id="steps" aria-label="${t.stepsLabel}" hidden></ol>
          <figure class="preview" id="preview" hidden></figure>
          <ul class="token-details" id="token-details" aria-label="${t.tokenDetails}" hidden></ul>
          <details class="verify" id="verify" hidden>
            <summary>${t.verify}</summary>
            <label for="verify-key">${t.verifyKey}</label>
            <textarea id="verify-key" rows="4" spellcheck="false" autocomplete="off" aria-describedby="verify-note"></textarea>
            <div class="verify-row"><label class="option" id="verify-base64-option"><input type="checkbox" id="verify-base64"> ${t.verifyBase64}</label><span id="verify-status" role="status"></span></div>
            <p id="verify-note">${t.verifyNote}</p>
          </details>
          <div class="format-help" id="format-help"></div>
          <details class="characters" id="characters" hidden>
            <summary>${t.characters}</summary>
            <p id="character-note"></p>
            <ul id="character-list"></ul>
          </details>
          <section class="gallery" id="gallery" aria-labelledby="gallery-title" hidden>
            <h2 id="gallery-title">${t.gallery}</h2>
            <p id="gallery-note"></p>
            <ul id="gallery-list"></ul>
          </section>
        </section>

        <section class="guide" id="guide">${renderGuide(page, base)}</section>
      </main>

      <footer><span>decode <span class="footer-spark">✳</span> ${t.footerName}</span><span>${t.footerPrivacy}</span></footer>
    </div>
  `;
}
