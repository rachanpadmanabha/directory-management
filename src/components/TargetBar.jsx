import { useEffect, useRef } from 'react';
import { ROOT, baseName, pathTrail } from '../lib/tree';
import { PlusIcon } from './icons';

/** Where a new entry would go, and the buttons that start one there. */
const TargetBar = ({ target, onAdd, onSelect }) => {
    const pathRef = useRef(null);

    // The end of a long path is the part that matters.
    useEffect(() => {
        pathRef.current.scrollLeft = pathRef.current.scrollWidth;
    }, [target]);

    return (
        <div className="target-bar">
            <div className="target-add">
                <button
                    type="button"
                    className="button button-primary"
                    aria-label="Add file"
                    onClick={() => onAdd('file', target)}
                >
                    <PlusIcon />
                    <span className="inline-block first-letter:uppercase">
                        <span className="max-sm:hidden">Add </span>file
                    </span>
                </button>
                <button
                    type="button"
                    className="button button-outline"
                    aria-label="Add directory"
                    onClick={() => onAdd('directory', target)}
                >
                    <PlusIcon />
                    <span className="inline-block first-letter:uppercase">
                        <span className="max-sm:hidden">Add </span>directory
                    </span>
                </button>
            </div>
            <span className="target-to" aria-hidden="true">
                to
            </span>
            <nav ref={pathRef} aria-label="Selected directory" className="target-path">
                <ol>
                    {[ROOT, ...pathTrail(target)].map((path) => (
                        <li key={path}>
                            <button
                                type="button"
                                className="crumb"
                                aria-label={path === ROOT ? 'Top level' : undefined}
                                aria-current={path === target ? 'location' : undefined}
                                onClick={() => onSelect(path)}
                            >
                                {path === ROOT ? '/' : baseName(path)}
                            </button>
                        </li>
                    ))}
                </ol>
            </nav>
        </div>
    );
};

export default TargetBar;
