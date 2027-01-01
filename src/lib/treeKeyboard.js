import { ROOT, baseName, findNode, isDirectory, joinPath, parentPath, visiblePaths } from './tree.js';

/**
 * Maps a key pressed on a tree item to a reducer action, following the WAI-ARIA
 * tree view pattern. Returns null for keys the tree doesn't handle, so the
 * browser keeps them.
 */
export const keyToAction = (key, files, path) => {
    const node = findNode(files, path);
    const paths = visiblePaths(files);
    const index = paths.indexOf(path);
    const select = (target) => ({ type: 'select', path: target ?? path });

    switch (key) {
        case 'ArrowDown':
            return select(paths[index + 1]);
        case 'ArrowUp':
            return select(paths[index - 1]);
        case 'Home':
            return select(paths[0]);
        case 'End':
            return select(paths.at(-1));
        case 'ArrowRight':
            if (!isDirectory(node)) return select(path);
            if (!node.isOpen) return { type: 'open', path };
            return select(node.files[0] && joinPath(path, node.files[0].name));
        case 'ArrowLeft':
            if (node.isOpen) return { type: 'close', path };
            return select(parentPath(path) === ROOT ? path : parentPath(path));
        case 'Enter':
        case ' ':
            return { type: 'activate', path };
        default:
            return null;
    }
};

/**
 * The next visible entry whose name starts with `query`, wrapping around.
 * One letter moves on from the current entry; more letters refine the match.
 */
export const matchTyped = (query, files, path) => {
    const paths = visiblePaths(files);
    const start = paths.indexOf(path) + (query.length === 1 ? 1 : 0);
    return [...paths.slice(start), ...paths.slice(0, start)].find((candidate) =>
        baseName(candidate).toLowerCase().startsWith(query.toLowerCase()),
    );
};
