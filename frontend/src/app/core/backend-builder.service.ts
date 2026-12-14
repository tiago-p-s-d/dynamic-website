import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './api.config';

export type DynamicColumnType = 'string' | 'text' | 'integer' | 'decimal' | 'boolean' | 'datetime' | 'password';

export interface DynamicTableColumn {
  name: string;
  type: string;
  nullable: boolean;
  key: string | null;
}

export interface DynamicTable {
  name: string;
  physicalName: string;
  columns: DynamicTableColumn[];
}

export interface CreateColumnInput {
  name: string;
  type: DynamicColumnType;
  nullable: boolean;
  unique: boolean;
}

@Injectable({ providedIn: 'root' })
export class BackendBuilderService {
  private http = inject(HttpClient);

  listTables() {
    return this.http.get<DynamicTable[]>(`${API_URL}/backend/tables`);
  }

  createTable(name: string, columns: CreateColumnInput[]) {
    return this.http.post<DynamicTable>(`${API_URL}/backend/tables`, { name, columns });
  }

  dropTable(table: string) {
    return this.http.delete<void>(`${API_URL}/backend/tables/${table}`);
  }

  listRows(table: string) {
    return this.http.get<Record<string, unknown>[]>(`${API_URL}/runtime/${table}`);
  }

  insertRow(table: string, row: Record<string, unknown>) {
    return this.http.post<Record<string, unknown>>(`${API_URL}/runtime/${table}`, row);
  }

  deleteRow(table: string, id: number) {
    return this.http.delete<void>(`${API_URL}/runtime/${table}/${id}`);
  }

  testLogin(table: string, body: { identifierField: string; identifier: string; passwordField: string; password: string }) {
    return this.http.post<{ ok: boolean; user: Record<string, unknown> }>(`${API_URL}/runtime/${table}/login`, body);
  }
}
