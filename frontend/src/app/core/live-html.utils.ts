import { PageComponentNode } from './models';
import { px, str } from './style.utils';

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const inlineStyle = (entries: [string, string | null][]) => {
  const s = entries
    .filter(([, v]) => v !== null && v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
  return s ? ` style="${esc(s)}"` : '';
};

const TEXT_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'span']);

function renderNode(node: PageComponentNode, all: PageComponentNode[], depth: number): string {
  const indent = '  '.repeat(depth);
  const c = node.config || {};

  if (node.component === 'container') {
    const bw = px(c['borderWidth']);
    const bc = str(c['borderColor']);
    const style = inlineStyle([
      ['display', 'flex'],
      ['flex-direction', str(c['direction']) ?? 'column'],
      ['gap', px(c['gap']) ?? '12px'],
      ['justify-content', str(c['justifyContent'])],
      ['align-items', str(c['alignItems'])],
      ['flex-wrap', str(c['flexWrap'])],
      ['background-color', str(c['backgroundColor'])],
      ['border', bw || bc ? `${bw ?? '1px'} solid ${bc ?? '#d1d5db'}` : null],
      ['border-radius', px(c['borderRadius'])],
      ['padding', px(c['padding']) ?? '16px'],
      ['margin', px(c['margin'])],
      ['width', px(c['width'])],
      ['height', px(c['height'])],
      ['max-width', px(c['maxWidth'])],
    ]);
    const children = all
      .filter((child) => child.parent_id === node.id)
      .sort((a, b) => a.order_index - b.order_index || a.id - b.id)
      .map((child) => renderNode(child, all, depth + 1))
      .join('\n');
    return children ? `${indent}<div${style}>\n${children}\n${indent}</div>` : `${indent}<div${style}></div>`;
  }

  if (node.component === 'text') {
    const tag = TEXT_TAGS.has(String(c['tag'])) ? String(c['tag']) : 'p';
    const style = inlineStyle([
      ['color', str(c['color'])],
      ['background-color', str(c['backgroundColor'])],
      ['font-size', px(c['fontSize'])],
      ['font-weight', str(c['fontWeight'])],
      ['font-style', str(c['fontStyle'])],
      ['text-align', str(c['textAlign'])],
      ['line-height', str(c['lineHeight'])],
      ['width', px(c['width'])],
      ['height', px(c['height'])],
      ['margin', px(c['margin'])],
      ['padding', px(c['padding'])],
    ]);
    return `${indent}<${tag}${style}>${esc(c['text'])}</${tag}>`;
  }

  if (node.component === 'button') {
    const label = esc(c['label'] || 'Botão');
    const href = str(c['href']);
    const target = c['target'] === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
    const style = inlineStyle([
      ['display', 'inline-block'],
      ['text-decoration', 'none'],
      ['color', str(c['color']) ?? '#ffffff'],
      ['background-color', str(c['backgroundColor']) ?? '#2563eb'],
      ['font-size', px(c['fontSize']) ?? '16px'],
      ['font-weight', str(c['fontWeight']) ?? '600'],
      ['border-radius', px(c['borderRadius']) ?? '6px'],
      ['padding', `${px(c['paddingY']) ?? '10px'} ${px(c['paddingX']) ?? '20px'}`],
      ['width', px(c['width'])],
      ['height', px(c['height'])],
      ['margin', px(c['margin'])],
    ]);
    const inner = href ? `<a href="${esc(href)}"${target}${style}>${label}</a>` : `<button type="button"${style}>${label}</button>`;
    const align = str(c['align']);
    return `${indent}<div${align ? ` style="text-align: ${esc(align)}"` : ''}>${inner}</div>`;
  }

  if (node.component === 'image') {
    const src = str(c['src']);
    const alt = esc(c['alt'] ?? '');
    const style = inlineStyle([
      ['max-width', '100%'],
      ['width', px(c['width'])],
      ['height', px(c['height'])],
      ['object-fit', str(c['objectFit'])],
      ['border-radius', px(c['borderRadius'])],
      ['margin', px(c['margin'])],
    ]);
    const align = str(c['align']);
    const img = src ? `<img src="${esc(src)}" alt="${alt}"${style} />` : '';
    return `${indent}<div${align ? ` style="text-align: ${esc(align)}"` : ''}>${img}</div>`;
  }

  if (node.component === 'html') {
    return `${indent}${String(c['html'] ?? '')}`;
  }

  if (node.template) {
    const rendered = node.template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => esc(c[k] ?? ''));
    return `${indent}${rendered}`;
  }

  return `${indent}<!-- ${esc(node.component)} #${node.id} -->`;
}

/** Generates a live HTML preview string of the page from the current component tree. */
export function buildLiveHtml(allBlocks: PageComponentNode[]): string {
  const roots = allBlocks
    .filter((c) => c.parent_id === null)
    .sort((a, b) => a.order_index - b.order_index || a.id - b.id);
  const inner = roots.map((r) => renderNode(r, allBlocks, 1)).join('\n');
  return inner ? `<main class="page">\n${inner}\n</main>` : '<main class="page"></main>';
}
