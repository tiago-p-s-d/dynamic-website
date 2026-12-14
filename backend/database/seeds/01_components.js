/**
 * Centralizes component definitions (template + editable schema) in the database.
 * Uses upsert so it can be re-run safely even when page_components reference these rows.
 * @param { import("knex").Knex } knex
 */
exports.seed = async function (knex) {
  const spacing = (key, label) => ({ key, label, type: 'number', min: 0, step: 1, hint: 'em px' });

  const components = [
    {
      name: 'text',
      description: 'Bloco de texto configurável (título, parágrafo, cores, alinhamento)',
      template: '<{{tag}} style="color: {{color}}; background-color: {{backgroundColor}}; font-size: {{fontSize}}px; font-weight: {{fontWeight}}; font-style: {{fontStyle}}; text-align: {{textAlign}}; line-height: {{lineHeight}}; margin: {{margin}}px; padding: {{padding}}px;">{{text}}</{{tag}}>',
      schema: JSON.stringify({
        label: 'Texto',
        defaults: { text: 'Novo texto', tag: 'p', fontSize: 16 },
        fields: [
          { key: 'text', label: 'Texto', type: 'textarea' },
          {
            key: 'tag', label: 'Tipo', type: 'select',
            options: [
              { value: 'p', label: 'Parágrafo' },
              { value: 'h1', label: 'Título 1' },
              { value: 'h2', label: 'Título 2' },
              { value: 'h3', label: 'Título 3' },
              { value: 'h4', label: 'Título 4' },
              { value: 'span', label: 'Inline' },
            ],
          },
          { key: 'fontSize', label: 'Tamanho da fonte', type: 'number', min: 8, max: 160, step: 1, hint: 'em px' },
          {
            key: 'fontWeight', label: 'Peso', type: 'select',
            options: [
              { value: '300', label: 'Leve (300)' },
              { value: '400', label: 'Normal (400)' },
              { value: '500', label: 'Médio (500)' },
              { value: '600', label: 'Semi-negrito (600)' },
              { value: '700', label: 'Negrito (700)' },
              { value: '900', label: 'Black (900)' },
            ],
          },
          {
            key: 'fontStyle', label: 'Estilo', type: 'select',
            options: [
              { value: 'normal', label: 'Normal' },
              { value: 'italic', label: 'Itálico' },
            ],
          },
          {
            key: 'textAlign', label: 'Alinhamento', type: 'select',
            options: [
              { value: 'left', label: 'Esquerda' },
              { value: 'center', label: 'Centro' },
              { value: 'right', label: 'Direita' },
              { value: 'justify', label: 'Justificado' },
            ],
          },
          { key: 'lineHeight', label: 'Altura da linha', type: 'number', min: 0.5, max: 4, step: 0.1, hint: 'multiplicador, ex.: 1.5' },
          { key: 'color', label: 'Cor do texto', type: 'color' },
          { key: 'backgroundColor', label: 'Cor de fundo', type: 'color' },
          spacing('margin', 'Margem'),
          spacing('padding', 'Espaçamento interno'),
        ],
      }),
    },
    {
      name: 'button',
      description: 'Botão com link/navegação e estilo configurável',
      template: '<div style="text-align: {{align}};"><a href="{{href}}" target="{{target}}" style="display: inline-block; text-decoration: none; color: {{color}}; background-color: {{backgroundColor}}; font-size: {{fontSize}}px; font-weight: {{fontWeight}}; border-radius: {{borderRadius}}px; padding: {{paddingY}}px {{paddingX}}px; margin: {{margin}}px;">{{label}}</a></div>',
      schema: JSON.stringify({
        label: 'Botão',
        defaults: { label: 'Clique aqui', href: '', target: '_self', backgroundColor: '#2563eb', color: '#ffffff', fontSize: 16, borderRadius: 6, paddingX: 20, paddingY: 10 },
        fields: [
          { key: 'label', label: 'Texto do botão', type: 'text' },
          { key: 'href', label: 'Link (URL ou rota)', type: 'text', hint: 'Opcional, ex.: /contato' },
          {
            key: 'target', label: 'Abrir em', type: 'select',
            options: [
              { value: '_self', label: 'Mesma aba' },
              { value: '_blank', label: 'Nova aba' },
            ],
          },
          {
            key: 'align', label: 'Alinhamento', type: 'select',
            options: [
              { value: 'left', label: 'Esquerda' },
              { value: 'center', label: 'Centro' },
              { value: 'right', label: 'Direita' },
            ],
          },
          { key: 'fontSize', label: 'Tamanho da fonte', type: 'number', min: 10, max: 72, step: 1, hint: 'em px' },
          {
            key: 'fontWeight', label: 'Peso', type: 'select',
            options: [
              { value: '400', label: 'Normal (400)' },
              { value: '500', label: 'Médio (500)' },
              { value: '600', label: 'Semi-negrito (600)' },
              { value: '700', label: 'Negrito (700)' },
            ],
          },
          { key: 'color', label: 'Cor do texto', type: 'color' },
          { key: 'backgroundColor', label: 'Cor de fundo', type: 'color' },
          { key: 'borderRadius', label: 'Arredondamento', type: 'number', min: 0, max: 100, step: 1, hint: 'em px' },
          spacing('paddingX', 'Padding horizontal'),
          spacing('paddingY', 'Padding vertical'),
          spacing('margin', 'Margem'),
        ],
      }),
    },
    {
      name: 'image',
      description: 'Imagem (src, alt, dimensões, object-fit)',
      template: '<div style="text-align: {{align}};"><img src="{{src}}" alt="{{alt}}" style="max-width: 100%; width: {{width}}; height: {{height}}; object-fit: {{objectFit}}; border-radius: {{borderRadius}}px; margin: {{margin}}px;" /></div>',
      schema: JSON.stringify({
        label: 'Imagem',
        defaults: { src: '', alt: '', objectFit: 'cover', borderRadius: 0 },
        fields: [
          { key: 'src', label: 'URL da imagem (src)', type: 'text', hint: 'https://... ou /assets/...' },
          { key: 'alt', label: 'Texto alternativo (alt)', type: 'text' },
          {
            key: 'align', label: 'Alinhamento', type: 'select',
            options: [
              { value: 'left', label: 'Esquerda' },
              { value: 'center', label: 'Centro' },
              { value: 'right', label: 'Direita' },
            ],
          },
          { key: 'width', label: 'Largura', type: 'text', hint: 'ex.: 100% ou 400px' },
          { key: 'height', label: 'Altura', type: 'text', hint: 'ex.: auto ou 240px' },
          {
            key: 'objectFit', label: 'Ajuste (object-fit)', type: 'select',
            options: [
              { value: 'cover', label: 'Cobrir (cover)' },
              { value: 'contain', label: 'Conter (contain)' },
              { value: 'fill', label: 'Esticar (fill)' },
              { value: 'none', label: 'Original (none)' },
            ],
          },
          { key: 'borderRadius', label: 'Arredondamento', type: 'number', min: 0, max: 200, step: 1, hint: 'em px' },
          spacing('margin', 'Margem'),
        ],
      }),
    },
    {
      name: 'container',
      description: 'Agrupa outros componentes em flex (suporta filhos aninhados)',
      template: '<div style="display: flex; flex-direction: {{direction}}; gap: {{gap}}px; padding: {{padding}}px;">{{children}}</div>',
      schema: JSON.stringify({
        label: 'Container',
        defaults: { direction: 'column', gap: 12, padding: 16 },
        fields: [
          {
            key: 'direction', label: 'Direção (Flex)', type: 'select',
            options: [
              { value: 'column', label: 'Vertical (column)' },
              { value: 'row', label: 'Horizontal (row)' },
            ],
          },
          { key: 'gap', label: 'Espaço entre filhos (gap)', type: 'number', min: 0, max: 200, step: 1, hint: 'em px' },
          {
            key: 'justifyContent', label: 'Alinhamento principal', type: 'select',
            options: [
              { value: 'flex-start', label: 'Início' },
              { value: 'center', label: 'Centro' },
              { value: 'flex-end', label: 'Fim' },
              { value: 'space-between', label: 'Espaço entre' },
              { value: 'space-around', label: 'Espaço ao redor' },
            ],
          },
          {
            key: 'alignItems', label: 'Alinhamento cruzado', type: 'select',
            options: [
              { value: 'stretch', label: 'Esticar' },
              { value: 'flex-start', label: 'Início' },
              { value: 'center', label: 'Centro' },
              { value: 'flex-end', label: 'Fim' },
            ],
          },
          {
            key: 'flexWrap', label: 'Quebra de linha', type: 'select',
            options: [
              { value: 'nowrap', label: 'Sem quebra' },
              { value: 'wrap', label: 'Quebrar linha (wrap)' },
            ],
          },
          { key: 'backgroundColor', label: 'Cor de fundo', type: 'color' },
          { key: 'borderColor', label: 'Cor da borda', type: 'color' },
          { key: 'borderWidth', label: 'Espessura da borda', type: 'number', min: 0, max: 20, step: 1, hint: 'em px' },
          { key: 'borderRadius', label: 'Arredondamento', type: 'number', min: 0, max: 100, step: 1, hint: 'em px' },
          { key: 'maxWidth', label: 'Largura máxima', type: 'text', hint: 'ex.: 800px ou 100%' },
          spacing('padding', 'Espaçamento interno'),
          spacing('margin', 'Margem'),
        ],
      }),
    },
    {
      name: 'html',
      description: 'Bloco de HTML e CSS customizado',
      template: '{{html}}',
      schema: JSON.stringify({
        label: 'HTML Customizado',
        defaults: { html: '<div class="custom-box">Meu HTML</div>', css: '' },
        fields: [
          { key: 'html', label: 'Código HTML', type: 'textarea', hint: 'Cole ou escreva HTML livremente' },
          { key: 'css', label: 'CSS (opcional)', type: 'textarea', hint: 'Estilos aplicados junto ao bloco' },
          { key: 'backgroundColor', label: 'Cor de fundo', type: 'color' },
          spacing('padding', 'Espaçamento interno'),
          spacing('margin', 'Margem'),
        ],
      }),
    },
    {
      name: 'link',
      description: 'Link HTML (<a>) centralizado no banco',
      template: '<a href="{{href}}" target="{{target}}" style="color: {{color}}; font-size: {{fontSize}}px; text-decoration: {{underline}};">{{text}}</a>',
      schema: JSON.stringify({
        label: 'Link',
        defaults: { text: 'Acessar link', href: 'https://example.com', target: '_self', color: '#2563eb', fontSize: 16, underline: 'underline' },
        fields: [
          { key: 'text', label: 'Texto do link', type: 'text' },
          { key: 'href', label: 'URL (href)', type: 'text' },
          {
            key: 'target', label: 'Abrir em', type: 'select',
            options: [
              { value: '_self', label: 'Mesma aba' },
              { value: '_blank', label: 'Nova aba' },
            ],
          },
          { key: 'color', label: 'Cor', type: 'color' },
          { key: 'fontSize', label: 'Tamanho da fonte', type: 'number', min: 10, max: 72, step: 1, hint: 'em px' },
          {
            key: 'underline', label: 'Sublinhado', type: 'select',
            options: [
              { value: 'underline', label: 'Com sublinhado' },
              { value: 'none', label: 'Sem sublinhado' },
            ],
          },
        ],
      }),
    },
  ];

  await knex('components')
    .insert(components)
    .onConflict('name')
    .merge(['description', 'template', 'schema']);
};
