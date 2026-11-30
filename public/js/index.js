import { api, el, fillSelect, itemCard, CATEGORIES, LOCATIONS } from './app.js';

const $ = id => document.getElementById(id);
fillSelect($('category'), CATEGORIES, 'All categories');
fillSelect($('location'), LOCATIONS, 'All locations');

let page = 1;

async function load() {
  const params = new URLSearchParams({ page, limit: 12, sort: $('sort').value });
  for (const id of ['q', 'type', 'category', 'location']) if ($(id).value.trim()) params.set(id, $(id).value.trim());
  $('grid').replaceChildren(el('p', { class: 'muted', text: 'Loading...' }));
  try {
    const { items, total, pages } = await api('/items?' + params);
    $('grid').replaceChildren(...items.map(itemCard));
    $('count').textContent = total === 0 ? '' : `${total} item${total === 1 ? '' : 's'} found`;
    if (!items.length) {
      $('grid').replaceChildren(el('div', { class: 'empty', style: 'grid-column:1/-1' },
        'No items match your search. Try fewer filters, or ', el('a', { href: '/report.html', text: 'report the item' }), '.'));
    }
    renderPager(pages);
  } catch (err) {
    $('grid').replaceChildren(el('div', { class: 'alert bad', role: 'alert', text: err.message }));
  }
}

function renderPager(pages) {
  $('pager').replaceChildren();
  if (pages <= 1) return;
  $('pager').append(
    el('button', { class: 'btn secondary sm', type: 'button', text: 'Previous', disabled: page <= 1, onclick: () => { page--; load(); } }),
    el('span', { text: `Page ${page} of ${pages}` }),
    el('button', { class: 'btn secondary sm', type: 'button', text: 'Next', disabled: page >= pages, onclick: () => { page++; load(); } })
  );
}

$('filters').addEventListener('submit', e => { e.preventDefault(); page = 1; load(); });
$('filters').addEventListener('reset', () => setTimeout(() => { page = 1; load(); }));
['type', 'category', 'location', 'sort'].forEach(id => $(id).addEventListener('change', () => { page = 1; load(); }));

load();
