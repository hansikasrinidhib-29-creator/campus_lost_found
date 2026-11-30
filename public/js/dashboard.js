import { api, requireLogin, el, fmtDate, toast } from './app.js';

if (!requireLogin()) throw new Error('redirecting');
const $ = id => document.getElementById(id);
let current = 'listings';

document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => {
  current = btn.dataset.tab;
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
  show();
}));

const empty = (text, linkHref, linkText) =>
  el('div', { class: 'empty' }, text + ' ', linkHref ? el('a', { href: linkHref, text: linkText }) : '');

async function run(fn, okMessage) {
  try { await fn(); toast(okMessage); show(); } catch (err) { toast(err.message, 'bad'); }
}

async function show() {
  $('view').replaceChildren(el('p', { class: 'muted', text: 'Loading...' }));
  try {
    if (current === 'listings') await listings();
    else if (current === 'received') await received();
    else await sent();
  } catch (err) {
    $('view').replaceChildren(el('div', { class: 'alert bad', role: 'alert', text: err.message }));
  }
}

async function listings() {
  const { items } = await api('/items/mine');
  if (!items.length) return $('view').replaceChildren(empty('You have not reported anything yet.', '/report.html', 'Report an item'));
  $('view').replaceChildren(el('div', { class: 'cardlist' }, items.map(i => el('div', { class: 'panel' },
    el('div', { class: 'row', style: 'justify-content:space-between' },
      el('div', {},
        el('h3', {}, el('a', { href: '/item.html?id=' + i._id, text: i.name })),
        el('div', { class: 'meta', text: `${i.location} · ${fmtDate(i.date)}` })),
      el('div', { class: 'row' }, el('span', { class: 'chip ' + i.type, text: i.type }), el('span', { class: 'chip ' + i.status, text: i.status }))),
    el('div', { class: 'row', style: 'margin-top:.75rem' },
      el('a', { class: 'btn secondary sm', href: '/report.html?edit=' + i._id, text: 'Edit' }),
      el('button', { class: 'btn secondary sm', type: 'button', text: i.status === 'open' ? 'Mark resolved' : 'Reopen',
        onclick: () => run(() => api('/items/' + i._id, { method: 'PUT', body: { status: i.status === 'open' ? 'resolved' : 'open' } }), 'Status updated') }),
      el('button', { class: 'btn danger sm', type: 'button', text: 'Delete',
        onclick: () => { if (confirm('Delete this listing and its claims?')) run(() => api('/items/' + i._id, { method: 'DELETE' }), 'Listing deleted'); } })
    )))));
}

async function received() {
  const { claims } = await api('/claims/received');
  if (!claims.length) return $('view').replaceChildren(empty('No one has claimed your items yet.'));
  $('view').replaceChildren(el('div', { class: 'cardlist' }, claims.map(c => el('div', { class: 'panel' },
    el('div', { class: 'row', style: 'justify-content:space-between' },
      el('h3', {}, el('a', { href: '/item.html?id=' + c.item._id, text: c.item.name })),
      el('span', { class: 'chip ' + c.status, text: c.status })),
    el('p', { class: 'meta', text: `From ${c.claimant.name} (${c.claimant.email}) on ${fmtDate(c.createdAt)}` }),
    el('p', { text: c.message }),
    c.status === 'pending' ? el('div', { class: 'row' },
      el('button', { class: 'btn good sm', type: 'button', text: 'Approve',
        onclick: () => run(() => api('/claims/' + c._id, { method: 'PATCH', body: { status: 'approved' } }), 'Claim approved') }),
      el('button', { class: 'btn danger sm', type: 'button', text: 'Reject',
        onclick: () => run(() => api('/claims/' + c._id, { method: 'PATCH', body: { status: 'rejected' } }), 'Claim rejected') })) : null
  ))));
}

async function sent() {
  const { claims } = await api('/claims/mine');
  if (!claims.length) return $('view').replaceChildren(empty('You have not submitted any claims.', '/', 'Browse items'));
  $('view').replaceChildren(el('div', { class: 'cardlist' }, claims.map(c => el('div', { class: 'panel' },
    el('div', { class: 'row', style: 'justify-content:space-between' },
      el('h3', {}, c.item ? el('a', { href: '/item.html?id=' + c.item._id, text: c.item.name }) : 'Removed listing'),
      el('span', { class: 'chip ' + c.status, text: c.status })),
    el('p', { class: 'meta', text: 'Submitted ' + fmtDate(c.createdAt) }),
    el('p', { text: c.message }),
    c.status === 'pending' ? el('button', { class: 'btn danger sm', type: 'button', text: 'Withdraw claim',
      onclick: () => run(() => api('/claims/' + c._id, { method: 'DELETE' }), 'Claim withdrawn') }) : null
  ))));
}

show();
