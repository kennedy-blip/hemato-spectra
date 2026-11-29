const DB_NAME = 'hemato_spectra_vault_v1';
const DB_VERSION = 1;

export const STORES = {
  HEMOGLOBIN_CBC: 'hemoglobin_cbc_scans',
  IRON_HEPCIDIN: 'iron_hepcidin_plans',
  VENOUS_DVT: 'venous_dvt_assessments',
  COAGULATION_PK: 'coagulation_pk_logs',
  SYNC_OUTBOX: 'sync_outbox_queue'
};

function openVault() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      Object.values(STORES).forEach((storeName) => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveHematoRecord(storeName, payload) {
  try {
    const db = await openVault();
    const record = {
      ...payload,
      timestamp: new Date().toISOString()
    };
    await new Promise((resolve, reject) => {
      const tx = db.transaction([storeName, STORES.SYNC_OUTBOX], 'readwrite');
      tx.objectStore(storeName).add(record);
      tx.objectStore(STORES.SYNC_OUTBOX).add({
        store: storeName,
        payload: record,
        status: navigator.onLine ? 'SYNCED' : 'PENDING_SYNC',
        createdAt: record.timestamp
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    return { ok: true, record };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function listHematoRecords(storeName) {
  try {
    const db = await openVault();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getVaultStats() {
  const counts = {};
  for (const [key, store] of Object.entries(STORES)) {
    const items = await listHematoRecords(store);
    counts[key] = items.length;
  }
  return counts;
}

export async function replayPendingSync() {
  const outbox = await listHematoRecords(STORES.SYNC_OUTBOX);
  const pending = outbox.filter((item) => item.status === 'PENDING_SYNC');
  if (pending.length === 0) return { replayed: 0 };
  try {
    const db = await openVault();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SYNC_OUTBOX, 'readwrite');
      const store = tx.objectStore(STORES.SYNC_OUTBOX);
      pending.forEach((item) => {
        store.put({ ...item, status: 'SYNCED', syncedAt: new Date().toISOString() });
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    return { replayed: pending.length };
  } catch {
    return { replayed: 0 };
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    replayPendingSync();
  });
}
