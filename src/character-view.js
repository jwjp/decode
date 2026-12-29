import { CHARACTER_LIMIT, inspectCharacters } from './characters.js';

function element(name, className, text) {
  const result = document.createElement(name);
  result.className = className;
  if (text !== undefined) result.textContent = text;
  return result;
}

// Lists the characters of a text. The list is made only while the section is open.
export function createCharacterView(root, t) {
  const list = root.querySelector('#character-list');
  const note = root.querySelector('#character-note');
  let current = '';

  function draw() {
    if (!root.open || !current) return;
    const { characters, hidden, more } = inspectCharacters(current);
    note.textContent = [
      hidden ? t.hiddenCharacters(hidden) : t.characterNote,
      ...(more ? [t.charactersTruncated(Math.min(characters.length, CHARACTER_LIMIT))] : []),
    ].join(' ');
    note.classList.toggle('warning', hidden > 0);
    list.replaceChildren(...characters.map(({ text, parts }) => {
      const item = element('li', '');
      const seen = parts.some(({ visible }) => visible);
      const glyph = element('span', seen ? 'glyph' : 'glyph unseen', seen ? text : '∅');
      glyph.dir = 'auto';
      if (!seen) glyph.setAttribute('aria-hidden', 'true');
      const rows = element('ul', 'code-points');
      rows.append(...parts.map(({ code, bytes, name, visible, character }) => {
        const row = element('li', '');
        row.append(element('code', 'code-point', code), ' ');
        if (name) row.append(element('span', 'code-name', t.characterNames[name]), ' ');
        else if (parts.length > 1 && visible) row.append(element('span', 'code-name', character), ' ');
        row.append(element('code', 'code-bytes', bytes));
        return row;
      }));
      item.append(glyph, rows);
      return item;
    }));
  }

  root.addEventListener('toggle', draw);
  return function showCharacters(text) {
    current = text;
    root.hidden = !text;
    draw();
  };
}
