// The single-file page has no React, so this does what Stepper.tsx does: show one step at a time.
(() => {
  const sections = [...document.querySelectorAll('.page > section[data-step]')];
  const rail = [...document.querySelectorAll('.rail button')];
  const [back, next] = document.querySelectorAll('.top-nav button');
  const count = sections.length;
  const visited = new Set();
  const tick = '<svg class="tick" viewBox="0 0 16 16" role="img" aria-label="visited"><circle cx="8" cy="8" r="7"/><path d="M4.5 8.2l2.4 2.4 4.6-5"/></svg>';
  let index = 0;

  const show = (target) => {
    if (target === index) return;
    // Moving on marks the step being left as visited.
    visited.add(index);
    index = target;
    sections.forEach((section, k) => { section.hidden = k !== index; });
    rail.forEach((button, k) => {
      const seen = k !== index && visited.has(k);
      button.classList.toggle('seen', seen);
      if (k === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      button.querySelector('.tick')?.remove();
      if (seen) button.insertAdjacentHTML('beforeend', tick);
    });
    next.textContent = index === count - 1 ? 'Back to start' : 'Next →';
  };

  next.addEventListener('click', () => show((index + 1) % count));
  back.addEventListener('click', () => show((index + count - 1) % count));
  rail.forEach((button, k) => button.addEventListener('click', () => show(k)));
  document.addEventListener('click', (event) => {
    const jump = event.target.closest('[data-goto]');
    const target = jump ? sections.findIndex((section) => section.dataset.step === jump.dataset.goto) : -1;
    if (target >= 0) show(target);
  });
  // Presenter keys: left and right arrows move between steps.
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    show((index + (event.key === 'ArrowRight' ? 1 : count - 1)) % count);
    event.preventDefault();
  });
})();
