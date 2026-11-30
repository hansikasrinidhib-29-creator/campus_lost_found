import { api, getUser, el, fmtDate, toast } from './app.js';

const $ = id => document.getElementById(id);
const id = new URLSearchParams(location.search).get('id');
const user = getUser();

async function load() {
  if (!id) { $('detail').replaceChildren(el('div', { class: 'alert bad', text: 'No item selected.' })); return; }
  try {
    const { item } = await api('/items/' + id);
    document.title = item.name + ' · Campus Lost & Found';
    render(item);
  } catch (err) {
    $('detail').replaceChildren(el('div', { class: 'alert bad', role: 'alert', text: err.message }), el('a', { href: '/', text: 'Back to all items' }));
  }
}

function render(item) {
  const isOwner = user && item.reporter && user.id === String(item.reporter._id);
  const pic = el('div', { class: 'pic' }, item.image ? el('img', { src: item.image, alt: item.name }) : el('span', { text: 'No photo provided' }));

  const info = el('div', {},
    el('div', { class: 'row' },
      el('span', { class: 'chip ' + item.type, text: item.type === 'lost' ? 'Lost' : 'Found' }),
      el('span', { class: 'chip ' + item.status, text: item.status === 'open' ? 'Open' : 'Resolved' })),
    el('h1', { text: item.name, style: 'margin-top:.6rem' }),
    el('p', { text: item.description }),
    el('dl', { class: 'facts' },
      el('dt', { text: 'Category' }), el('dd', { text: item.category }),
      el('dt', { text: 'Location' }), el('dd', { text: item.location }),
      el('dt', { text: 'Date' }), el('dd', { text: fmtDate(item.date) }),
      el('dt', { text: 'Reported by' }), el('dd', { text: item.reporter ? item.reporter.name : 'Unknown' }))
  );

  if (isOwner) {
    info.append(el('div', { class: 'row' },
      el('a', { class: 'btn secondary', href: '/report.html?edit=' + item._id, text: 'Edit listing' }),
      el('a', { class: 'btn secondary', href: '/dashboard.html', text: 'Review claims in dashboard' })));
  } else if (item.status === 'resolved') {
    info.append(el('div', { class: 'alert warn', text: 'This item has been returned to its owner. Claims are closed.' }));
  } else if (!user) {
    info.append(el('a', { class: 'btn', href: '/login.html?next=' + encodeURIComponent(location.pathname + location.search), text: 'Log in to submit a claim' }));
  } else {
    info.append(claimForm(item));
  }
  $('detail').replaceChildren(el('div', { class: 'detail' }, pic, info));
}

function claimForm(item) {
  const err = el('div', { class: 'alert bad', role: 'alert', hidden: true });
  const msg = el('textarea', { id: 'message', required: true, minlength: '10', maxlength: '600', placeholder: 'Describe something only the owner would know: marks, contents, where exactly you lost it.' });
  const btn = el('button', { class: 'btn', type: 'submit', text: 'Submit claim' });
  const form = el('form', { class: 'panel', novalidate: true },
    el('h2', { text: item.type === 'found' ? 'This is mine' : 'I found this' }),
    err,
    el('div', { class: 'field' }, el('label', { for: 'message', text: 'Proof or details' }), msg),
    btn);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    err.hidden = true;
    if (!form.checkValidity()) { err.textContent = 'Write at least 10 characters so the owner can verify you.'; err.hidden = false; return; }
    btn.disabled = true;
    try {
      await api('/claims', { method: 'POST', body: { itemId: item._id, message: msg.value } });
      toast('Claim submitted. Track it in your dashboard.');
      form.replaceChildren(el('p', {}, 'Your claim is pending review. ', el('a', { href: '/dashboard.html', text: 'View my claims' })));
    } catch (e2) {
      err.textContent = e2.message;
      err.hidden = false;
      btn.disabled = false;
    }
  });
  return form;
}

load();
