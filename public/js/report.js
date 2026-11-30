import { api, requireLogin, el, fillSelect, fmtDate, toast, CATEGORIES, LOCATIONS } from './app.js';

if (!requireLogin()) throw new Error('redirecting');
const $ = id => document.getElementById(id);
const form = $('form');
const editId = new URLSearchParams(location.search).get('edit');

fillSelect($('category'), CATEGORIES, 'Choose a category');
fillSelect($('location'), LOCATIONS, 'Choose a location');
$('date').max = new Date().toISOString().slice(0, 10);
$('date').value = $('date').max;

const typeValue = () => form.querySelector('input[name="type"]:checked').value;

// Custom feature: duplicate-item alert (debounced)
let timer;
function checkDuplicates() {
  clearTimeout(timer);
  if (editId) return;
  timer = setTimeout(async () => {
    const name = $('name').value.trim();
    if (name.length < 3 || !$('category').value) { $('dupes').hidden = true; return; }
    try {
      const params = new URLSearchParams({ type: typeValue(), category: $('category').value, name });
      const { matches } = await api('/items/duplicates?' + params);
      if (!matches.length) { $('dupes').hidden = true; return; }
      const other = typeValue() === 'lost' ? 'found' : 'lost';
      $('dupes').replaceChildren(
        el('strong', { text: `Possible match: ${matches.length} open ${other} listing${matches.length > 1 ? 's' : ''} look similar.` }),
        el('ul', {}, matches.map(m => el('li', {}, el('a', { href: '/item.html?id=' + m._id, target: '_blank', rel: 'noopener', text: m.name }), ` · ${m.location} · ${fmtDate(m.date)}`)))
      );
      $('dupes').hidden = false;
    } catch { $('dupes').hidden = true; }
  }, 400);
}
['name', 'category'].forEach(id => $(id).addEventListener('input', checkDuplicates));
form.querySelectorAll('input[name="type"]').forEach(r => r.addEventListener('change', checkDuplicates));

if (editId) {
  $('title').textContent = 'Edit listing';
  $('submit').textContent = 'Save changes';
  api('/items/' + editId).then(({ item }) => {
    form.querySelector(`input[name="type"][value="${item.type}"]`).checked = true;
    $('name').value = item.name;
    $('category').value = item.category;
    $('location').value = item.location;
    $('date').value = item.date.slice(0, 10);
    $('description').value = item.description;
  }).catch(err => { $('error').textContent = err.message; $('error').hidden = false; });
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  $('error').hidden = true;
  if (!form.checkValidity()) { form.reportValidity(); return; }
  const file = $('image').files[0];
  if (file && file.size > 2 * 1024 * 1024) { $('error').textContent = 'Image must be 2 MB or smaller.'; $('error').hidden = false; return; }

  $('submit').disabled = true;
  try {
    const { item } = await api(editId ? '/items/' + editId : '/items', { method: editId ? 'PUT' : 'POST', form: new FormData(form) });
    toast(editId ? 'Changes saved' : 'Report submitted');
    location.href = '/item.html?id=' + item._id;
  } catch (err) {
    $('error').textContent = err.message;
    $('error').hidden = false;
    $('submit').disabled = false;
  }
});
