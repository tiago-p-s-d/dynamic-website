export interface Page {
  id: number;
  url: string;
  title: string;
  created_at?: string;
  updated_at?: string;
}

export interface PageComponentNode {
  id: number;
  page_id: number;
  parent_id: number | null;
  component_id: number;
  component: string; // nome do tipo: 'text', 'container', ...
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
}

export interface ExportedFile {
  path: string;
  content: string;
}
