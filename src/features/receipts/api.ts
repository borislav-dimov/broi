import { FunctionsFetchError } from '@supabase/supabase-js';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useAuth } from '@/features/auth/AuthProvider';
import { approxLocation } from '@/features/permissions/PermissionPrimer';
import { supabase } from '@/lib/supabase';
import type { CategoryItem, OffersResult, ReceiptDetail, ReceiptItem, ReceiptRow, RecurringItem } from '@/types/db';

const columns = 'id, purchased_at, currency, total_minor, status, merchant:merchants(name)';
const itemColumns = 'id, name_original, name_normalized, quantity, unit_price_minor, total_price_minor, category:categories(name)';

/** Local calendar month, `ago` months before the current one. */
function monthRange(ago = 0) {
  const now = new Date();
  return { start: new Date(now.getFullYear(), now.getMonth() - ago, 1).toISOString(), end: new Date(now.getFullYear(), now.getMonth() - ago + 1, 1).toISOString() };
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
        .select(`${columns}, created_at, scan_started_at, subtotal_minor, tax_minor, discount_minor, items:receipt_items(${itemColumns})`)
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

// A scan finishes well within this; older pending receipts were interrupted (app closed, crash, lost connection).
const SCAN_TIMEOUT = 3 * 60_000;
export const isScanning = (r: { status: string; created_at: string; scan_started_at?: string | null }) =>
  r.status === 'pending' && Date.now() - Date.parse(r.scan_started_at ?? r.created_at) < SCAN_TIMEOUT;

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

/** Processed receipt totals with purchase dates in [start, end) (original currency, converted by the caller). */
export function useReceiptTotals(start: Date, end: Date) {
  const { session } = useAuth();
  const from = start.toISOString();
  const to = end.toISOString();
  return useQuery({
    queryKey: ['receipts', session?.user.id, 'totals', from, to],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('receipts')
        .select('total_minor, currency, purchased_at')
        .gte('purchased_at', from)
        .lt('purchased_at', to)
        .eq('status', 'processed');
      if (error) throw error;
      return data as { total_minor: number; currency: string; purchased_at: string }[];
    },
  });
}

/** Item totals per category for one month, `ago` months back (original receipt currency, converted by the caller). */
export function useMonthCategoryTotals(ago = 0) {
  const { session } = useAuth();
  const { start, end } = monthRange(ago);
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

/**
 * Runs the scanner. The server marks the receipt failed itself when reading fails. Here it is marked failed only
 * when the server never handled it (function missing or crashed); after a lost connection the server may still
 * finish, so the receipt stays pending and the screen offers "Read again" once it is stale.
 */
async function scan(receiptId: string) {
  const res = await supabase.functions.invoke('scan-receipt', { body: { receipt_id: receiptId, tz_offset_minutes: new Date().getTimezoneOffset() } });
  if (res.error) {
    const status = (res.error as { context?: Response }).context?.status;
    if (__DEV__) console.warn('scan-receipt failed:', (await functionErrorCode(res.error)) ?? res.error.message);
    if (!(res.error instanceof FunctionsFetchError) && status !== 409)
      await supabase.from('receipts').update({ status: 'failed' }).eq('id', receiptId).eq('status', 'pending');
  }
  return res;
}

/**
 * Uploads the photo privately and has the server read it. Idempotent for one `id`: retrying after a dropped
 * connection reuses the same receipt, file path and file row, so nothing is saved twice.
 */
export function useScanReceipt() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async ({ id, uri, currency }: { id: string; uri: string; currency: string }) => {
      const userId = session!.user.id;
      // Plain JPEG, no larger than needed to read small print: smaller uploads and fewer image tokens for the model.
      const ref = await ImageManipulator.manipulate(uri, { maxWidth: 1280, maxHeight: 2560 }).renderAsync();
      const jpeg = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.75 });
      const mime = 'image/jpeg';
      const path = `${userId}/${id}/receipt.jpg`;
      // RN fetch() can't reliably read local files (it returned a "File not found" body), so read via expo-file-system.
      const bytes = await new File(jpeg.uri).arrayBuffer();
      const head = new Uint8Array(bytes, 0, Math.min(3, bytes.byteLength));
      if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) throw new Error('Photo could not be read');

      // Photo first: if the connection drops here, nothing shows up in the app yet.
      const { error: upErr } = await supabase.storage.from('receipts').upload(path, bytes, { contentType: mime, upsert: true });
      if (upErr) throw upErr;
      const { error: rErr } = await supabase
        .from('receipts')
        .upsert({ id, purchased_at: new Date().toISOString(), currency, total_minor: 0, status: 'pending' }, { onConflict: 'id', ignoreDuplicates: true });
      if (rErr) throw rErr;
      const { error: fErr } = await supabase
        .from('receipt_files')
        .upsert({ receipt_id: id, storage_path: path, mime_type: mime, size_bytes: bytes.byteLength }, { onConflict: 'storage_path', ignoreDuplicates: true });
      if (fErr) throw fErr;
      // Don't wait for the read: the receipt screen opens now and shows "Reading…" until it's done.
      void scan(id).finally(() => qc.invalidateQueries({ queryKey: ['receipts'] }));
      return id;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['receipts'] }),
  });
}

export function useRescan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error: pErr } = await supabase.from('receipts').update({ status: 'pending' }).eq('id', id);
      if (pErr) throw pErr;
      const { error } = await scan(id);
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['receipts'] }),
  });
}

/**
 * Fixes or removes one misread line. When the receipt total was the sum of its items,
 * the total follows the correction; a total the user set separately is left alone.
 */
export function useEditItem(receipt: ReceiptDetail) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ item, patch }: { item: ReceiptItem; patch: Pick<ReceiptItem, 'name_original' | 'quantity' | 'total_price_minor'> | null }) => {
      const { error } = patch
        ? await supabase
            .from('receipt_items')
            .update({ ...patch, unit_price_minor: Math.round(patch.total_price_minor / patch.quantity) })
            .eq('id', item.id)
        : await supabase.from('receipt_items').delete().eq('id', item.id);
      if (error) throw error;
      const sum = receipt.items.reduce((s, i) => s + i.total_price_minor, 0);
      if (receipt.total_minor === sum) {
        const next = sum - item.total_price_minor + (patch?.total_price_minor ?? 0);
        const { error: tErr } = await supabase.from('receipts').update({ total_minor: next }).eq('id', receipt.id);
        if (tErr) throw tErr;
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['receipts'] }),
  });
}

export function useEditTotal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, total }: { id: string; total: number }) => {
      const { error } = await supabase.from('receipts').update({ total_minor: total }).eq('id', id);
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
