import { api, setSession, getUser } from './app.js';

if (getUser()) location.href = '/';
const $ = id => document.getElementById(id);

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  $('error').hidden = true;
  if (!$('form').checkValidity()) { $('error').textContent = 'Enter your email and password.'; $('error').hidden = false; return; }
  try {
    const { token, user } = await api('/auth/login', { method: 'POST', body: { email: $('email').value, password: $('password').value } });
    setSession(token, user);
    const next = new URLSearchParams(location.search).get('next');
    location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  } catch (err) {
    $('error').textContent = err.message;
    $('error').hidden = false;
  }
});
