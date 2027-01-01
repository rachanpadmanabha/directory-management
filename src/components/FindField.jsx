import { NextIcon, PreviousIcon, SearchIcon } from './icons';

/** Finds entries by name, in closed directories too, and goes to one at a time. */
const FindField = ({ find, inputRef, actions }) => {
    const count = find?.matches.length ?? 0;
    const result = !find ? '' : count === 0 ? 'No match' : `${find.index + 1} of ${count}`;

    return (
        <search className="find">
            <SearchIcon />
            <input
                ref={inputRef}
                type="text"
                value={find?.query ?? ''}
                onChange={(event) => actions.find(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') actions.endFind();
                    if (event.key === 'Enter' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                        event.preventDefault();
                        actions.findStep(event.key === 'ArrowUp' || event.shiftKey ? -1 : 1);
                    }
                }}
                placeholder="Find"
                aria-label="Find files and directories"
                aria-keyshortcuts="/"
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
            />
            <span role="status" className="find-count">
                {result}
                {count > 0 && <span className="sr-only">: {find.matches[find.index]}</span>}
            </span>
            {count > 1 && (
                <>
                    <button
                        type="button"
                        className="find-step"
                        aria-label="Previous match"
                        onClick={() => actions.findStep(-1)}
                    >
                        <PreviousIcon />
                    </button>
                    <button
                        type="button"
                        className="find-step"
                        aria-label="Next match"
                        onClick={() => actions.findStep(1)}
                    >
                        <NextIcon />
                    </button>
                </>
            )}
        </search>
    );
};

export default FindField;
