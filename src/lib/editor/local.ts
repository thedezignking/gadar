import { ready } from "./model";
import type { SavedDraft } from "./model";
export const localChanged = "gadar-drafts-changed";
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("gadar-event-drafts", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("drafts", { keyPath: "data.id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(
        Error("Browser storage is unavailable. Allow site storage and retry."),
      );
  });
}
export async function localRead(id?: string): Promise<SavedDraft[]> {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction("drafts").objectStore("drafts");
      const read = id ? req.get(id) : req.getAll();
      read.onsuccess = () =>
        resolve(id ? (read.result ? [read.result] : []) : read.result);
      read.onerror = () => reject(Error("Couldn’t read browser drafts."));
    });
  } finally {
    db.close();
  }
}
export async function localSave(draft: SavedDraft) {
  const db = await open();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("drafts", "readwrite"),
        store = tx.objectStore("drafts"),
        read = store.get(draft.data.id);
      let conflict = false;
      read.onsuccess = () => {
        if (read.result && read.result.version !== draft.version) {
          conflict = true;
          tx.abort();
          return;
        }
        store.put({ ...read.result, ...draft, version: draft.version + 1 });
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          Error(
            "Couldn’t save to this browser. Check available storage and retry.",
          ),
        );
      tx.onabort = () =>
        reject(
          Error(
            conflict
              ? "This draft changed in another tab. Reload before editing."
              : "Browser save failed. Please retry.",
          ),
        );
    });
    window.dispatchEvent(new Event(localChanged));
    return draft.version + 1;
  } finally {
    db.close();
  }
}
export async function localDelete(id: string) {
  const db = await open();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("drafts", "readwrite");
      tx.objectStore("drafts").delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(Error("Couldn’t delete the local draft."));
    });
    window.dispatchEvent(new Event(localChanged));
  } finally {
    db.close();
  }
}

export async function localPublish(id: string, version: number, host: string) {
  const db = await open();
  try {
    return await new Promise<string>((resolve, reject) => {
      const tx = db.transaction("drafts", "readwrite"),
        store = tx.objectStore("drafts"),
        read = store.get(id);
      let error = "Couldn’t publish this preview.",
        slug = "";
      read.onsuccess = () => {
        const record = read.result as SavedDraft | undefined;
        if (!record || record.version !== version) {
          error = "This draft changed. Reload before publishing.";
          tx.abort();
          return;
        }
        const issues = ready(record.data, !!record.artwork);
        if (issues.length || record.data.tickets.some((t) => t.paid)) {
          error = "Complete the event and use free tickets before publishing.";
          tx.abort();
          return;
        }
        slug = "event-" + id;
        store.put({
          ...record,
          publication: {
            data: structuredClone(record.data),
            artwork: record.artwork,
            host,
            version,
            slug,
          },
        });
      };
      tx.oncomplete = () => {
        window.dispatchEvent(new Event(localChanged));
        resolve(slug);
      };
      tx.onabort = () => reject(Error(error));
      tx.onerror = () => reject(Error(error));
    });
  } finally {
    db.close();
  }
}
