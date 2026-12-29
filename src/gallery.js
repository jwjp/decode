import { encodeFormats, formats } from './content.js';
import { encoders } from './encoders.js';

// Every format runs on each change, so only short text is shown.
export const GALLERY_LIMIT = 2_000;

// Lists the text in every format. onSelect gets the id of a format whose name was clicked.
export function createGallery(root, t, language, onSelect) {
  const list = root.querySelector('#gallery-list');
  const rows = formats.filter(({ id }) => encodeFormats[id]).map((format) => {
    const item = document.createElement('li');
    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'gallery-name';
    name.textContent = format[language].name;
    name.addEventListener('click', () => onSelect(format.id));
    const value = document.createElement('code');
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'text-button';
    copy.setAttribute('aria-label', `${t.copy}: ${format[language].name}`);
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(value.textContent);
        copy.textContent = t.copied;
      } catch {
        copy.textContent = t.copyFailed;
      }
    });
    item.append(name, value, copy);
    list.append(item);
    return { id: format.id, value, copy };
  });

  return function showGallery(text, options) {
    root.hidden = !text;
    if (!text) return;
    const tooLong = text.length > GALLERY_LIMIT;
    root.querySelector('#gallery-note').textContent = tooLong ? t.galleryTooLong(GALLERY_LIMIT) : t.galleryNote;
    list.hidden = tooLong;
    if (tooLong) return;
    for (const { id, value, copy } of rows) {
      let encoded = null;
      try {
        encoded = encoders[id](text, options);
      } catch {
        // Morse code and Punycode cannot hold every text.
      }
      value.textContent = encoded ?? t.galleryUnavailable;
      value.classList.toggle('unavailable', encoded === null);
      copy.hidden = encoded === null;
      copy.textContent = t.copy;
    }
  };
}
