const test = require('node:test');
const assert = require('node:assert/strict');
const { exporters, escapeHtml } = require('../src/export/blocks');
const { generatePage, generateSite, pageFolder } = require('../src/export/generator');

test('escapeHtml escapes special HTML characters', () => {
  assert.equal(escapeHtml('<script>"a" & \'b\'</script>'), '&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;');
});

test('exporters.text generates safe HTML and CSS rules', () => {
  const result = exporters.text(
    {
      id: 7,
      component: 'text',
      config: { tag: 'h1', text: 'Olá <Mundo>', color: '#1d4ed8', fontSize: 32, margin: 8 },
    },
    'b-7',
  );

  assert.equal(result.html, '<h1 class="b-7">Olá &lt;Mundo&gt;</h1>');
  assert.match(result.css, /\.b-7 \{/);
  assert.match(result.css, /color: #1d4ed8;/);
  assert.match(result.css, /font-size: 32px;/);
  assert.match(result.css, /margin: 8px;/);
});

test('exporters.text falls back to <p> for unsupported tags and strips unsafe CSS chars', () => {
  const result = exporters.text(
    {
      id: 2,
      component: 'text',
      config: { tag: 'script', text: 'Safe', color: 'red; } <x>' },
    },
    'b-2',
  );

  assert.equal(result.html, '<p class="b-2">Safe</p>');
  assert.equal(result.css, '.b-2 {\n  color: red  x;\n}');
});

test('generatePage outputs index.html, styles.css, and script.js in order', () => {
  const files = generatePage({
    title: 'Home',
    url: '/',
    components: [
      { id: 2, parent_id: null, component: 'text', order_index: 1, config: { text: 'Segundo' } },
      { id: 1, parent_id: null, component: 'text', order_index: 0, config: { tag: 'h1', text: 'Primeiro' } },
    ],
  });

  assert.deepEqual(files.map((f) => f.path), ['index.html', 'styles.css', 'script.js']);
  const html = files[0].content;
  assert.ok(html.indexOf('Primeiro') < html.indexOf('Segundo'));
  assert.match(html, /<title>Home<\/title>/);
});

test('pageFolder and generateSite organize routes into folders', () => {
  assert.equal(pageFolder('/'), '');
  assert.equal(pageFolder('/blog/post'), 'blog/post/');

  const files = generateSite([
    { title: 'Home', url: '/', components: [] },
    { title: 'Sobre', url: '/sobre', components: [] },
  ]);

  assert.deepEqual(
    files.map((f) => f.path),
    ['index.html', 'styles.css', 'script.js', 'sobre/index.html', 'sobre/styles.css', 'sobre/script.js'],
  );
});
