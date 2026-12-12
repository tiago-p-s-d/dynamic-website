/** Describes the form fields used to edit a block's `config` in the admin panel. */
export type FieldType = 'text' | 'textarea' | 'number' | 'color' | 'select';

export interface FieldSchema {
  key: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}

export interface BlockSchema {
  label: string;
  fields: FieldSchema[];
  defaults: Record<string, unknown>;
}

const spacing = (key: string, label: string): FieldSchema => ({
  key, label, type: 'number', min: 0, step: 1, hint: 'em px',
});

/**
 * Block types with a visual editor. Types without an entry here
 * (e.g. container, button, image) fall back to the raw JSON editor.
 */
export const BLOCK_SCHEMAS: Record<string, BlockSchema> = {
  text: {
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
  },
};
