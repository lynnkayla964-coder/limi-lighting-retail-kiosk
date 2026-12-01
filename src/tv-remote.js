const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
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
    } else if (items.length) rows.push(items);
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
  if (x) return row[column + x];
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
    if (forward <= 4 || (x && across > Math.max(from.height, rect.height) / 2)) continue;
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
    const direction = arrows[event.key];
    if (!direction || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    const [x, y] = direction;
    const current = document.activeElement;
    if (current?.matches('select, textarea') || (x && current?.matches('input'))) return;
    const dialog = document.querySelector('[role=dialog]');
    if (dialog) {
      event.preventDefault();
      event.stopPropagation();
      const rows = navigationRows(dialog, '[data-tv-dialog-row]');
      const next = rows.length > 1 ? rowTarget(rows, current, direction) : spatialTarget(focusable(dialog), current, direction);
      if (next) moveFocus(next);
      else if (y) dialog.scrollTop += y * 130;
      return;
    }
    const rows = navigationRows(document, '[data-tv-row], [data-tv-grid]');
    if (!rows.length) return;
    const adviser = document.querySelector('.kore-panel');
    let next;
    if (adviser?.contains(current)) {
      next = spatialTarget(focusable(adviser), current, direction);
      if (!next && x < 0) next = rows.find(row => row[0].matches('.tv-product'))?.slice(-1)[0];
    } else if (!rows.some(row => row.includes(current))) {
      next = document.querySelector('.topbar .nav.active') || rows[0][0];
    } else {
      next = rowTarget(rows, current, direction);
      if (!next && x > 0 && current.matches('.tv-product') && adviser) next = focusable(adviser)[0];
    }
    event.preventDefault();
    if (next && next !== current) moveFocus(next);
  };
  document.addEventListener('keydown', move, true);
  return () => document.removeEventListener('keydown', move, true);
}
