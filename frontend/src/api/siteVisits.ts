import { api } from './client';
import type { SiteVisit, SiteVisitInput, SiteVisitPhoto, SiteVisitStatus } from '../lib/types';

export async function getSiteVisits(params: { project_id?: number; status?: SiteVisitStatus } = {}): Promise<SiteVisit[]> {
  const { data } = await api.get<SiteVisit[]>('/site-visits', { params });
  return data;
}

export async function getSiteVisit(id: number): Promise<SiteVisit> {
  const { data } = await api.get<SiteVisit>(`/site-visits/${id}`);
  return data;
}

export async function createSiteVisit(payload: SiteVisitInput): Promise<SiteVisit> {
  const { data } = await api.post<SiteVisit>('/site-visits', payload);
  return data;
}

export async function updateSiteVisit(id: number, payload: Partial<SiteVisitInput>): Promise<SiteVisit> {
  const { data } = await api.patch<SiteVisit>(`/site-visits/${id}`, payload);
  return data;
}

export async function deleteSiteVisit(id: number): Promise<void> {
  await api.delete(`/site-visits/${id}`);
}

export async function uploadSiteVisitPhoto(
  id: number,
  file: File,
  caption?: string,
): Promise<SiteVisitPhoto> {
  const form = new FormData();
  form.append('file', file);
  if (caption) form.append('caption', caption);
  const { data } = await api.post<SiteVisitPhoto>(`/site-visits/${id}/photos`, form);
  return data;
}

export async function getSiteVisitPhoto(visitId: number, photoId: number): Promise<Blob> {
  const { data } = await api.get<Blob>(`/site-visits/${visitId}/photos/${photoId}`, {
    responseType: 'blob',
  });
  return data;
}

export async function deleteSiteVisitPhoto(visitId: number, photoId: number): Promise<void> {
  await api.delete(`/site-visits/${visitId}/photos/${photoId}`);
}

export function siteVisitReportUrl(id: number): string {
  const base = api.defaults.baseURL || '/api/v1';
  return `${base}/site-visits/${id}/report`;
}
