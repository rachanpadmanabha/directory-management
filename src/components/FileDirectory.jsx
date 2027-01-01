import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { initialFiles } from '../data/data';
import { createState, directoryReducer, targetDirectory } from '../lib/directoryReducer';
import { loadFiles, saveFiles } from '../lib/storage';
import { ROOT, findNode, isDirectory, parentPath, sameEntries, summarize } from '../lib/tree';
import { keyToAction, matchTyped } from '../lib/treeKeyboard';
import { useTreeDrag } from '../lib/useTreeDrag';
import EntryMenu from './EntryMenu';
import FileList from './FileList';
import FindField from './FindField';
import Notice from './Notice';
import TargetBar from './TargetBar';

const TYPING_PAUSE_MS = 500;
const CURRENT_ITEM = '[role="treeitem"][tabindex="0"]';
const IS_MAC = /Mac|iP(hone|ad|od)/.test(navigator.platform);
const shortcut = (letter) => (IS_MAC ? `⌘${letter}` : `Ctrl+${letter}`);

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

const scrollTo = (element) => {
    // Scroll to the whole form with its error, or to an entry's own row: an open
    // directory's element also holds everything inside it.
    const visible = element?.closest('.draft') ?? element?.querySelector('.row') ?? element;
    visible?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};

const FileDirectory = () => {
    const [state, dispatch] = useReducer(directoryReducer, null, () =>
        createState(loadFiles(initialFiles)),
    );
    const { files, current, draft, find, cut, added, notice } = state;
    const [menu, setMenu] = useState(null);
    const treeRef = useRef(null);
    const findRef = useRef(null);
    const typed = useRef({ query: '', at: 0 });

    const summary = useMemo(() => summarize(files), [files]);
    const isChanged = useMemo(() => !sameEntries(files, initialFiles), [files]);
    const target = targetDirectory(state);

    useEffect(() => {
        saveFiles(files);
    }, [files]);

    // One stable object, so memoised rows don't re-render when a sibling changes.
    const actions = useMemo(() => {
        const currentItem = () => treeRef.current.querySelector(CURRENT_ITEM);
        // Renders synchronously so focus can land on what the action produced while
        // still inside the user's gesture (iOS only opens its keyboard then).
        const dispatchAndFocus = (action, selector = CURRENT_ITEM) => {
            flushSync(() => dispatch(action));
            const tree = treeRef.current;
            // With every entry deleted, the buttons to add one are what is left.
            const element = tree.querySelector(selector) ?? currentItem() ?? tree.querySelector('button');
            element?.focus({ preventScroll: true });
            scrollTo(element);
        };
        // The search field keeps focus while the tree follows.
        const dispatchAndShow = (action) => {
            flushSync(() => dispatch(action));
            scrollTo(currentItem());
        };
        return {
            activate: (path) => dispatch({ type: 'activate', path }),
            apply: dispatchAndFocus,
            select: (path) => dispatchAndFocus({ type: 'select', path }),
            startAdd: (kind, parent) => dispatchAndFocus({ type: 'startAdd', kind, parent }, 'input'),
            startRename: (path) => dispatchAndFocus({ type: 'startRename', path }, 'input'),
            editDraft: (name) => dispatch({ type: 'editDraft', name }),
            cancelDraft: () => dispatchAndFocus({ type: 'cancelDraft' }),
            // The input is still there, and keeps focus, when the name was rejected.
            submitDraft: () => dispatchAndFocus({ type: 'submitDraft' }, 'input'),
            // Clicking away keeps a new name that can be used, and drops one that can't.
            leaveRename: () => {
                dispatch({ type: 'submitDraft' });
                dispatch({ type: 'cancelDraft' });
            },
            remove: (path) => dispatchAndFocus({ type: 'remove', path }),
            move: (path, to) => dispatchAndFocus({ type: 'move', path, to }),
            peek: (path) => dispatch({ type: 'peek', path }),
            undo: () => dispatchAndFocus({ type: 'undo' }),
            reset: () => dispatchAndFocus({ type: 'reset', files: initialFiles }),
            dismissNotice: () => dispatch({ type: 'dismissNotice' }),
            find: (query) => dispatchAndShow({ type: 'find', query }),
            findStep: (by) => dispatchAndShow({ type: 'findStep', by }),
            endFind: () => dispatchAndFocus({ type: 'endFind' }),
            openMenu: (path, x, y) => {
                dispatchAndFocus({ type: 'select', path });
                setMenu({ path, x, y });
            },
        };
    }, []);

    const closeMenu = useCallback(() => setMenu(null), []);
    const dragHandlers = useTreeDrag({ onMove: actions.move, onPeek: actions.peek });

    // Undo works from anywhere in the app except a text field, which has its own.
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.target.closest?.('input')) return;
            if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
            if (event.key.toLowerCase() !== 'z') return;
            event.preventDefault();
            actions.undo();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [actions]);

    const openMenuAt = (node, x, y) => {
        const box = (node.querySelector('.label') ?? node).getBoundingClientRect();
        actions.openMenu(node.dataset.path, x ?? box.left + 24, y ?? box.bottom);
    };

    const handleKeyDown = (event) => {
        if (event.target.getAttribute('role') !== 'treeitem') return;
        treeRef.current.dataset.input = 'keyboard';
        const { path, kind } = event.target.dataset;
        const directory = kind === 'file' ? parentPath(path) : path;
        const handle = (run) => {
            event.preventDefault();
            run();
        };

        if (event.altKey) return;
        if (event.ctrlKey || event.metaKey) {
            if (event.key === 'x') handle(() => dispatch({ type: 'cut', path }));
            if (event.key === 'v' && cut) handle(() => actions.apply({ type: 'paste' }));
            if (event.key === 'Enter') handle(() => actions.startAdd('file', directory));
            return;
        }
        if (event.key === 'Enter' && event.shiftKey) {
            return handle(() => actions.startAdd('directory', directory));
        }
        if (event.key === 'F2') return handle(() => actions.startRename(path));
        // The key marked "delete" on a Mac is Backspace.
        if (event.key === 'Delete' || (IS_MAC && event.key === 'Backspace')) {
            return handle(() => actions.remove(path));
        }
        if (event.key === 'F10' && event.shiftKey) return handle(() => openMenuAt(event.target));
        if (event.key === 'Escape') return dispatch({ type: 'cancelCut' });
        // No name has a "/" in it, so it is free to start a search.
        if (event.key === '/') return handle(() => findRef.current.focus());

        const isTyping = event.timeStamp - typed.current.at < TYPING_PAUSE_MS;
        if (event.key.length === 1 && (event.key !== ' ' || isTyping)) {
            const query = isTyping ? typed.current.query + event.key : event.key;
            typed.current = { query, at: event.timeStamp };
            const match = matchTyped(query, files, path);
            if (match) actions.select(match);
            event.preventDefault();
            return;
        }

        const action = keyToAction(event.key, files, path);
        if (action) handle(() => actions.apply(action));
    };

    const menuItems = (path) => [
        ...(isDirectory(findNode(files, path))
            ? [
                  { label: 'Add file', keys: IS_MAC ? '⌘↵' : 'Ctrl+Enter', run: () => actions.startAdd('file', path) },
                  { label: 'Add directory', keys: IS_MAC ? '⇧↵' : 'Shift+Enter', run: () => actions.startAdd('directory', path) },
              ]
            : []),
        { label: 'Rename', keys: 'F2', run: () => actions.startRename(path) },
        { label: 'Cut', keys: shortcut('X'), run: () => dispatch({ type: 'cut', path }) },
        ...(cut ? [{ label: 'Paste', keys: shortcut('V'), run: () => actions.apply({ type: 'paste' }) }] : []),
        { label: 'Delete', keys: IS_MAC ? '⌫' : 'Del', run: () => actions.remove(path) },
    ];

    const isFullyOpen = summary.open === summary.directories;
    const isFullyClosed = summary.open === 0;

    return (
        <div className="app">
            <header className="app-header">
                <div className="app-title">
                    <h1>File Directory</h1>
                    <p>
                        {plural(summary.directories, 'directory', 'directories')},{' '}
                        {plural(summary.files, 'file', 'files')}
                    </p>
                </div>
                <FindField find={find} inputRef={findRef} actions={actions} />
                <div className="app-actions">
                    <button
                        type="button"
                        className="button button-quiet"
                        aria-disabled={isFullyOpen}
                        onClick={() => dispatch({ type: 'expandAll' })}
                    >
                        <span>
                            Expand
                            <span className="max-[25rem]:sr-only"> all</span>
                        </span>
                    </button>
                    <button
                        type="button"
                        className="button button-quiet"
                        aria-disabled={isFullyClosed}
                        onClick={() => dispatch({ type: 'collapseAll' })}
                    >
                        <span>
                            Collapse
                            <span className="max-[25rem]:sr-only"> all</span>
                        </span>
                    </button>
                </div>
            </header>

            <TargetBar target={target} onAdd={actions.startAdd} onSelect={actions.select} />

            <main
                className="app-main"
                onClick={(event) => {
                    // A click on empty space goes back to the top level.
                    if (!event.target.closest('.row, .saved, .menu')) dispatch({ type: 'select', path: ROOT });
                }}
                onContextMenu={(event) => {
                    const row = event.target.closest('.row:not(.draft)');
                    const node = row?.closest('[role="treeitem"]');
                    if (!node) return;
                    event.preventDefault();
                    openMenuAt(node, event.clientX, event.clientY);
                }}
                {...dragHandlers}
            >
                <ul
                    ref={treeRef}
                    role="tree"
                    aria-label="Files and directories"
                    className="tree"
                    onKeyDown={handleKeyDown}
                    onPointerDown={() => {
                        treeRef.current.dataset.input = 'pointer';
                    }}
                >
                    <FileList
                        files={files}
                        current={current}
                        draft={draft}
                        cut={cut}
                        added={added}
                        actions={actions}
                    />
                </ul>
                {isChanged && (
                    <p className="saved">
                        Your changes are saved in this browser.
                        <button type="button" className="button button-quiet" onClick={actions.reset}>
                            Go back to the demo tree
                        </button>
                    </p>
                )}
                {menu && <EntryMenu menu={menu} items={menuItems(menu.path)} onClose={closeMenu} />}
            </main>

            {notice?.isShown && (
                <Notice notice={notice} onUndo={actions.undo} onDismiss={actions.dismissNotice} />
            )}

            <p role="status" className="sr-only">
                {notice?.text}
            </p>
        </div>
    );
};

export default FileDirectory;
