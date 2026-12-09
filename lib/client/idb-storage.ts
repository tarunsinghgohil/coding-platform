'use client';

import type { StateStorage } from 'zustand/middleware';

/**
 * Minimal IndexedDB key-value storage for zustand `persist`. Practice data (problem
 * sets, code, progress) can exceed localStorage quotas, so it lives in IndexedDB.
 * Provider API keys are never written here.
 */
const DB_NAME = 'codeforge';
const STORE = 'kv';

let dbPromise: Promise<IDBDatabase> | undefined;

function db(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB unavailable'));
  });
  return dbPromise;
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await db();
  return new Promise<T>((resolve, reject) => {
    const request = run(database.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

const memoryFallback = new Map<string, string>();
const hasIdb = () => typeof indexedDB !== 'undefined';

export const idbStorage: StateStorage = {
  async getItem(name) {
    if (!hasIdb()) return memoryFallback.get(name) ?? null;
    try {
      return ((await tx('readonly', (s) => s.get(name))) as string | undefined) ?? null;
    } catch {
      return memoryFallback.get(name) ?? null;
    }
  },
  async setItem(name, value) {
    memoryFallback.set(name, value);
    if (!hasIdb()) return;
    try {
      await tx('readwrite', (s) => s.put(value, name));
    } catch {
      // Private mode or quota: keep the in-memory copy for this session.
    }
  },
  async removeItem(name) {
    memoryFallback.delete(name);
    if (!hasIdb()) return;
    try {
      await tx('readwrite', (s) => s.delete(name));
    } catch {
      // ignore
    }
  },
};
