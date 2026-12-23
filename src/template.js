import { copy, formats, modeCopy } from './content.js';
import { encodeHtml } from './encoders.js';
import { guides, pageIntro, pagePath, pageText } from './pages.js';

// These functions build the page in the browser and, at build time, the static HTML files.

export function renderHeading(page, mode) {
  const { heroFirst, heroSecond } = page.format ? pageText(page) : modeCopy[page.language][mode];
  return `${encodeHtml(heroFirst)} <em>${encodeHtml(heroSecond)}</em>`;
}

function renderFormatCards(language, mode, selected) {
  return formats.filter(({ id }) => mode === 'decode' || id !== 'jwt').map((format) => (
    `<button class="format-card" type="button" data-format="${format.id}" aria-pressed="${format.id === selected}">`
    + `<span class="format-code">${encodeHtml(format.code)}</span><span class="format-name">${format[language].name}</span>`
    + '<span class="format-arrow" aria-hidden="true">↗</span></button>'
  )).join('');
}

export function renderGuide(page, base) {
  const guide = guides[page.format ?? 'home'][page.language];
  const t = copy[page.language];
  const format = formats.find(({ id }) => id === page.format)?.[page.language];
  const example = format ? `
          <dl class="guide-example"><dt>${t.exampleInput}</dt><dd><code>${encodeHtml(format.sample)}</code></dd><dt>${t.exampleOutput}</dt><dd><code>${encodeHtml(guide.result)}</code></dd></dl>` : '';
  const links = formats.filter(({ id }) => id !== page.format).map((item) => (
    `<li><a href="${base}${pagePath({ language: page.language, format: item.id })}">${item[page.language].name}</a></li>`
  )).join('');
  return `
          <h2>${guide.title}</h2>
          ${guide.paragraphs.map((text) => `<p>${encodeHtml(text)}</p>`).join('')}${example}
          <nav aria-label="${t.formatPages}"><h3>${t.formatPages}</h3><ul>${links}</ul></nav>`;
}

export function renderApp({ page, mode, selected, base }) {
  const t = copy[page.language];
  const m = modeCopy[page.language][mode];
  const homePath = base + pagePath({ language: page.language, format: null });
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
          <h1 id="page-heading">${renderHeading(page, mode)}</h1>
          <p id="page-intro">${pageIntro(page, mode)}</p>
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

          <div class="editor-heading"><div><span class="section-kicker">02 / WORKSPACE</span><h2>${m.workspaceHeading}</h2></div><div class="options"><label class="option" id="charset-option">${t.charset} <select id="charset"></select></label><label class="option" id="plus-option"><input type="checkbox" id="plus-as-space"> ${t.plusAsSpace}</label><label class="option" id="space-option"><input type="checkbox" id="space-as-plus"> ${t.spaceAsPlus}</label><label class="option" id="url-safe-option"><input type="checkbox" id="url-safe"> ${t.urlSafe}</label></div><div class="suggestions" id="suggestions" role="status"></div><span class="keyboard-hint">${t.instant}</span></div>
          <div class="editor-grid">
            <section class="editor-panel input-panel" aria-labelledby="input-title">
              <div class="panel-top"><div><span class="panel-index">IN / 01</span><h3 id="input-title">${t.input}</h3></div><button class="text-button" id="sample-button" type="button">${t.sample} <span aria-hidden="true">↗</span></button></div>
              <textarea id="input" spellcheck="false" aria-errormessage="output" aria-label="${m.inputLabel}"></textarea>
              <div class="panel-bottom"><span id="input-count"></span><button class="text-button" id="clear-button" type="button">${t.clear}</button></div>
            </section>
            <div class="arrow" aria-hidden="true">→</div>
            <section class="editor-panel output-panel" aria-labelledby="output-title">
              <div class="panel-top"><div><span class="panel-index">OUT / 02</span><h3 id="output-title">${t.output}</h3></div><div class="result-actions"><button class="text-button" id="use-result-button" type="button" disabled>${t.useResult} <span aria-hidden="true">↩</span></button><button class="text-button" id="save-button" type="button" disabled>${t.save} <span aria-hidden="true">↓</span></button><button class="copy-button" id="copy-button" type="button" disabled></button></div></div>
              <pre id="output" class="output empty"></pre>
              <div class="panel-bottom"><span id="result-status" role="status"></span><span id="output-count"></span></div>
            </section>
          </div>
          <figure class="preview" id="preview" hidden></figure>
          <ul class="token-details" id="token-details" aria-label="${t.tokenDetails}" hidden></ul>
          <div class="format-help" id="format-help"></div>
        </section>

        <section class="guide" id="guide">${renderGuide(page, base)}</section>
      </main>

      <footer><span>decode <span class="footer-spark">✳</span> ${t.footerName}</span><span>${t.footerPrivacy}</span></footer>
    </div>
  `;
}
