/**
 * Pictures the visitor picks from their own device. They live in this
 * browser's IndexedDB and are never uploaded anywhere.
 */
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_BYTES = 40 * 1024 * 1024;
const urls = new Map<string, string>();

function database(): Promise<IDBDatabase> {
  return new Promise((done, fail) => {
    const req = indexedDB.open('nexus-own-art', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('art');
    req.onsuccess = () => done(req.result);
    req.onerror = () => fail(req.error);
  });
}

async function write(action: (store: IDBObjectStore) => void): Promise<void> {
  const db = await database();
  await new Promise<void>((done, fail) => {
    const tx = db.transaction('art', 'readwrite');
    action(tx.objectStore('art'));
    tx.oncomplete = () => done();
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
  db.close();
}

function remember(key: string, blob: Blob | null): void {
  const old = urls.get(key);
  if (old) URL.revokeObjectURL(old);
  if (blob) urls.set(key, URL.createObjectURL(blob));
  else urls.delete(key);
}

export const ownArt = (key: string): string | undefined => urls.get(key);

export async function loadOwnArt(): Promise<void> {
  try {
    const db = await database();
    await new Promise<void>((done, fail) => {
      const req = db.transaction('art').objectStore('art').openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) { done(); return; }
        if (cursor.value instanceof Blob) remember(String(cursor.key), cursor.value);
        cursor.continue();
      };
      req.onerror = () => fail(req.error);
    });
    db.close();
  } catch {
    // Storage may be blocked in private mode; the built-in art is used instead.
  }
}

/** Rejects when the file is not a readable picture or storage is full. */
export async function saveOwnArt(key: string, file: File): Promise<void> {
  if (!TYPES.includes(file.type) || file.size > MAX_BYTES) throw new Error('Unsupported picture');
  (await createImageBitmap(file)).close();
  await write((store) => store.put(file, key));
  remember(key, file);
}

export async function removeOwnArt(key: string): Promise<void> {
  await write((store) => store.delete(key));
  remember(key, null);
}
