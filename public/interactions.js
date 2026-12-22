(() => {
  const filters = document.querySelector('.filters');
  if (filters) {
    filters.hidden = false;
    filters.addEventListener('click', event => {
      const button = event.target.closest('button[data-filter]');
      if (!button) return;
      filters.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      let count = 0;
      document.querySelectorAll('.card').forEach(card => {
        card.hidden = Boolean(button.dataset.filter && card.dataset.category !== button.dataset.filter);
        if (!card.hidden) count++;
      });
      document.querySelector('.filter-status').textContent = `${count} progetti visualizzati`;
    });
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.1 });
    document.querySelectorAll('.section, .card, .timeline-row').forEach(el => observer.observe(el));
  }
})();
