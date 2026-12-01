const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
const controls = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex="0"]';

export function installTvRemote() {
  const move = event => {
    const direction = arrows[event.key];
    if (!direction || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    const current = document.activeElement;
    if (current?.matches('select, textarea') || (direction[0] && current?.matches('input[type=text]'))) return;
    const dialog = document.querySelector('[role=dialog]');
    const scope = dialog || document;
    const targets = [...scope.querySelectorAll(controls)].filter(element => {
      const rect = element.getBoundingClientRect();
      return rect.width > 1 && rect.height > 1 && element.tabIndex >= 0 &&
        getComputedStyle(element).visibility === 'visible' && !element.closest('[aria-hidden=true], [inert]');
    });
    if (!targets.length) return;
    if (!targets.includes(current)) {
      event.preventDefault();
      (targets.find(element => element.matches('.talk')) || targets[0]).focus();
      return;
    }
    const from = current.getBoundingClientRect();
    let next, nearest = Infinity;
    for (const target of targets) {
      if (target === current) continue;
      const rect = target.getBoundingClientRect();
      const dx = (rect.left + rect.right - from.left - from.right) / 2;
      const dy = (rect.top + rect.bottom - from.top - from.bottom) / 2;
      const forward = dx * direction[0] + dy * direction[1];
      if (forward <= 2) continue;
      const across = Math.abs(dx * direction[1] + dy * direction[0]);
      const distance = forward + across * 3;
      if (distance < nearest) { next = target; nearest = distance; }
    }
    if (next) {
      event.preventDefault();
      next.focus();
    }
  };
  document.addEventListener('keydown', move);
  return () => document.removeEventListener('keydown', move);
}
