export interface Page {
  id: number;
  url: string;
  title: string;
  custom_css?: string | null;
  custom_js?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PageComponentNode {
  id: number;
  page_id: number;
  parent_id: number | null;
  component_id: number;
  component: string; // nome do tipo: 'text', 'container', ...
  template?: string | null;
  order_index: number;
  config: Record<string, unknown>;
}

export interface PageWithComponents extends Page {
  components: PageComponentNode[];
}

export interface ComponentType {
  id: number;
  name: string;
  description: string | null;
  template?: string | null;
  schema?: {
    label?: string;
    fields?: {
      key: string;
      label: string;
      type: 'text' | 'textarea' | 'number' | 'color' | 'select';
      options?: { value: string; label: string }[];
      min?: number;
      max?: number;
      step?: number;
      hint?: string;
    }[];
    defaults?: Record<string, unknown>;
  } | null;
}

export interface ExportedFile {
  path: string;
  content: string;
}
