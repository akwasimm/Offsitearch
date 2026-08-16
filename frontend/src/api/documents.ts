import { api } from './client';
import type {
  DocumentDetail,
  DocumentFolder,
  DocumentItem,
  DocumentSearchPage,
  DocumentShareLink,
  FolderNode,
} from '../lib/types';

export async function getDocumentTree(projectId?: number): Promise<FolderNode[]> {
  const { data } = await api.get<FolderNode[]>('/documents/tree', {
    params: projectId ? { project_id: projectId } : {},
  });
  return data;
}

export async function createDocumentFolder(payload: {
  name: string;
  parent_id?: number | null;
  project_id?: number | null;
}): Promise<DocumentFolder> {
  const { data } = await api.post<DocumentFolder>('/documents/folders', payload);
  return data;
}

export async function getDocuments(params: {
  folder_id?: number;
  project_id?: number;
  q?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<DocumentSearchPage> {
  const { data } = await api.get<DocumentSearchPage>('/documents', { params });
  return data;
}

export async function getDocument(id: number): Promise<DocumentDetail> {
  const { data } = await api.get<DocumentDetail>(`/documents/${id}`);
  return data;
}

export async function uploadDocument(
  file: File,
  options: {
    folder_id?: number | null;
    project_id?: number | null;
    phase_id?: number | null;
    description?: string;
    tags?: string;
  } = {},
): Promise<DocumentItem> {
  const form = new FormData();
  form.append('file', file);
  if (options.folder_id) form.append('folder_id', String(options.folder_id));
  if (options.project_id) form.append('project_id', String(options.project_id));
  if (options.phase_id) form.append('phase_id', String(options.phase_id));
  if (options.description) form.append('description', options.description);
  if (options.tags) form.append('tags', options.tags);
  const { data } = await api.post<DocumentItem>('/documents', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function uploadDocumentVersion(
  id: number,
  file: File,
  notes?: string,
): Promise<DocumentDetail> {
  const form = new FormData();
  form.append('file', file);
  if (notes) form.append('notes', notes);
  const { data } = await api.post<DocumentDetail>(`/documents/${id}/versions`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function updateDocumentMetadata(
  id: number,
  payload: {
    name?: string;
    description?: string;
    tags?: string[];
    access_level?: string;
    shared_with_client?: boolean;
  },
): Promise<DocumentItem> {
  const { data } = await api.patch<DocumentItem>(`/documents/${id}`, payload);
  return data;
}

export async function deleteDocument(id: number): Promise<void> {
  await api.delete(`/documents/${id}`);
}

export async function shareDocument(id: number): Promise<DocumentShareLink> {
  const { data } = await api.post<DocumentShareLink>(`/documents/${id}/share`);
  return data;
}

export async function downloadDocument(id: number): Promise<void> {
  const response = await api.get(`/documents/${id}/download`, { responseType: 'blob' });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}
