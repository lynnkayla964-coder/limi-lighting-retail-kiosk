const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
const arrowKeys = {37:'ArrowLeft', 38:'ArrowUp', 39:'ArrowRight', 40:'ArrowDown'};
const controls = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex="0"]';

function focusable(root) {
  return [...root.querySelectorAll(controls)].filter(element =>
    element.tabIndex >= 0 && element.getClientRects().length && !element.closest('[aria-hidden=true], [inert]')
  );
}

function navigationRows(root, selector) {
  const rows = [];
  for (const zone of root.querySelectorAll(selector)) {
    const items = zone.matches(controls) ? [zone] : focusable(zone);
    if (zone.hasAttribute('data-tv-grid')) {
      const columns = Number(zone.style.getPropertyValue('--tv-columns'));
      for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));
    } else {
      let row = [];
      let previousTop;
      for (const item of items) {
        const top = item.getBoundingClientRect().top;
        if (row.length && Math.abs(top - previousTop) > 16) {
          rows.push(row);
          row = [];
        }
        row.push(item);
        previousTop = top;
      }
      if (row.length) rows.push(row);
    }
  }
  return rows;
}

function centerX(element) {
  const rect = element.getBoundingClientRect();
  return (rect.left + rect.right) / 2;
}

function closestInRow(row, from) {
  const x = centerX(from);
  const enabled = row.filter(item => item.getAttribute('aria-disabled') !== 'true');
  let closest, distance = Infinity;
  for (const item of enabled.length ? enabled : row) {
    const offset = Math.abs(centerX(item) - x);
    if (offset < distance) { closest = item; distance = offset; }
  }
  return closest;
}

function rowTarget(rows, current, [x, y]) {
  const rowIndex = rows.findIndex(row => row.includes(current));
  if (rowIndex < 0) return rows[0]?.[0];
  const row = rows[rowIndex];
  const column = row.indexOf(current);
  if (x) {
    for (let index = column + x; index >= 0 && index < row.length; index += x) {
      if (row[index].getAttribute('aria-disabled') !== 'true') return row[index];
    }
    return;
  }
  const destination = rows[rowIndex + y];
  if (!destination) return;
  return current.matches('.tv-product') && destination[0].matches('.tv-product')
    ? destination[Math.min(column, destination.length - 1)]
    : closestInRow(destination, current);
}

function spatialTarget(targets, current, [x, y]) {
  if (!targets.includes(current)) return targets[0];
  const from = current.getBoundingClientRect();
  let next, nearest = Infinity;
  for (const target of targets) {
    if (target === current) continue;
    const rect = target.getBoundingClientRect();
    const dx = (rect.left + rect.right - from.left - from.right) / 2;
    const dy = (rect.top + rect.bottom - from.top - from.bottom) / 2;
    const forward = dx * x + dy * y;
    const across = Math.abs(dx * y + dy * x);
    if (forward <= 4 || target.getAttribute('aria-disabled') === 'true') continue;
    const distance = forward + across * 2.5;
    if (distance < nearest) { next = target; nearest = distance; }
  }
  return next;
}

function moveFocus(target) {
  target.focus({preventScroll: true});
  const viewport = target.closest('.modal, .browse-scroll, .kore-panel');
  if (!viewport) return;
  const box = target.getBoundingClientRect();
  const bounds = viewport.getBoundingClientRect();
  if (box.top < bounds.top + 12) viewport.scrollTop += box.top - bounds.top - 12;
  else if (box.bottom > bounds.bottom - 12) viewport.scrollTop += box.bottom - bounds.bottom + 12;
}

export function installTvRemote() {
  const move = event => {
    const direction = arrows[event.key] || arrows[arrowKeys[event.keyCode]];
    if (!direction || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    const [x, y] = direction;
    const current = document.activeElement;
    if (current?.matches('select, textarea') || (x && current?.matches('input'))) return;
    const dialog = document.querySelector('[role=dialog]');
    if (dialog) {
      event.preventDefault();
      event.stopPropagation();
      const rows = navigationRows(dialog, '[data-tv-dialog-row]');
      const targets = focusable(dialog);
      const next = dialog.querySelector('.detail') || rows.length < 2 || !rows.some(row => row.includes(current))
        ? spatialTarget(targets, current, direction)
        : rowTarget(rows, current, direction);
      if (next) moveFocus(next);
      else if (y) dialog.scrollTop += y * 130;
      return;
    }
    const rows = navigationRows(document, '[data-tv-row], [data-tv-grid]');
    if (!rows.length) return;
    const next = rows.some(row => row.includes(current))
      ? rowTarget(rows, current, direction)
      : document.querySelector('.topbar .nav.active') || rows[0][0];
    event.preventDefault();
    if (next && next !== current) moveFocus(next);
  };
  document.addEventListener('keydown', move, true);
  return () => document.removeEventListener('keydown', move, true);
}
