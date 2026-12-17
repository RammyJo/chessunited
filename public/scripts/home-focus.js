import { manilaToday } from './event-dates.js';
import { activeHomeFocus } from './home-focus-dates.js';
window.CUPage.register('home-focus', life => {
  const root = document.querySelector('[data-home-focus-root]');
  function refresh() {
    const active = activeHomeFocus(manilaToday());
    const cta = active[0] === 'manila' ? {href:'/manila/',label:'Manila updates'} : active[0] === 'january' ? {href:'/calendar/2027-01/',label:'January calendar'} : {href:'/school/',label:'Explore the school'};
    for (const link of document.querySelectorAll('[data-focus-cta]')) { link.href=cta.href; link.querySelector('[data-focus-cta-label]').textContent=cta.label; }
    for (const panel of root?.querySelectorAll('[data-home-focus]') ?? []) {
      const id = panel.dataset.homeFocus;
      panel.hidden = !active.includes(id);
      const heading = panel.querySelector('[data-focus-title]');
      const tag = id === active[0] ? 'h1' : 'h2';
      if (heading && heading.tagName.toLowerCase() !== tag) {
        const replacement = document.createElement(tag);
        for (const attribute of heading.attributes) replacement.setAttribute(attribute.name, attribute.value);
        replacement.append(...heading.childNodes);
        heading.replaceWith(replacement);
      }
    }
  }
  refresh();
  life.interval(refresh, 60000);
  life.on(window, 'pageshow', refresh);
  life.on(document, 'visibilitychange', () => { if (!document.hidden) refresh(); });
});
