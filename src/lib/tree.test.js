import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createState, directoryReducer, targetDirectory } from './directoryReducer.js';
import { loadFiles, saveFiles } from './storage.js';
import {
    ROOT,
    findMatches,
    findNode,
    isWithin,
    rebase,
    sameEntries,
    splitExtension,
    summarize,
    validateName,
    visiblePaths,
} from './tree.js';
import { keyToAction, matchTyped } from './treeKeyboard.js';

const file = (name) => ({ name, type: 'file', isOpen: false, files: [] });
const directory = (name, files = [], isOpen = false) => ({ name, isOpen, files });

const seed = () => [
    directory('src', [file('App.js'), directory('css', [file('a.css')], true)], true),
    directory('empty'),
    file('README'),
];
const run = (state, ...actions) => actions.reduce(directoryReducer, state);

test('opening and closing keeps the state of nested directories', () => {
    const closed = run(createState(seed()), { type: 'activate', path: 'src' });
    assert.deepEqual(visiblePaths(closed.files), ['src', 'empty', 'README']);
    const reopened = run(closed, { type: 'activate', path: 'src' });
    assert.deepEqual(visiblePaths(reopened.files), [
        'src',
        'src/App.js',
        'src/css',
        'src/css/a.css',
        'empty',
        'README',
    ]);
});

test('an update leaves other branches untouched', () => {
    const before = createState(seed());
    const after = run(before, { type: 'activate', path: 'src/css' });
    assert.equal(after.files[1], before.files[1]);
    assert.equal(after.files[0].files[0], before.files[0].files[0]);
});

test('files are selected, never opened, and new directories go beside them', () => {
    const state = run(createState(seed()), { type: 'activate', path: 'src/App.js' });
    assert.equal(findNode(state.files, 'src/App.js').isOpen, false);
    assert.equal(state.current, 'src/App.js');
    assert.equal(targetDirectory(state), 'src');
});

test('files and directories can be added to a full directory, an empty one, and the top level', () => {
    for (const [parent, path, kind] of [
        ['src', 'src/api', 'directory'],
        ['empty', 'empty/api', 'file'],
        [ROOT, 'api', 'directory'],
        [ROOT, 'api', 'file'],
    ]) {
        const state = run(
            createState(seed()),
            { type: 'startAdd', kind, parent },
            { type: 'editDraft', name: '  api ' },
            { type: 'submitDraft' },
        );
        assert.equal(findNode(state.files, path).name, 'api');
        assert.equal(findNode(state.files, path).type, kind);
        assert.equal(state.current, path);
        assert.equal(state.draft, null);
        assert.ok(visiblePaths(state.files).includes(path));
    }
});

test('a rejected name keeps the draft and changes no files', () => {
    const before = run(
        createState(seed()),
        { type: 'startAdd', kind: 'directory', parent: 'src' },
        { type: 'editDraft', name: 'css' },
    );
    const after = run(before, { type: 'submitDraft' });
    assert.equal(after.files, before.files);
    assert.equal(after.draft.name, 'css');
    assert.match(after.draft.error, /already exists/);
    assert.equal(run(after, { type: 'editDraft', name: 'cs' }).draft.error, null);
});

test('names are validated', () => {
    const siblings = [file('a')];
    for (const name of ['', '   ', 'a', ' a ', 'x/y', '.', '..']) {
        assert.ok(validateName(name, siblings), JSON.stringify(name));
    }
    for (const name of ['b', 'A', '.git', 'with space', 'ünï']) {
        assert.equal(validateName(name, siblings), null, name);
    }
});

test('a typed draft survives selecting something else and can be moved', () => {
    const typed = run(
        createState(seed()),
        { type: 'startAdd', kind: 'directory', parent: 'src' },
        { type: 'editDraft', name: 'api' },
        { type: 'activate', path: 'README' },
    );
    assert.equal(typed.draft.name, 'api');
    const moved = run(typed, { type: 'startAdd', kind: 'file', parent: 'empty' });
    assert.deepEqual(moved.draft, { mode: 'add', kind: 'file', at: 'empty', name: 'api', error: null });
});

test('an untyped draft goes away on its own, and so does one inside a closed directory', () => {
    const untyped = run(createState(seed()), { type: 'startAdd', kind: 'directory', parent: 'src' });
    assert.equal(run(untyped, { type: 'select', path: 'README' }).draft, null);
    const typed = run(untyped, { type: 'editDraft', name: 'api' });
    assert.equal(run(typed, { type: 'close', path: 'src' }).draft, null);
});

test('collapsing everything moves the selection to something visible', () => {
    const state = run(
        createState(seed()),
        { type: 'select', path: 'src/css/a.css' },
        { type: 'collapseAll' },
    );
    assert.equal(state.current, 'src');
    assert.equal(summarize(state.files).open, 0);
    assert.deepEqual(summarize(seed()), { directories: 3, files: 3, open: 2 });
});

test('keys follow the tree view pattern', () => {
    const files = seed();
    const cases = [
        ['ArrowDown', 'src', { type: 'select', path: 'src/App.js' }],
        ['ArrowDown', 'README', { type: 'select', path: 'README' }],
        ['ArrowUp', 'empty', { type: 'select', path: 'src/css/a.css' }],
        ['ArrowUp', 'src', { type: 'select', path: 'src' }],
        ['ArrowRight', 'empty', { type: 'open', path: 'empty' }],
        ['ArrowRight', 'src', { type: 'select', path: 'src/App.js' }],
        ['ArrowRight', 'README', { type: 'select', path: 'README' }],
        ['ArrowLeft', 'src', { type: 'close', path: 'src' }],
        ['ArrowLeft', 'src/App.js', { type: 'select', path: 'src' }],
        ['ArrowLeft', 'empty', { type: 'select', path: 'empty' }],
        ['Home', 'README', { type: 'select', path: 'src' }],
        ['End', 'src', { type: 'select', path: 'README' }],
        ['Enter', 'src', { type: 'activate', path: 'src' }],
        ['Tab', 'src', null],
    ];
    for (const [key, path, expected] of cases) {
        assert.deepEqual(keyToAction(key, files, path), expected, `${key} on ${path}`);
    }
});

test('typing jumps to the next matching name', () => {
    const files = seed();
    assert.equal(matchTyped('a', files, 'src'), 'src/App.js');
    assert.equal(matchTyped('a', files, 'src/App.js'), 'src/css/a.css');
    assert.equal(matchTyped('a', files, 'src/css/a.css'), 'src/App.js');
    assert.equal(matchTyped('re', files, 'README'), 'README');
    assert.equal(matchTyped('z', files, 'src'), undefined);
});

test('paths and extensions', () => {
    assert.equal(isWithin('src/css', 'src'), true);
    assert.equal(isWithin('src2', 'src'), false);
    assert.deepEqual(splitExtension('App.test.js'), ['App.test', '.js']);
    assert.deepEqual(splitExtension('.gitignore'), ['.gitignore', '']);
    assert.deepEqual(splitExtension('config'), ['config', '']);
});

const renameTo = (path, name) => [
    { type: 'startRename', path },
    { type: 'editDraft', name },
    { type: 'submitDraft' },
];

test('renaming keeps the contents, the place and the selection', () => {
    const state = run(createState(seed()), ...renameTo('src', 'app'));
    assert.deepEqual(visiblePaths(state.files).slice(0, 4), ['app', 'app/App.js', 'app/css', 'app/css/a.css']);
    assert.equal(state.current, 'app');
});

test('a rename to a taken name is rejected, and one to the same name does nothing', () => {
    const before = createState(seed());
    assert.match(run(before, ...renameTo('src', 'empty')).draft.error, /already exists/);
    const same = run(before, ...renameTo('src', ' src '));
    assert.equal(same.files, before.files);
    assert.equal(same.draft, null);
    assert.equal(same.past.length, 0);
});

test('deleting selects the next entry, then the previous, then the parent', () => {
    const remove = (path) =>
        run(createState(seed()), { type: 'select', path }, { type: 'remove', path }).current;
    assert.equal(remove('src'), 'empty');
    assert.equal(remove('README'), 'empty');
    assert.equal(remove('src/css/a.css'), 'src/css');
});

test('everything can be deleted, and undone one step at a time', () => {
    const start = createState(seed());
    const gone = ['src', 'empty', 'README'].reduce((state, path) => run(state, { type: 'remove', path }), start);
    assert.deepEqual(gone.files, []);
    assert.equal(gone.current, ROOT);
    assert.equal(targetDirectory(gone), ROOT);
    const back = run(gone, { type: 'undo' }, { type: 'undo' }, { type: 'undo' });
    assert.equal(back.files, start.files);
    assert.equal(run(back, { type: 'undo' }), back);
});

test('moving takes the contents along and opens the destination', () => {
    const state = run(createState(seed()), { type: 'move', path: 'src/css', to: 'empty' });
    assert.equal(findNode(state.files, 'src/css'), undefined);
    assert.equal(findNode(state.files, 'empty/css/a.css').name, 'a.css');
    assert.equal(state.current, 'empty/css');
    assert.ok(visiblePaths(state.files).includes('empty/css'));
    assert.deepEqual(summarize(state.files).files, 3);
});

test('a move into itself, or onto a taken name, changes nothing and says why', () => {
    const before = run(createState([...seed(), file('App.js')]));
    for (const [path, to, reason] of [
        ['src', 'src/css', /inside itself/],
        ['src', 'src', /inside itself/],
        ['App.js', 'src', /already exists/],
    ]) {
        const after = run(before, { type: 'move', path, to });
        assert.equal(after.files, before.files);
        assert.match(after.notice.text, reason);
    }
    assert.equal(run(before, { type: 'move', path: 'src/css', to: 'src' }).files, before.files);
});

test('cut and paste moves next to a selected file, or into a selected directory', () => {
    const cut = run(createState(seed()), { type: 'cut', path: 'README' });
    const paste = (path) => run(cut, { type: 'select', path }, { type: 'paste' });
    assert.ok(findNode(paste('src/App.js').files, 'src/README'));
    assert.ok(findNode(paste('empty').files, 'empty/README'));
    assert.equal(paste('empty').cut, null);
    assert.equal(run(cut, { type: 'cancelCut' }).cut, null);
});

test('finding looks inside closed directories and closes them again', () => {
    const closed = run(createState(seed()), { type: 'collapseAll' });
    const first = run(closed, { type: 'find', query: 'A' });
    assert.deepEqual(first.find.matches, ['src/App.js', 'src/css/a.css', 'README']);
    assert.equal(first.current, 'src/App.js');
    const second = run(first, { type: 'findStep', by: 1 });
    assert.equal(second.current, 'src/css/a.css');
    assert.equal(findNode(second.files, 'src/css').isOpen, true);
    assert.equal(findNode(run(second, { type: 'findStep', by: 1 }).files, 'src').isOpen, false);
    assert.equal(run(first, { type: 'findStep', by: -1 }).current, 'README');
    const cleared = run(second, { type: 'find', query: '' });
    assert.equal(cleared.files, closed.files);
    assert.equal(cleared.find, null);
});

test('a search without matches stays put, and anything else ends it', () => {
    const start = run(createState(seed()), { type: 'select', path: 'src/App.js' });
    const none = run(start, { type: 'find', query: 'zzz' });
    assert.equal(none.current, 'src/App.js');
    assert.equal(run(none, { type: 'findStep', by: 1 }), none);
    const found = run(start, { type: 'find', query: 'a.css' });
    const ended = run(found, { type: 'endFind' });
    assert.equal(ended.find, null);
    assert.equal(ended.current, 'src/css/a.css');
    assert.deepEqual(findMatches(seed(), 'css/a'), ['src/css/a.css']);
});

test('going back to the demo tree can be undone', () => {
    const changed = run(createState(seed()), { type: 'remove', path: 'src' });
    const reset = run(changed, { type: 'reset', files: seed() });
    assert.ok(sameEntries(reset.files, seed()));
    assert.ok(!sameEntries(changed.files, seed()));
    assert.equal(run(reset, { type: 'undo' }).files, changed.files);
    assert.ok(sameEntries(run(createState(seed()), { type: 'collapseAll' }).files, seed()));
});

test('saved trees are read back, and broken ones are ignored', () => {
    const store = (value) => ({ getItem: () => value, setItem: (_, next) => (value = next) });
    const storage = store(null);
    assert.equal(loadFiles('demo', storage), 'demo');
    assert.equal(saveFiles(seed(), storage), true);
    assert.deepEqual(loadFiles('demo', storage), JSON.parse(JSON.stringify(seed())));
    for (const bad of ['{', '{}', '[{}]', '[null]', '[{"name":"a"}]', '[{"name":"a/b","files":[]}]']) {
        assert.equal(loadFiles('demo', store(bad)), 'demo', bad);
    }
    const blocked = { getItem: () => { throw new Error(); }, setItem: () => { throw new Error(); } };
    assert.equal(loadFiles('demo', blocked), 'demo');
    assert.equal(saveFiles([], blocked), false);
});

test('paths follow a renamed ancestor', () => {
    assert.equal(rebase('a/b/c', 'a/b', 'a/x'), 'a/x/c');
    assert.equal(rebase('a/b', 'a/b', 'a/x'), 'a/x');
    assert.equal(rebase('a/bc', 'a/b', 'a/x'), 'a/bc');
});
