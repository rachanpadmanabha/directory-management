import { memo } from 'react';
import { isDirectory, splitExtension } from '../lib/tree';
import FileList from './FileList';
import NameForm from './NameForm';
import { MoreIcon, ToggleIcon } from './icons';

// Dragging on a touch screen would take over scrolling. Cut and paste is there instead.
const CAN_DRAG = matchMedia('(any-pointer: fine)').matches;

const describeCount = (count) =>
    count === 0 ? 'empty' : `${count} ${count === 1 ? 'item' : 'items'}`;

const FileItem = memo(function FileItem({
    file,
    path,
    level,
    current,
    draft,
    cut,
    added,
    actions,
    isPassedByTrail,
    isTabStop,
}) {
    const isFolder = isDirectory(file);
    const isOpen = isFolder && file.isOpen;
    const isRenaming = draft?.mode === 'rename' && draft.at === path;
    const [stem, suffix] = isFolder ? [file.name, '/'] : splitExtension(file.name);

    return (
        <li
            role="treeitem"
            className="node"
            aria-label={isFolder ? `${file.name}, ${describeCount(file.files.length)}` : file.name}
            aria-level={level}
            aria-expanded={isFolder ? isOpen : undefined}
            aria-selected={current === path}
            aria-haspopup="menu"
            aria-keyshortcuts="Shift+F10 F2 Delete"
            tabIndex={isTabStop ? 0 : -1}
            data-path={path}
            data-kind={isFolder ? 'directory' : 'file'}
            data-trail={current ? '' : undefined}
            data-passed={isPassedByTrail ? '' : undefined}
            data-added={added === path ? '' : undefined}
            data-cut={cut === path ? '' : undefined}
        >
            {isRenaming ? (
                <NameForm draft={draft} actions={actions} />
            ) : (
                <div className="row" onClick={() => actions.activate(path)}>
                    <span className="label" draggable={CAN_DRAG}>
                        {isFolder && <ToggleIcon isOpen={isOpen} />}
                        <span className="name" title={file.name}>
                            {stem}
                            <span className="suffix">{suffix}</span>
                        </span>
                        {isFolder && !isOpen && (
                            <span className="count">{file.files.length || 'empty'}</span>
                        )}
                    </span>
                    {/* For pointers. Keyboards and screen readers open the same menu with
                        Shift+F10, and have a key for everything in it. */}
                    <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden="true"
                        title={`Actions for ${file.name}`}
                        className="row-menu"
                        onClick={(event) => {
                            event.stopPropagation();
                            const { left, bottom } = event.currentTarget.getBoundingClientRect();
                            actions.openMenu(path, left, bottom + 4);
                        }}
                    >
                        <MoreIcon />
                    </button>
                    {isOpen && <span className="leader" />}
                </div>
            )}
            {isOpen && (
                <ul role="group" className="group">
                    <FileList
                        files={file.files}
                        current={current}
                        draft={draft}
                        cut={cut}
                        added={added}
                        actions={actions}
                        path={path}
                        level={level + 1}
                    />
                </ul>
            )}
        </li>
    );
});

export default FileItem;
