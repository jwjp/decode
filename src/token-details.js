const levels = { info: '', valid: 'success', expired: 'failure' };

function describeDetail(detail, t, language) {
  if (detail.type !== 'time') return { text: t[detail.type], level: 'warning' };
  const parts = [];
  if (detail.time !== undefined) {
    parts.push(new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'long' }).format(detail.time));
  }
  if (detail.state !== 'info') parts.push(t.claimStates[detail.state]);
  return { label: `${t.claims[detail.claim]} (${detail.claim})`, text: parts.join(' · '), level: levels[detail.state] ?? 'warning' };
}

// Lists the times and warnings that inspectJwt found.
export function showTokenDetails(list, details, t, language) {
  list.hidden = !details.length;
  list.replaceChildren(...details.map((detail) => {
    const { label, text, level } = describeDetail(detail, t, language);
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
