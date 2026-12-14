import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './api.config';
import { ComponentType, ExportedFile, Page, PageComponentNode, PageWithComponents } from './models';

@Injectable({ providedIn: 'root' })
export class PageService {
  private http = inject(HttpClient);

  getPageByUrl(url: string) {
    return this.http.get<PageWithComponents>(`${API_URL}/pages`, { params: { url } });
  }

  getPage(id: number) {
    return this.http.get<PageWithComponents>(`${API_URL}/pages/${id}`);
  }

  listPages() {
    return this.http.get<Page[]>(`${API_URL}/pages`);
  }

  createPage(page: Pick<Page, 'url' | 'title'>) {
    return this.http.post<Page>(`${API_URL}/pages`, page);
  }

  updatePage(id: number, page: Partial<Pick<Page, 'url' | 'title' | 'custom_css' | 'custom_js'>>) {
    return this.http.put<Page>(`${API_URL}/pages/${id}`, page);
  }

  deletePage(id: number) {
    return this.http.delete<void>(`${API_URL}/pages/${id}`);
  }

  exportPage(id: number) {
    return this.http.get<{ files: ExportedFile[] }>(`${API_URL}/pages/${id}/export`);
  }

  pageZipUrl(id: number) {
    return `${API_URL}/pages/${id}/export.zip`;
  }

  siteZipUrl() {
    return `${API_URL}/export/site.zip`;
  }

  listComponentTypes() {
    return this.http.get<ComponentType[]>(`${API_URL}/components`);
  }

  createComponentType(body: { name: string; description?: string | null; template: string; schema?: ComponentType['schema'] }) {
    return this.http.post<ComponentType>(`${API_URL}/components`, body);
  }

  updateComponentType(id: number, body: { description?: string | null; template?: string; schema?: ComponentType['schema'] }) {
    return this.http.put<ComponentType>(`${API_URL}/components/${id}`, body);
  }

  deleteComponentType(id: number) {
    return this.http.delete<void>(`${API_URL}/components/${id}`);
  }

  addComponent(body: { page_id: number; component: string; parent_id?: number | null; config?: object }) {
    return this.http.post<PageComponentNode>(`${API_URL}/page-components`, body);
  }

  updateComponent(id: number, body: Partial<Pick<PageComponentNode, 'config' | 'order_index' | 'parent_id'>>) {
    return this.http.put<PageComponentNode>(`${API_URL}/page-components/${id}`, body);
  }

  deleteComponent(id: number) {
    return this.http.delete<void>(`${API_URL}/page-components/${id}`);
  }
}
