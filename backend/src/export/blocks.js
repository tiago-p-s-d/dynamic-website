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
        margin: px(c.margin),
        padding: px(c.padding),
      }),
    };
  },
};

module.exports = { exporters, escapeHtml };
