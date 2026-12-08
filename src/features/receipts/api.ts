import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import { useAuth } from '@/features/auth/AuthProvider';
import { approxLocation } from '@/features/permissions/PermissionPrimer';
import { supabase } from '@/lib/supabase';
import type { CategoryItem, OffersResult, ReceiptDetail, ReceiptRow, RecurringItem } from '@/types/db';

const columns = 'id, purchased_at, currency, total_minor, status, merchant:merchants(name)';
const itemColumns = 'id, name_original, name_normalized, quantity, unit_price_minor, total_price_minor, category:categories(name)';

function monthRange() {
  const now = new Date();
  return { start: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(), end: new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString() };
}

export function useReceipts(limit?: number) {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['receipts', session?.user.id, limit ?? 'all'],
    enabled: !!session,
    queryFn: async () => {
      // shortcut: unpaginated list capped at 500, add cursor pagination when users have more.
      const { data, error } = await supabase
        .from('receipts')
        .select(columns)
        .order('purchased_at', { ascending: false })
        .limit(limit ?? 500);
      if (error) throw error;
      return data as unknown as ReceiptRow[];
    },
  });
}

export function useMonthReceiptTotals() {
  const { session } = useAuth();
  const { start, end } = monthRange();
  return useQuery({
    queryKey: ['receipts', session?.user.id, 'month', start],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('receipts')
        .select('total_minor, currency')
        .gte('purchased_at', start)
        .lt('purchased_at', end)
        .eq('status', 'processed');
      if (error) throw error;
      return data as { total_minor: number; currency: string }[];
    },
  });
}

export function useReceipt(id: string) {
  return useQuery({
    queryKey: ['receipts', 'detail', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('receipts')
        .select(`${columns}, created_at, subtotal_minor, tax_minor, discount_minor, items:receipt_items(${itemColumns})`)
        .eq('id', id)
        .order('created_at', { referencedTable: 'receipt_items' })
        .maybeSingle();
      if (error) throw error;
      return data as unknown as ReceiptDetail | null;
    },
    // Keep polling while the scanner is still working on it.
    refetchInterval: (q) => (q.state.data && isScanning(q.state.data) ? 3000 : false),
  });
}

// A scan finishes well within this; older pending receipts were interrupted (app closed, crash).
const SCAN_TIMEOUT = 3 * 60_000;
export const isScanning = (r: { status: string; created_at: string }) => r.status === 'pending' && Date.now() - Date.parse(r.created_at) < SCAN_TIMEOUT;

/** Category keys the user has items in. */
export function useCategories() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['receipts', session?.user.id, 'categories'],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase.from('categories').select('name').order('name');
      if (error) throw error;
      return data.map((c) => c.name as string);
    },
  });
}

export function useCategoryItems(category: string | null) {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['receipts', session?.user.id, 'items', category],
    enabled: !!session && !!category,
    queryFn: async () => {
      // shortcut: newest 500 items only, paginate when categories grow beyond that.
      const { data, error } = await supabase
        .from('receipt_items')
        .select(`${itemColumns.replace('category:categories(name)', 'category:categories!inner(name)')}, receipt:receipts!inner(id, purchased_at, currency, merchant:merchants(name))`)
        .eq('category.name', category!)
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data as unknown as CategoryItem[];
    },
  });
}

/** This month's item totals per category (original receipt currency, converted by the caller). */
export function useMonthCategoryTotals() {
  const { session } = useAuth();
  const { start, end } = monthRange();
  return useQuery({
    queryKey: ['receipts', session?.user.id, 'month-categories', start],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('receipt_items')
        .select('total_price_minor, category:categories(name), receipt:receipts!inner(currency)')
        .gte('receipt.purchased_at', start)
        .lt('receipt.purchased_at', end)
        .eq('receipt.status', 'processed');
      if (error) throw error;
      return data as unknown as { total_price_minor: number; category: { name: string } | null; receipt: { currency: string } }[];
    },
  });
}

export function useRecurringItems() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['receipts', session?.user.id, 'recurring'],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase.from('recurring_items').select('item_key, purchases, last_unit_price_minor, currency, last_bought_at').order('purchases', { ascending: false }).limit(5);
      if (error) throw error;
      return data as RecurringItem[];
    },
  });
}

/** Cheaper nearby offers; the server caches each search for a week. */
export function useOffers(itemKey: string) {
  return useQuery({
    queryKey: ['offers', itemKey],
    staleTime: 6 * 3_600_000,
    retry: false,
    queryFn: async () => {
      const loc = await approxLocation().catch(() => null);
      const { data, error } = await supabase.functions.invoke('find-offers', { body: { item_key: itemKey, ...(loc && { lat: loc.lat, lng: loc.lng }) } });
      if (error) throw error;
      return data as OffersResult;
    },
  });
}

/** Function error code from a failed invoke (e.g. "not_receipt"), if the server sent one. */
export async function functionErrorCode(e: unknown): Promise<string | undefined> {
  const res = (e as { context?: Response }).context;
  if (!res || typeof res.json !== 'function') return undefined;
  return ((await res.json().catch(() => null)) as { error?: string } | null)?.error;
}

/** Runs the scanner. If the call fails (function missing, offline, crash) the receipt is marked failed so it never hangs on "pending". */
async function scan(receiptId: string) {
  const res = await supabase.functions.invoke('scan-receipt', { body: { receipt_id: receiptId, tz_offset_minutes: new Date().getTimezoneOffset() } });
  if (res.error) {
    if (__DEV__) console.warn('scan-receipt failed:', (await functionErrorCode(res.error)) ?? res.error.message);
    await supabase.from('receipts').update({ status: 'failed' }).eq('id', receiptId).eq('status', 'pending');
  }
  return res;
}

/** Creates a pending receipt, uploads the photo privately, then has the server read it. Resolves to the receipt id. */
export function useScanReceipt() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async ({ asset, currency }: { asset: ImagePickerAsset; currency: string }) => {
      const userId = session!.user.id;
      const id = Crypto.randomUUID();
      // Always upload a plain JPEG of readable size: camera files can be HEIC or very large, which Gemini rejects.
      const ref = await ImageManipulator.manipulate(asset.uri, { maxWidth: 1600, maxHeight: 3200 }).renderAsync();
      const jpeg = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
      const mime = 'image/jpeg';
      const path = `${userId}/${id}/${Crypto.randomUUID()}.jpg`;
      // RN fetch() can't reliably read local files (it returned a "File not found" body), so read via expo-file-system.
      const bytes = await new File(jpeg.uri).arrayBuffer();
      const head = new Uint8Array(bytes, 0, Math.min(3, bytes.byteLength));
      if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) throw new Error('Photo could not be read');

      const { error: rErr } = await supabase.from('receipts').insert({ id, purchased_at: new Date().toISOString(), currency, total_minor: 0, status: 'pending' });
      if (rErr) throw rErr;
      const { error: upErr } = await supabase.storage.from('receipts').upload(path, bytes, { contentType: mime });
      if (upErr) throw upErr;
      const { error: fErr } = await supabase.from('receipt_files').insert({ receipt_id: id, storage_path: path, mime_type: mime, size_bytes: bytes.byteLength });
      if (fErr) throw fErr;
      qc.invalidateQueries({ queryKey: ['receipts'] });
      // The receipt screen shows the outcome (processed / failed), so a scan error is not thrown here.
      await scan(id);
      return id;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['receipts'] }),
  });
}

export function useRescan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('receipts').update({ status: 'pending' }).eq('id', id);
      const { error } = await scan(id);
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['receipts'] }),
  });
}

export function useDeleteReceipt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data: files, error } = await supabase.from('receipt_files').select('storage_path').eq('receipt_id', id);
      if (error) throw error;
      if (files.length) {
        const { error: rmErr } = await supabase.storage.from('receipts').remove(files.map((f) => f.storage_path));
        if (rmErr) throw rmErr;
      }
      // Cascades to items and file rows.
      const { error: delErr } = await supabase.from('receipts').delete().eq('id', id);
      if (delErr) throw delErr;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['receipts'] }),
  });
}
