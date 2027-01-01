import {
    ROOT,
    baseName,
    findMatches,
    findNode,
    insertNode,
    isDirectory,
    isWithin,
    joinPath,
    openTo,
    parentPath,
    pathTrail,
    rebase,
    removeNode,
    setAllOpen,
    updateNode,
    validateName,
} from './tree.js';

const MAX_UNDO = 50;

// current: path of the selected entry, ROOT when nothing is selected
// draft:   the name being typed, { mode, kind, at, name, error }, or null. `at` is
//          the directory to add to, or the entry being renamed
// find:    { query, matches, index, files, current }, or null. The last two are
//          what to go back to when the query is cleared
// cut:     path of the entry waiting to be pasted, or null
// added:   path of the entry to point out after the last action, or null
// notice:  what the last action did, { text, isShown, canUndo }, or null. One that
//          isn't shown is only announced, because the change is already in view
// past:    { files, current } before each change to the entries, oldest first
export const createState = (files) => ({
    files,
    current: ROOT,
    draft: null,
    find: null,
    cut: null,
    added: null,
    notice: null,
    past: [],
});

const setOpen = (files, path, isOpen) => updateNode(files, path, (file) => ({ ...file, isOpen }));

const quote = (path) => `“${baseName(path)}”`;
const place = (path) => (path === ROOT ? 'the top level' : quote(path));

// Moving on drops a draft nobody has typed in, but never one with a name in it.
const keepTyped = (draft) => (draft?.mode === 'add' && draft.name.trim() ? draft : null);

const open = (state, path) => ({
    ...state,
    files: setOpen(state.files, path, true),
    current: path,
    draft: keepTyped(state.draft),
    added: null,
});

const close = (state, path) => ({
    ...state,
    files: setOpen(state.files, path, false),
    current: path,
    // A draft inside a closed directory would be invisible.
    draft: state.draft && isWithin(state.draft.at, path) ? null : keepTyped(state.draft),
    added: null,
});

/** A change to the entries themselves, which can be undone. */
const change = (state, changes, notice) => ({
    ...state,
    draft: null,
    cut: null,
    added: null,
    ...changes,
    notice: { isShown: false, canUndo: false, ...notice },
    past: [...state.past, { files: state.files, current: state.current }].slice(-MAX_UNDO),
});

const refuse = (state, text) => ({
    ...state,
    cut: null,
    notice: { text, isShown: true, canUndo: false },
});

const add = (state) => {
    const { at: parent, kind } = state.draft;
    const name = state.draft.name.trim();
    const path = joinPath(parent, name);
    return change(
        state,
        {
            files: insertNode(state.files, parent, { name, type: kind, isOpen: false, files: [] }),
            current: path,
            added: path,
        },
        { text: `Added ${quote(path)} to ${place(parent)}` },
    );
};

const rename = (state) => {
    const { at: path } = state.draft;
    const name = state.draft.name.trim();
    if (name === baseName(path)) return { ...state, draft: null };
    const renamed = joinPath(parentPath(path), name);
    return change(
        state,
        {
            files: updateNode(state.files, path, (file) => ({ ...file, name })),
            current: rebase(state.current, path, renamed),
        },
        { text: `Renamed ${quote(path)} to ${quote(renamed)}` },
    );
};

const remove = (state, path) => {
    const parent = parentPath(path);
    const siblings = parent === ROOT ? state.files : findNode(state.files, parent).files;
    const index = siblings.findIndex((file) => file.name === baseName(path));
    const next = siblings[index + 1] ?? siblings[index - 1];
    return change(
        state,
        {
            files: removeNode(state.files, path),
            current: isWithin(state.current, path)
                ? next
                    ? joinPath(parent, next.name)
                    : parent
                : state.current,
        },
        { text: `Deleted ${quote(path)}`, isShown: true, canUndo: true },
    );
};

const move = (state, path, to) => {
    if (to === parentPath(path)) return { ...state, cut: null };
    if (isWithin(to, path)) return refuse(state, `${quote(path)} can’t go inside itself`);
    const name = baseName(path);
    if (findNode(state.files, to).files.some((file) => file.name === name)) {
        return refuse(state, `${quote(path)} already exists in ${place(to)}`);
    }
    const moved = joinPath(to, name);
    const files = insertNode(removeNode(state.files, path), to, findNode(state.files, path));
    return change(
        state,
        { files: openTo(files, to), current: moved, added: moved },
        { text: `Moved ${quote(path)} to ${place(to)}`, isShown: true, canUndo: true },
    );
};

const showMatch = (state, find) => {
    const match = find.matches[find.index];
    return {
        ...state,
        // Always opened from where the search began, so directories opened for an
        // earlier match close again.
        files: match ? openTo(find.files, parentPath(match)) : find.files,
        current: match ?? find.current,
        draft: keepTyped(state.draft),
        find,
        added: null,
    };
};

const reduce = (state, action) => {
    switch (action.type) {
        case 'select':
            return { ...state, current: action.path, draft: keepTyped(state.draft), added: null };

        case 'open':
            return open(state, action.path);

        case 'close':
            return close(state, action.path);

        // What a click or Enter does: directories toggle, files are only selected.
        case 'activate': {
            const node = findNode(state.files, action.path);
            if (!isDirectory(node)) return reduce(state, { type: 'select', path: action.path });
            return node.isOpen ? close(state, action.path) : open(state, action.path);
        }

        // Opens a directory without going to it, while something is dragged over it.
        case 'peek':
            return { ...state, files: setOpen(state.files, action.path, true) };

        case 'expandAll':
            return { ...state, files: setAllOpen(state.files, true), added: null };

        case 'collapseAll':
            return {
                ...state,
                files: setAllOpen(state.files, false),
                current: pathTrail(state.current)[0] ?? ROOT,
                draft: state.draft?.at === ROOT ? state.draft : null,
                added: null,
            };

        // Keeps a name already typed, so a draft can be moved to another directory.
        case 'startAdd':
            return {
                ...state,
                files: openTo(state.files, action.parent),
                current: action.parent,
                draft: {
                    mode: 'add',
                    kind: action.kind,
                    at: action.parent,
                    name: keepTyped(state.draft)?.name ?? '',
                    error: null,
                },
                added: null,
            };

        case 'startRename':
            return {
                ...state,
                current: action.path,
                draft: {
                    mode: 'rename',
                    kind: isDirectory(findNode(state.files, action.path)) ? 'directory' : 'file',
                    at: action.path,
                    name: baseName(action.path),
                    error: null,
                },
                added: null,
            };

        case 'editDraft':
            return { ...state, draft: { ...state.draft, name: action.name, error: null } };

        case 'cancelDraft':
            return { ...state, draft: null };

        case 'submitDraft': {
            if (!state.draft) return state;
            const { mode, at, name } = state.draft;
            const isNew = mode === 'add';
            const siblings = findNode(state.files, isNew ? at : parentPath(at)).files.filter(
                (file) => isNew || file.name !== baseName(at),
            );
            const error = validateName(name, siblings);
            if (error) return { ...state, draft: { ...state.draft, error } };
            return isNew ? add(state) : rename(state);
        }

        case 'remove':
            return remove(state, action.path);

        case 'move':
            return move(state, action.path, action.to);

        case 'cut':
            return {
                ...state,
                cut: action.path,
                notice: {
                    text: `Cut ${quote(action.path)}. Select a directory and paste`,
                    isShown: true,
                    canUndo: false,
                },
            };

        case 'paste':
            return state.cut ? move(state, state.cut, targetDirectory(state)) : state;

        case 'cancelCut':
            return state.cut ? { ...state, cut: null, notice: null } : state;

        case 'undo': {
            const before = state.past.at(-1);
            if (!before) return state;
            return {
                ...state,
                ...before,
                draft: null,
                cut: null,
                added: before.current || null,
                notice: { text: 'Undone', isShown: false, canUndo: false },
                past: state.past.slice(0, -1),
            };
        }

        case 'reset':
            return change(
                state,
                { files: action.files, current: ROOT },
                { text: 'Went back to the demo tree', isShown: true, canUndo: true },
            );

        case 'dismissNotice':
            return { ...state, notice: null };

        case 'find': {
            const { files, current } = state.find ?? state;
            const matches = findMatches(files, action.query);
            const next = showMatch(state, { query: action.query, matches, index: 0, files, current });
            return action.query === '' ? { ...next, find: null } : next;
        }

        case 'findStep': {
            const count = state.find?.matches.length;
            if (!count) return state;
            const index = (state.find.index + action.by + count) % count;
            return showMatch(state, { ...state.find, index });
        }

        case 'endFind':
            return state;

        default:
            throw new Error(`Unknown action: ${action.type}`);
    }
};

const KEEPS_FIND = new Set(['find', 'findStep', 'dismissNotice']);

/** Anything else you do ends the search and keeps what it found. */
export const directoryReducer = (state, action) =>
    reduce(state.find && !KEEPS_FIND.has(action.type) ? { ...state, find: null } : state, action);

/** Where a new entry would go: the selected directory, or the selected file's parent. */
export const targetDirectory = ({ files, current }) =>
    current === ROOT || isDirectory(findNode(files, current)) ? current : parentPath(current);
