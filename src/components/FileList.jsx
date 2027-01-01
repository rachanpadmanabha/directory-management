import { ROOT, baseName, isWithin, joinPath } from '../lib/tree';
import FileItem from './FileItem';
import NameForm from './NameForm';
import { PlusIcon } from './icons';

const KINDS = [
    ['file', 'File'],
    ['directory', 'Directory'],
];

/** The entries of one directory. The caller renders the surrounding list element. */
const FileList = ({ files, current, draft, cut, added, actions, path = ROOT, level = 1 }) => {
    const paths = files.map((file) => joinPath(path, file.name));
    const trailIndex = current === null ? -1 : paths.findIndex((p) => isWithin(current, p));
    const isAdding = draft?.mode === 'add' && draft.at === path;
    const where = path === ROOT ? 'the top level' : baseName(path);

    return (
        <>
            {files.map((file, index) => {
                const filePath = paths[index];
                const isOnTrail = index === trailIndex;
                // `current`, `draft`, `cut` and `added` only go down the branch they are
                // in, so the other branches keep the same props and skip rendering.
                const inBranch = (target) => target && isWithin(target, filePath);
                return (
                    <FileItem
                        key={file.name}
                        file={file}
                        path={filePath}
                        level={level}
                        current={isOnTrail ? current : null}
                        draft={inBranch(draft?.at) ? draft : null}
                        cut={inBranch(cut) ? cut : null}
                        added={inBranch(added) ? added : null}
                        actions={actions}
                        isPassedByTrail={index < trailIndex}
                        isTabStop={isOnTrail ? current === filePath : current === ROOT && level === 1 && index === 0}
                    />
                );
            })}

            {isAdding && (
                <li role="none" className="node">
                    <NameForm draft={draft} actions={actions} />
                </li>
            )}

            {files.length === 0 && !isAdding && (
                <li role="none" className="node">
                    <div className="row">
                        {KINDS.map(([kind, name]) => (
                            <button
                                key={kind}
                                type="button"
                                className="button button-inline"
                                aria-label={`Add ${kind} to ${where}`}
                                title={`Add ${kind} to ${where}`}
                                onClick={() => actions.startAdd(kind, path)}
                            >
                                <PlusIcon />
                                {name}
                            </button>
                        ))}
                    </div>
                </li>
            )}
        </>
    );
};

export default FileList;
