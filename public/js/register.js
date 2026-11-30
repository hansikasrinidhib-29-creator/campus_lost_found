import { api, setSession, getUser } from './app.js';

if (getUser()) location.href = '/';
const $ = id => document.getElementById(id);

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  $('error').hidden = true;
  if (!$('form').checkValidity()) {
    $('error').textContent = 'Check your details: name (2+ characters), a valid email and a password of 6+ characters.';
    $('error').hidden = false;
    return;
  }
  try {
    const { token, user } = await api('/auth/register', {
      method: 'POST', body: { name: $('name').value, email: $('email').value, password: $('password').value }
    });
    setSession(token, user);
    location.href = '/';
  } catch (err) {
    $('error').textContent = err.message;
    $('error').hidden = false;
  }
});
