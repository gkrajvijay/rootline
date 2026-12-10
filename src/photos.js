export function clearPhotos() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase('rootline-photos');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Photo storage is in use.'));
  });
}
