import { api } from './client';
import type { Vendor, VendorCreateInput, VendorListItem } from '../lib/types';

/** Fetches a filtered list of vendors. */
export async function getVendors(params: {
  category?: string;
  search?: string;
  rating?: number;
} = {}): Promise<VendorListItem[]> {
  const { data } = await api.get<{ items: VendorListItem[] }>('/vendors', { params });
  return data.items ?? [];
}

/** Fetches a single vendor's full details by ID. */
export async function getVendor(id: number): Promise<Vendor> {
  const { data } = await api.get<Vendor>(`/vendors/${id}`);
  return data;
}

/** Creates a new vendor. */
export async function createVendor(payload: VendorCreateInput): Promise<Vendor> {
  const { data } = await api.post<Vendor>('/vendors', payload);
  return data;
}

/** Updates an existing vendor. */
export async function updateVendor(id: number, payload: Partial<VendorCreateInput>): Promise<Vendor> {
  const { data } = await api.patch<Vendor>(`/vendors/${id}`, payload);
  return data;
}

/** Deletes a vendor by ID. */
export async function deleteVendor(id: number): Promise<void> {
  await api.delete(`/vendors/${id}`);
}
