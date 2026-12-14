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
          { key: 'width', label: 'Largura (width)', type: 'text', hint: 'ex.: 100% ou 400px' },
          { key: 'height', label: 'Altura (height)', type: 'text', hint: 'ex.: auto ou 120px' },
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
          { key: 'width', label: 'Largura (width)', type: 'text', hint: 'ex.: auto, 100% ou 200px' },
          { key: 'height', label: 'Altura (height)', type: 'text', hint: 'ex.: auto ou 44px' },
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
          { key: 'width', label: 'Largura (width)', type: 'text', hint: 'ex.: 100% ou 500px' },
          { key: 'height', label: 'Altura (height)', type: 'text', hint: 'ex.: auto ou 300px' },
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
          { key: 'width', label: 'Largura (width)', type: 'text', hint: 'ex.: 100% ou 400px' },
          { key: 'height', label: 'Altura (height)', type: 'text', hint: 'ex.: auto ou 200px' },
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
    {
      name: 'input',
      description: 'Campo de entrada HTML (<input>)',
      template: '<input type="{{type}}" name="{{name}}" placeholder="{{placeholder}}" style="width: {{width}}; height: {{height}}; padding: {{padding}}px; border: 1px solid {{borderColor}}; border-radius: {{borderRadius}}px; font-size: {{fontSize}}px;" />',
      schema: JSON.stringify({
        label: 'Campo de Texto (Input)',
        defaults: { type: 'text', name: 'campo', placeholder: 'Digite aqui...', width: '100%', height: '40px', padding: 10, borderColor: '#d1d5db', borderRadius: 6, fontSize: 14 },
        fields: [
          {
            key: 'type', label: 'Tipo', type: 'select',
            options: [
              { value: 'text', label: 'Texto (text)' },
              { value: 'email', label: 'E-mail (email)' },
              { value: 'password', label: 'Senha (password)' },
              { value: 'number', label: 'Número (number)' },
              { value: 'tel', label: 'Telefone (tel)' },
              { value: 'url', label: 'URL (url)' },
            ],
          },
          { key: 'name', label: 'Nome (name)', type: 'text' },
          { key: 'placeholder', label: 'Placeholder', type: 'text' },
          { key: 'width', label: 'Largura (width)', type: 'text' },
          { key: 'height', label: 'Altura (height)', type: 'text' },
          { key: 'fontSize', label: 'Tamanho da fonte', type: 'number', min: 10, max: 48, step: 1 },
          { key: 'borderColor', label: 'Cor da borda', type: 'color' },
          { key: 'borderRadius', label: 'Arredondamento', type: 'number', min: 0, max: 50, step: 1 },
          spacing('padding', 'Espaçamento interno'),
        ],
      }),
    },
    {
      name: 'textarea',
      description: 'Área de texto multilinha (<textarea>)',
      template: '<textarea name="{{name}}" placeholder="{{placeholder}}" rows="{{rows}}" style="width: {{width}}; height: {{height}}; padding: {{padding}}px; border: 1px solid {{borderColor}}; border-radius: {{borderRadius}}px; font-size: {{fontSize}}px;"></textarea>',
      schema: JSON.stringify({
        label: 'Área de Texto (Textarea)',
        defaults: { name: 'mensagem', placeholder: 'Escreva sua mensagem...', rows: 4, width: '100%', padding: 10, borderColor: '#d1d5db', borderRadius: 6, fontSize: 14 },
        fields: [
          { key: 'name', label: 'Nome (name)', type: 'text' },
          { key: 'placeholder', label: 'Placeholder', type: 'text' },
          { key: 'rows', label: 'Linhas (rows)', type: 'number', min: 1, max: 20, step: 1 },
          { key: 'width', label: 'Largura (width)', type: 'text' },
          { key: 'height', label: 'Altura (height)', type: 'text' },
          { key: 'fontSize', label: 'Tamanho da fonte', type: 'number', min: 10, max: 48, step: 1 },
          { key: 'borderColor', label: 'Cor da borda', type: 'color' },
          { key: 'borderRadius', label: 'Arredondamento', type: 'number', min: 0, max: 50, step: 1 },
          spacing('padding', 'Espaçamento interno'),
        ],
      }),
    },
    {
      name: 'divider',
      description: 'Linha divisória horizontal (<hr>)',
      template: '<hr style="border: 0; border-top: {{thickness}}px solid {{color}}; width: {{width}}; margin: {{margin}}px auto;" />',
      schema: JSON.stringify({
        label: 'Divisor (<hr>)',
        defaults: { thickness: 1, color: '#e5e7eb', width: '100%', margin: 16 },
        fields: [
          { key: 'thickness', label: 'Espessura', type: 'number', min: 1, max: 20, step: 1, hint: 'em px' },
          { key: 'color', label: 'Cor', type: 'color' },
          { key: 'width', label: 'Largura (width)', type: 'text', hint: 'ex.: 100% ou 200px' },
          spacing('margin', 'Margem vertical'),
        ],
      }),
    },
    {
      name: 'card',
      description: 'Cartão com título e descrição',
      template: '<div style="width: {{width}}; height: {{height}}; background-color: {{backgroundColor}}; border: 1px solid {{borderColor}}; border-radius: {{borderRadius}}px; padding: {{padding}}px; margin: {{margin}}px;"><h3 style="margin: 0 0 8px; color: {{titleColor}};">{{title}}</h3><p style="margin: 0; color: {{textColor}};">{{body}}</p></div>',
      schema: JSON.stringify({
        label: 'Card',
        defaults: { title: 'Título do Card', body: 'Descrição do conteúdo.', width: '100%', backgroundColor: '#ffffff', borderColor: '#e5e7eb', borderRadius: 8, padding: 20, titleColor: '#111827', textColor: '#4b5563' },
        fields: [
          { key: 'title', label: 'Título', type: 'text' },
          { key: 'body', label: 'Conteúdo', type: 'textarea' },
          { key: 'width', label: 'Largura (width)', type: 'text' },
          { key: 'height', label: 'Altura (height)', type: 'text' },
          { key: 'titleColor', label: 'Cor do título', type: 'color' },
          { key: 'textColor', label: 'Cor do texto', type: 'color' },
          { key: 'backgroundColor', label: 'Cor de fundo', type: 'color' },
          { key: 'borderColor', label: 'Cor da borda', type: 'color' },
          { key: 'borderRadius', label: 'Arredondamento', type: 'number', min: 0, max: 50, step: 1 },
          spacing('padding', 'Espaçamento interno'),
          spacing('margin', 'Margem'),
        ],
      }),
    },
    {
      name: 'section',
      description: 'Seção HTML semântica (<section>)',
      template: '<section style="width: {{width}}; height: {{height}}; background-color: {{backgroundColor}}; color: {{color}}; padding: {{padding}}px; margin: {{margin}}px; text-align: {{textAlign}};">{{text}}</section>',
      schema: JSON.stringify({
        label: 'Seção (<section>)',
        defaults: { text: 'Conteúdo da seção', width: '100%', backgroundColor: '#f9fafb', color: '#111827', padding: 32, textAlign: 'left' },
        fields: [
          { key: 'text', label: 'Conteúdo', type: 'textarea' },
          { key: 'width', label: 'Largura (width)', type: 'text' },
          { key: 'height', label: 'Altura (height)', type: 'text' },
          { key: 'color', label: 'Cor do texto', type: 'color' },
          { key: 'backgroundColor', label: 'Cor de fundo', type: 'color' },
          {
            key: 'textAlign', label: 'Alinhamento', type: 'select',
            options: [
              { value: 'left', label: 'Esquerda' },
              { value: 'center', label: 'Centro' },
              { value: 'right', label: 'Direita' },
            ],
          },
          spacing('padding', 'Espaçamento interno'),
          spacing('margin', 'Margem'),
        ],
      }),
    },
  ];

  await knex('components')
    .insert(components)
    .onConflict('name')
    .merge(['description', 'template', 'schema']);
};
