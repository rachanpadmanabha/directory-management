const KEY = 'file-directory';

const isTree = (files) =>
    Array.isArray(files) &&
    new Set(files.map((file) => file?.name)).size === files.length &&
    files.every(
        (file) => typeof file?.name === 'string' && file.name !== '' && !file.name.includes('/') && isTree(file.files),
    );

/** Reads the saved tree, or returns `fallback` if there is none or it can't be used. */
export const loadFiles = (fallback, storage = globalThis.localStorage) => {
    try {
        const files = JSON.parse(storage.getItem(KEY));
        return isTree(files) ? files : fallback;
    } catch {
        return fallback;
    }
};

/** Storage can be full or blocked. The app then works as before, until a reload. */
export const saveFiles = (files, storage = globalThis.localStorage) => {
    try {
        storage.setItem(KEY, JSON.stringify(files));
        return true;
    } catch {
        return false;
    }
};
