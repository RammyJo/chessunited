import { eventPhase, manilaToday } from './event-dates.js?v=20261125';

function refreshArchive() {
  const today = manilaToday();
  for (const archive of document.querySelectorAll('[data-event-archive]')) {
    const cards = [...archive.querySelectorAll('[data-archive-event]')];
    for (const phase of ['present', 'past']) {
      const list = archive.querySelector(`[data-archive-list="${phase}"]`);
      const matching = cards.filter(card => eventPhase({ date: card.dataset.eventDate, endDate: card.dataset.eventEnd }, today) === phase)
        .sort((a, b) => (phase === 'past' ? -1 : 1) * a.dataset.eventDate.localeCompare(b.dataset.eventDate));
      matching.forEach((card, index) => { if (list.children[index] !== card) list.insertBefore(card, list.children[index] || null); });
      archive.querySelector(`[data-archive-empty="${phase}"]`).hidden = matching.length > 0;
    }
  }
  for (const card of document.querySelectorAll('[data-current-event]')) card.hidden = card.dataset.eventEnd < today;
  // Restore the regular homepage hero after a dated priority promotion ends.
  for (const promotion of document.querySelectorAll('[data-priority-promotion]')) {
    const fallback = document.querySelector('[data-promotion-fallback]');
    if (!fallback) continue;
    const past = promotion.dataset.eventEnd < today;
    promotion.hidden = past;
    fallback.hidden = !past;
    for (const [container, tag] of [[promotion, past ? 'h2' : 'h1'], [fallback, past ? 'h1' : 'h2']]) {
      const title = container.querySelector('[data-promotion-title]');
      if (title && title.tagName.toLowerCase() !== tag) {
        const replacement = document.createElement(tag);
        for (const attribute of title.attributes) replacement.setAttribute(attribute.name, attribute.value);
        replacement.append(...title.childNodes);
        title.replaceWith(replacement);
      }
    }
  }
  for (const list of document.querySelectorAll('[data-current-list]')) {
    const empty = list.parentElement.querySelector('[data-current-empty]');
    if (empty) empty.hidden = !!list.querySelector('[data-current-event]:not([hidden])');
  }
  for (const detail of document.querySelectorAll('[data-event-detail]')) {
    const past = eventPhase({ endDate: detail.dataset.eventEnd }, today) === 'past';
    const status = detail.querySelector('[data-event-status]');
    status.textContent = past ? 'Past event' : 'Present event';
    status.classList.toggle('status-pill--past', past);
    detail.querySelectorAll('[data-present-only]').forEach(node => { node.hidden = past; });
    detail.querySelectorAll('[data-past-only]').forEach(node => { node.hidden = !past; });
  }
}
window.CUPage.register('event-archive',(life)=>{
refreshArchive();
life.on(window,'pageshow', refreshArchive);
life.on(document,'visibilitychange', () => { if (!document.hidden) refreshArchive(); });
life.interval(refreshArchive, 60_000);

});
