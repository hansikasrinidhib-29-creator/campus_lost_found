// Generates campus-lost-found.postman_collection.json  (run: node postman/build.js)
const fs = require('fs');
const H = { 'Content-Type': 'application/json' };
const req = (name, method, path, { body, token, tests, pre } = {}) => ({
  name,
  event: [
    ...(pre ? [{ listen: 'prerequest', script: { type: 'text/javascript', exec: pre } }] : []),
    { listen: 'test', script: { type: 'text/javascript', exec: tests } }
  ],
  request: {
    method,
    header: [...(body ? [{ key: 'Content-Type', value: 'application/json' }] : []), ...(token ? [{ key: 'Authorization', value: 'Bearer {{' + token + '}}' }] : [])],
    ...(body ? { body: { mode: 'raw', raw: JSON.stringify(body, null, 2) } } : {}),
    url: { raw: '{{baseUrl}}' + path, host: ['{{baseUrl}}'], path: path.replace(/^\//, '').split('?')[0].split('/'), ...(path.includes('?') ? { query: path.split('?')[1].split('&').map(p => ({ key: p.split('=')[0], value: p.split('=')[1] })) } : {}) }
  }
});
const status = code => `pm.test('Status is ${code}', () => pm.response.to.have.status(${code}));`;
const item = { type: 'lost', name: 'Postman Test Wallet', category: 'Accessories', description: 'Brown leather wallet with two cards inside.', location: 'Cafeteria', date: '2026-11-20' };

const items = [
  req('01 Register user - success', 'POST', '/api/auth/register', {
    pre: ["pm.collectionVariables.set('email', 'student' + Date.now() + '@sai.edu');"],
    body: { name: 'Test Student', email: '{{email}}', password: 'secret123' },
    tests: [status(201), "const j = pm.response.json(); pm.test('Returns token', () => pm.expect(j.token).to.be.a('string')); pm.collectionVariables.set('userToken', j.token);"]
  }),
  req('02 Register - invalid input (short password)', 'POST', '/api/auth/register', {
    body: { name: 'Bad User', email: 'bad@sai.edu', password: '123' },
    tests: [status(400), "pm.test('Error message present', () => pm.expect(pm.response.json().error).to.be.a('string'));"]
  }),
  req('03 Login - wrong password', 'POST', '/api/auth/login', {
    body: { email: '{{email}}', password: 'wrongpass' },
    tests: [status(401)]
  }),
  req('04 Login admin (seeded)', 'POST', '/api/auth/login', {
    body: { email: 'admin@sai.edu', password: 'password123' },
    tests: [status(200), "pm.collectionVariables.set('adminToken', pm.response.json().token); pm.test('Role is admin', () => pm.expect(pm.response.json().user.role).to.eql('admin'));"]
  }),
  req('05 Get items - search and filter', 'GET', '/api/items?q=keys&type=found', {
    tests: [status(200), "pm.test('Has items array', () => pm.expect(pm.response.json().items).to.be.an('array'));"]
  }),
  req('06 Create item - unauthorized (no token)', 'POST', '/api/items', {
    body: item, tests: [status(401)]
  }),
  req('07 Create item - invalid input', 'POST', '/api/items', {
    token: 'userToken', body: { ...item, name: '', category: 'Spaceships' }, tests: [status(400)]
  }),
  req('08 Create item - success', 'POST', '/api/items', {
    token: 'userToken', body: item,
    tests: [status(201), "pm.collectionVariables.set('itemId', pm.response.json().item._id);"]
  }),
  req('09 Get item by ID', 'GET', '/api/items/{{itemId}}', {
    tests: [status(200), "pm.test('Name matches', () => pm.expect(pm.response.json().item.name).to.eql('Postman Test Wallet'));"]
  }),
  req('10 Update item', 'PUT', '/api/items/{{itemId}}', {
    token: 'userToken', body: { description: 'Brown leather wallet, initials S.T. stitched inside.' },
    tests: [status(200), "pm.test('Description updated', () => pm.expect(pm.response.json().item.description).to.include('initials'));"]
  }),
  req('11 Submit claim - owner cannot claim own item', 'POST', '/api/claims', {
    token: 'userToken', body: { itemId: '{{itemId}}', message: 'Trying to claim my own listing.' }, tests: [status(400)]
  }),
  req('12 Submit claim - success (admin account as claimant)', 'POST', '/api/claims', {
    token: 'adminToken', body: { itemId: '{{itemId}}', message: 'It has the initials S.T. stitched inside the flap.' },
    tests: [status(201), "pm.collectionVariables.set('claimId', pm.response.json().claim._id);"]
  }),
  req('13 Admin stats - forbidden for normal user', 'GET', '/api/admin/stats', { token: 'userToken', tests: [status(403)] }),
  req('14 Admin stats - success', 'GET', '/api/admin/stats', {
    token: 'adminToken', tests: [status(200), "pm.test('Has totals', () => pm.expect(pm.response.json().items).to.be.a('number'));"]
  }),
  req('15 Approve claim (listing owner)', 'PATCH', '/api/claims/{{claimId}}', {
    token: 'userToken', body: { status: 'approved' },
    tests: [status(200), "pm.test('Claim approved', () => pm.expect(pm.response.json().claim.status).to.eql('approved'));"]
  }),
  req('16 Item is now resolved', 'GET', '/api/items/{{itemId}}', {
    tests: [status(200), "pm.test('Item resolved', () => pm.expect(pm.response.json().item.status).to.eql('resolved'));"]
  }),
  req('17 Delete item', 'DELETE', '/api/items/{{itemId}}', { token: 'userToken', tests: [status(200)] }),
  req('18 Get deleted item - not found', 'GET', '/api/items/{{itemId}}', { tests: [status(404)] })
];

fs.writeFileSync(__dirname + '/campus-lost-found.postman_collection.json', JSON.stringify({
  info: { name: 'Campus Lost and Found API', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  variable: [{ key: 'baseUrl', value: 'http://localhost:3000' }],
  item: items
}, null, 2));
console.log('Wrote', items.length, 'requests');
