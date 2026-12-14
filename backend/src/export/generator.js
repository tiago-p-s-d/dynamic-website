const { exporters, exportDynamic, escapeHtml } = require('./blocks');

const BASE_CSS = `*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #111827;
}

h1, h2, h3, h4, p { margin: 0; white-space: pre-line; }

.page {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 2rem 1rem;
  max-width: 1100px;
  margin: 0 auto;
}`;

/** Renders a list of sibling blocks (and their children, recursively). */
function renderTree(nodes, parentId, depth, cssOut) {
  const indent = '  '.repeat(depth);
  return nodes
    .filter((n) => (n.parent_id ?? null) === parentId)
    .sort((a, b) => a.order_index - b.order_index || a.id - b.id)
    .map((node) => {
      const exporter = exporters[node.component];
      if (node.component === 'container') {
        const childrenHtml = renderTree(nodes, node.id, depth + 1, cssOut);
        const { html, css } = exporter(node, `b-${node.id}`, childrenHtml);
        if (css) cssOut.push(css);
        return indent + html.replace(/\n<\/div>$/, `\n${indent}</div>`);
      }
      if (exporter) {
        const { html, css } = exporter(node, `b-${node.id}`);
        if (css) cssOut.push(css);
        return indent + html;
      }
      if (node.template) {
        const { html } = exportDynamic(node, `b-${node.id}`);
        return indent + html;
      }
      return `${indent}<!-- componente "${escapeHtml(node.component)}" ainda não tem exportador -->`;
    })
    .join('\n');
}

/**
 * Generates a standalone page.
 * @param page { title, url, components: [{ id, parent_id, component, order_index, config }] }
 * @returns {{ path: string, content: string }[]} index.html, styles.css, script.js
 */
function generatePage(page) {
  const css = [];
  const body = renderTree(page.components || [], null, 2, css);
  const generatedAt = new Date().toISOString();

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(page.title)}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="page">
${body}
  </main>
  <script src="script.js"></script>
</body>
</html>
`;

  const customCss = typeof page.custom_css === 'string' && page.custom_css.trim()
    ? '\n/* ---------- CSS personalizado da página ---------- */\n\n' + page.custom_css.trim() + '\n'
    : '';
  const styles = `/* Gerado pelo Page Builder em ${generatedAt} — página ${page.url} */

${BASE_CSS}
${css.length ? '\n/* ---------- componentes ---------- */\n\n' + css.join('\n\n') + '\n' : ''}${customCss}`;

  const customJs = typeof page.custom_js === 'string' && page.custom_js.trim()
    ? '\n    ' + page.custom_js.trim().replace(/\n/g, '\n    ')
    : '\n    // Adicione aqui o comportamento da página.';
  const script = `// Gerado pelo Page Builder em ${generatedAt} — página ${page.url}
(function () {
  'use strict';

  var page = ${JSON.stringify({ title: page.title, url: page.url })};

  document.addEventListener('DOMContentLoaded', function () {
    document.documentElement.dataset.page = page.url;${customJs}
  });
})();
`;

  return [
    { path: 'index.html', content: html },
    { path: 'styles.css', content: styles },
    { path: 'script.js', content: script },
  ];
}

/** Folder for a page inside a site export: "/" → "", "/blog/post" → "blog/post/". */
function pageFolder(url) {
  const clean = String(url).replace(/^\/+|\/+$/g, '');
  return clean ? `${clean}/` : '';
}

/** Generates every page; each lives in a folder matching its route. */
function generateSite(pages) {
  return pages.flatMap((page) =>
    generatePage(page).map((file) => ({ ...file, path: pageFolder(page.url) + file.path }))
  );
}

module.exports = { generatePage, generateSite, pageFolder };
