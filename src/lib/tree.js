// Pure helpers for the directory tree. A path is a string of names joined by
// "/", with "" for the top level. Names are unique within a directory
// (see validateName), so a path identifies exactly one entry.

export const ROOT = '';

export const isDirectory = (node) => node.type !== 'file';

export const joinPath = (parent, name) => (parent === ROOT ? name : `${parent}/${name}`);

export const parentPath = (path) => path.slice(0, Math.max(0, path.lastIndexOf('/')));

export const isWithin = (path, ancestor) =>
    ancestor === ROOT || path === ancestor || path.startsWith(`${ancestor}/`);

/** "a/b/c" -> ["a", "a/b", "a/b/c"] */
export const pathTrail = (path) =>
    path === ROOT ? [] : path.split('/').map((_, i, names) => names.slice(0, i + 1).join('/'));

export const baseName = (path) => path.slice(path.lastIndexOf('/') + 1);

export const findNode = (files, path) =>
    pathTrail(path).reduce(
        (node, step) => node?.files.find((file) => file.name === baseName(step)),
        { files },
    );

/** Copies only the branch leading to `path`, so untouched siblings keep their identity. */
export const updateNode = (files, path, updateFn) => {
    const [name, ...rest] = path.split('/');
    return files.map((file) => {
        if (file.name !== name) return file;
        if (rest.length === 0) return updateFn(file);
        return { ...file, files: updateNode(file.files, rest.join('/'), updateFn) };
    });
};

export const insertNode = (files, parent, node) =>
    parent === ROOT
        ? [...files, node]
        : updateNode(files, parent, (dir) => ({ ...dir, files: [...dir.files, node] }));

export const removeNode = (files, path) => {
    const without = (list) => list.filter((file) => file.name !== baseName(path));
    const parent = parentPath(path);
    return parent === ROOT
        ? without(files)
        : updateNode(files, parent, (dir) => ({ ...dir, files: without(dir.files) }));
};

/** Opens `path` and every directory above it. */
export const openTo = (files, path) =>
    pathTrail(path).reduce(
        (result, step) => updateNode(result, step, (file) => ({ ...file, isOpen: true })),
        files,
    );

/** Where `path` ends up after `from`, which it is or is inside, becomes `to`. */
export const rebase = (path, from, to) => (isWithin(path, from) ? to + path.slice(from.length) : path);

export const setAllOpen = (files, isOpen) =>
    files.map((file) =>
        isDirectory(file) ? { ...file, isOpen, files: setAllOpen(file.files, isOpen) } : file,
    );

/** Every path on screen, top to bottom. */
export const visiblePaths = (files, parent = ROOT) =>
    files.flatMap((file) => {
        const path = joinPath(parent, file.name);
        return file.isOpen ? [path, ...visiblePaths(file.files, path)] : [path];
    });

const allPaths = (files, parent = ROOT) =>
    files.flatMap((file) => {
        const path = joinPath(parent, file.name);
        return [path, ...allPaths(file.files, path)];
    });

/** Paths whose name contains `query`, open or not. A query with a "/" is matched against the path. */
export const findMatches = (files, query) => {
    const wanted = query.trim().toLowerCase();
    if (wanted === '') return [];
    const text = wanted.includes('/') ? (path) => path : baseName;
    return allPaths(files).filter((path) => text(path).toLowerCase().includes(wanted));
};

/** Whether two trees hold the same entries, whatever is open. */
export const sameEntries = (a, b) =>
    a.length === b.length &&
    a.every(
        (file, i) =>
            file.name === b[i].name &&
            isDirectory(file) === isDirectory(b[i]) &&
            sameEntries(file.files, b[i].files),
    );

export const summarize = (files) =>
    files.reduce(
        (total, file) => {
            if (!isDirectory(file)) return { ...total, files: total.files + 1 };
            const inner = summarize(file.files);
            return {
                directories: total.directories + inner.directories + 1,
                files: total.files + inner.files,
                open: total.open + inner.open + (file.isOpen ? 1 : 0),
            };
        },
        { directories: 0, files: 0, open: 0 },
    );

/** "App.test.js" -> ["App.test", ".js"]; ".gitignore" -> [".gitignore", ""] */
export const splitExtension = (name) => {
    const dot = name.lastIndexOf('.');
    return dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
};

/** Returns what is wrong with a name, or null when it can be used. */
export const validateName = (rawName, siblings) => {
    const name = rawName.trim();
    if (name === '') return 'Enter a name.';
    if (name.includes('/')) return 'Use a name without “/”.';
    if (name === '.' || name === '..') return `“${name}” is reserved. Use another name.`;
    if (siblings.some((file) => file.name === name)) {
        return `“${name}” already exists here. Use another name.`;
    }
    return null;
};
