import { useId, useLayoutEffect, useRef } from 'react';
import { ROOT, baseName, splitExtension } from '../lib/tree';

const MAX_NAME_LENGTH = 255;

/** Names an entry in the place it is, or will be. */
const NameForm = ({ draft, actions, children }) => {
    const errorId = useId();
    const inputRef = useRef(null);
    const isRename = draft.mode === 'rename';
    const where = draft.at === ROOT ? 'the top level' : baseName(draft.at);

    // Renaming starts with the name selected, but not its extension.
    useLayoutEffect(() => {
        if (!isRename) return;
        const { value } = inputRef.current;
        const end = draft.kind === 'file' ? splitExtension(value)[0].length : value.length;
        inputRef.current.focus({ preventScroll: true });
        inputRef.current.setSelectionRange(0, end);
    }, [isRename, draft.kind]);

    return (
        <form
            className="row draft"
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                actions.submitDraft();
            }}
            onKeyDown={(event) => {
                if (event.key === 'Escape') actions.cancelDraft();
            }}
        >
            <input
                ref={inputRef}
                type="text"
                value={draft.name}
                onChange={(event) => actions.editDraft(event.target.value)}
                onBlur={isRename ? actions.leaveRename : undefined}
                placeholder={draft.kind === 'file' ? 'File name' : 'Directory name'}
                aria-label={
                    isRename ? `New name for ${where}` : `Name of the new ${draft.kind} in ${where}`
                }
                aria-invalid={draft.error ? true : undefined}
                aria-describedby={draft.error ? errorId : undefined}
                maxLength={MAX_NAME_LENGTH}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
            />
            {!isRename && (
                <>
                    <button type="submit" className="button button-primary">
                        Add
                    </button>
                    <button type="button" className="button button-quiet" onClick={actions.cancelDraft}>
                        Cancel
                    </button>
                </>
            )}
            {draft.error && (
                <p id={errorId} role="alert" className="draft-error">
                    {draft.error}
                </p>
            )}
            {children}
        </form>
    );
};

export default NameForm;
