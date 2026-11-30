import { api, requireLogin, el, fmtDate, toast } from './app.js';

if (!requireLogin('admin')) throw new Error('redirecting');
const $ = id => document.getElementById(id);
let current = 'items';

document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => {
  current = btn.dataset.tab;
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
  show();
}));

const table = (heads, rows) => el('div', { class: 'tablewrap' }, el('table', {},
  el('thead', {}, el('tr', {}, heads.map(h => el('th', { scope: 'col', text: h })))),
  el('tbody', {}, rows)));

async function run(fn, ok) {
  try { await fn(); toast(ok); await Promise.all([stats(), show()]); } catch (err) { toast(err.message, 'bad'); }
}

async function stats() {
  const s = await api('/admin/stats');
  const cards = [['Users', s.users], ['Listings', s.items], ['Lost', s.lost], ['Found', s.found], ['Open', s.open], ['Resolved', s.resolved], ['Pending claims', s.pendingClaims]];
  $('stats').replaceChildren(...cards.map(([label, n]) => el('div', { class: 'stat' }, el('b', { text: n }), label)));
  const max = Math.max(1, ...s.byCategory.map(c => c.count));
  $('chart').replaceChildren(...s.byCategory.map(c => {
    const fill = el('div', { class: 'fill' });
    fill.style.width = (c.count / max * 100) + '%';
    return el('div', { class: 'bar' }, el('span', { text: c._id }), el('div', { class: 'track' }, fill), el('span', { text: c.count }));
  }));
}

async function show() {
  $('view').replaceChildren(el('p', { class: 'muted', text: 'Loading...' }));
  try {
    if (current === 'items') {
      const { items } = await api('/items?limit=50&sort=newest');
      $('view').replaceChildren(table(['Item', 'Type', 'Location', 'Date', 'Status', 'Actions'], items.map(i => el('tr', {},
        el('td', {}, el('a', { href: '/item.html?id=' + i._id, text: i.name })),
        el('td', { text: i.type }), el('td', { text: i.location }), el('td', { text: fmtDate(i.date) }),
        el('td', {}, el('span', { class: 'chip ' + i.status, text: i.status })),
        el('td', {}, el('div', { class: 'row' },
          el('button', { class: 'btn secondary sm', type: 'button', text: i.status === 'open' ? 'Mark resolved' : 'Reopen',
            onclick: () => run(() => api('/items/' + i._id, { method: 'PUT', body: { status: i.status === 'open' ? 'resolved' : 'open' } }), 'Status updated') }),
          el('button', { class: 'btn danger sm', type: 'button', text: 'Delete',
            onclick: () => { if (confirm('Delete this listing?')) run(() => api('/items/' + i._id, { method: 'DELETE' }), 'Listing deleted'); } }))
        )))));
    } else if (current === 'claims') {
      const { claims } = await api('/admin/claims');
      $('view').replaceChildren(table(['Item', 'Claimant', 'Message', 'Status', 'Actions'], claims.map(c => el('tr', {},
        el('td', { text: c.item ? c.item.name : 'Removed' }),
        el('td', { text: c.claimant ? c.claimant.name : 'Unknown' }),
        el('td', { text: c.message }),
        el('td', {}, el('span', { class: 'chip ' + c.status, text: c.status })),
        el('td', {}, c.status === 'pending' ? el('div', { class: 'row' },
          el('button', { class: 'btn good sm', type: 'button', text: 'Approve', onclick: () => run(() => api('/claims/' + c._id, { method: 'PATCH', body: { status: 'approved' } }), 'Claim approved') }),
          el('button', { class: 'btn danger sm', type: 'button', text: 'Reject', onclick: () => run(() => api('/claims/' + c._id, { method: 'PATCH', body: { status: 'rejected' } }), 'Claim rejected') })) : '-')
      ))));
    } else {
      const { users } = await api('/admin/users');
      $('view').replaceChildren(table(['Name', 'Email', 'Role', 'Joined'], users.map(u => el('tr', {},
        el('td', { text: u.name }), el('td', { text: u.email }), el('td', { text: u.role }), el('td', { text: fmtDate(u.createdAt) })))));
    }
  } catch (err) {
    $('view').replaceChildren(el('div', { class: 'alert bad', role: 'alert', text: err.message }));
  }
}

stats().catch(err => toast(err.message, 'bad'));
show();
