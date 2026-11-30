// Shared module: API client, session helpers, nav, small DOM utilities.
export const CATEGORIES = ['Electronics', 'Books & Stationery', 'ID & Cards', 'Clothing', 'Bags', 'Keys', 'Accessories', 'Other'];
export const LOCATIONS = ['Main Library', 'Academic Block A', 'Academic Block B', 'Cafeteria', 'Hostel', 'Sports Complex', 'Auditorium', 'Parking Area', 'Other'];

export const getToken = () => localStorage.getItem('token');
export function getUser() {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
}
export function setSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (form) payload = form;
  else if (body) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch('/api' + path, { method, headers, body: payload });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) clearSession();
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

// Protected pages call this first. Sends visitors to login if needed.
export function requireLogin(role) {
  const user = getUser();
  if (!user || !getToken()) {
    location.href = '/login.html?next=' + encodeURIComponent(location.pathname + location.search);
    return null;
  }
  if (role && user.role !== role) {
    location.href = '/';
    return null;
  }
  return user;
}

// el('div', {class:'x', onclick: fn}, 'text', childNode)
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

export const fmtDate = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function toast(message, kind = '') {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = el('div', { class: 'toast ' + kind, role: 'status', text: message });
  document.body.append(t);
  setTimeout(() => t.remove(), 3500);
}

export function fillSelect(select, options, placeholder) {
  select.replaceChildren();
  if (placeholder != null) select.append(el('option', { value: '', text: placeholder }));
  options.forEach(o => select.append(el('option', { value: o, text: o })));
}

export function itemCard(item) {
  const pic = el('div', { class: 'pic' });
  if (item.image) pic.append(el('img', { src: item.image, alt: item.name, loading: 'lazy' }));
  else pic.append(el('span', { text: item.category }));
  return el('a', { class: 'tagcard ' + item.type, href: '/item.html?id=' + item._id },
    el('div', { class: 'band' }, el('span', { text: item.type === 'lost' ? 'Lost' : 'Found' }), el('span', { class: 'hole', 'aria-hidden': 'true' })),
    pic,
    el('div', { class: 'body' },
      el('h3', { text: item.name }),
      el('div', { class: 'meta', text: item.location + ' · ' + fmtDate(item.date) }),
      el('div', {}, el('span', { class: 'chip ' + item.status, text: item.status === 'open' ? 'Open' : 'Resolved' }))
    )
  );
}

export function renderChrome() {
  const user = getUser();
  const here = location.pathname.split('/').pop() || 'index.html';
  const link = (href, text, extra = {}) => el('a', { href, text, 'aria-current': here === href.replace('/', '') ? 'page' : null, ...extra });

  const nav = el('nav', { class: 'nav', 'aria-label': 'Main' }, link('/', 'Browse items'));
  if (user) {
    nav.append(link('/report.html', 'Report an item', { class: 'cta' }), link('/dashboard.html', 'My dashboard'));
    if (user.role === 'admin') nav.append(link('/admin.html', 'Admin'));
    nav.append(el('button', {
      type: 'button', text: 'Log out (' + user.name.split(' ')[0] + ')',
      onclick: async () => {
        try { await api('/auth/logout', { method: 'POST' }); } catch { /* token may already be invalid */ }
        clearSession();
        location.href = '/';
      }
    }));
  } else {
    nav.append(link('/login.html', 'Log in'), link('/register.html', 'Sign up', { class: 'cta' }));
  }

  const header = document.getElementById('site-header');
  if (header) {
    header.className = 'site-header';
    header.append(el('div', { class: 'wrap' },
      el('a', { class: 'brand', href: '/' }, el('span', { class: 'brand-mark', 'aria-hidden': 'true' }), 'Campus Lost & Found'), nav));
  }
  const footer = document.getElementById('site-footer');
  if (footer) {
    footer.className = 'site-footer';
    footer.append(el('div', { class: 'wrap', text: 'Sai University · School of Computing and Data Science · Web Technology project 2026–27' }));
  }
}

renderChrome();
