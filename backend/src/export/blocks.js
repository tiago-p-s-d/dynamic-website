/**
 * Static exporters for each block type: config → { html, css }.
 * Keep in sync with the Angular blocks in frontend/src/app/blocks.
 */

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Blocks characters that could break out of a CSS declaration. */
const cssValue = (value) => String(value).replace(/[;{}<>\\]/g, '').trim();

const px = (value) => {
  if (value === undefined || value === null || value === '') return null;
  return typeof value === 'number' ? `${value}px` : cssValue(value);
};
const str = (value) => (value === undefined || value === null || value === '' ? null : cssValue(value));

/** Builds a CSS rule from a { property: value } map, skipping empty values. */
function cssRule(selector, declarations) {
  const body = Object.entries(declarations)
    .filter(([, v]) => v !== null && v !== '')
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n');
  return body ? `${selector} {\n${body}\n}` : '';
}

const TEXT_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'span']);

const exporters = {
  text(block, cls) {
    const c = block.config || {};
    const tag = TEXT_TAGS.has(c.tag) ? c.tag : 'p';
    return {
      html: `<${tag} class="${cls}">${escapeHtml(c.text ?? '')}</${tag}>`,
      css: cssRule(`.${cls}`, {
        color: str(c.color),
        'background-color': str(c.backgroundColor),
        'font-size': px(c.fontSize),
        'font-weight': str(c.fontWeight),
        'font-style': str(c.fontStyle),
        'text-align': str(c.textAlign),
        'line-height': str(c.lineHeight),
        width: px(c.width),
        height: px(c.height),
        margin: px(c.margin),
        padding: px(c.padding),
      }),
    };
  },

  button(block, cls) {
    const c = block.config || {};
    const label = escapeHtml(c.label || 'Botão');
    const href = c.href ? escapeHtml(c.href) : '';
    const target = c.target === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
    const btnHtml = href
      ? `<a class="${cls}-btn" href="${href}"${target}>${label}</a>`
      : `<button type="button" class="${cls}-btn">${label}</button>`;
    const py = px(c.paddingY) || '10px';
    const pxVal = px(c.paddingX) || '20px';

    const wrapCss = cssRule(`.${cls}`, { 'text-align': str(c.align) });
    const btnCss = cssRule(`.${cls}-btn`, {
      display: 'inline-block',
      border: '0',
      cursor: 'pointer',
      'text-decoration': 'none',
      'font-family': 'inherit',
      'line-height': '1.2',
      color: str(c.color) || '#ffffff',
      'background-color': str(c.backgroundColor) || '#2563eb',
      'font-size': px(c.fontSize) || '16px',
      'font-weight': str(c.fontWeight) || '600',
      'border-radius': px(c.borderRadius) || '6px',
      padding: `${py} ${pxVal}`,
      width: px(c.width),
      height: px(c.height),
      margin: px(c.margin),
    });

    return {
      html: `<div class="${cls}">${btnHtml}</div>`,
      css: [wrapCss, btnCss].filter(Boolean).join('\n\n'),
    };
  },

  image(block, cls) {
    const c = block.config || {};
    const src = c.src ? escapeHtml(c.src) : '';
    const alt = escapeHtml(c.alt ?? '');
    const wrapCss = cssRule(`.${cls}`, { 'text-align': str(c.align) });
    const imgCss = cssRule(`.${cls}-img`, {
      'max-width': '100%',
      display: 'inline-block',
      width: px(c.width),
      height: px(c.height),
      'object-fit': str(c.objectFit),
      'border-radius': px(c.borderRadius),
      margin: px(c.margin),
    });
    return {
      html: src ? `<div class="${cls}"><img class="${cls}-img" src="${src}" alt="${alt}" /></div>` : `<div class="${cls}"></div>`,
      css: [wrapCss, imgCss].filter(Boolean).join('\n\n'),
    };
  },

  container(block, cls, childrenHtml = '') {
    const c = block.config || {};
    const bw = px(c.borderWidth);
    const bc = str(c.borderColor);
    return {
      html: `<div class="${cls}">\n${childrenHtml}\n</div>`,
      css: cssRule(`.${cls}`, {
        display: 'flex',
        'flex-direction': str(c.direction) || 'column',
        gap: px(c.gap) || '12px',
        'justify-content': str(c.justifyContent),
        'align-items': str(c.alignItems),
        'flex-wrap': str(c.flexWrap),
        'background-color': str(c.backgroundColor),
        border: bw || bc ? `${bw || '1px'} solid ${bc || '#d1d5db'}` : null,
        'border-radius': px(c.borderRadius),
        padding: px(c.padding) || '16px',
        margin: px(c.margin),
        width: px(c.width),
        height: px(c.height),
        'max-width': px(c.maxWidth),
      }),
    };
  },

  html(block, cls) {
    const c = block.config || {};
    const boxCss = cssRule(`.${cls}`, {
      'background-color': str(c.backgroundColor),
      width: px(c.width),
      height: px(c.height),
      padding: px(c.padding),
      margin: px(c.margin),
    });
    const customCss = typeof c.css === 'string' && c.css.trim() ? c.css.trim() : '';
    return {
      html: `<div class="${cls}">${c.html ?? ''}</div>`,
      css: [boxCss, customCss].filter(Boolean).join('\n\n'),
    };
  },
};

function exportDynamic(block, cls) {
  const cfg = block.config || {};
  const html = String(block.template || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) =>
    escapeHtml(cfg[key] ?? ''),
  );
  return { html: `<div class="${cls}">${html}</div>`, css: '' };
}

module.exports = { exporters, exportDynamic, escapeHtml };
