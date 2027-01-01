import { useEffect, useLayoutEffect, useRef } from 'react';
import { baseName } from '../lib/tree';

const EDGE = 8;

/**
 * The actions for one entry. A native popover, so it closes on Escape or a click
 * elsewhere, and gives focus back to the entry, by itself.
 */
const EntryMenu = ({ menu, items, onClose }) => {
    const ref = useRef(null);

    useLayoutEffect(() => {
        const element = ref.current;
        if (!element.matches(':popover-open')) element.showPopover();
        const { width, height } = element.getBoundingClientRect();
        element.style.left = `${Math.max(EDGE, Math.min(menu.x, innerWidth - width - EDGE))}px`;
        element.style.top = `${Math.max(EDGE, Math.min(menu.y, innerHeight - height - EDGE))}px`;
        element.querySelector('button').focus({ preventScroll: true });
    }, [menu]);

    useEffect(() => {
        const element = ref.current;
        const handleToggle = (event) => {
            if (event.newState === 'closed') onClose();
        };
        element.addEventListener('toggle', handleToggle);
        return () => element.removeEventListener('toggle', handleToggle);
    }, [onClose]);

    const handleKeyDown = (event) => {
        const buttons = [...ref.current.querySelectorAll('button')];
        const index = buttons.indexOf(document.activeElement);
        const next = {
            ArrowDown: (index + 1) % buttons.length,
            ArrowUp: (index - 1 + buttons.length) % buttons.length,
            Home: 0,
            End: buttons.length - 1,
        }[event.key];
        if (next !== undefined) {
            event.preventDefault();
            buttons[next].focus();
        }
        if (event.key === 'Tab') {
            event.preventDefault();
            ref.current.hidePopover();
        }
    };

    return (
        <div
            ref={ref}
            popover="auto"
            role="menu"
            aria-label={`Actions for ${baseName(menu.path)}`}
            className="menu"
            onKeyDown={handleKeyDown}
            onContextMenu={(event) => event.preventDefault()}
        >
            {items.map(({ label, keys, run }) => (
                <button
                    key={label}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    className="menu-item"
                    onClick={() => {
                        ref.current.hidePopover();
                        onClose();
                        run();
                    }}
                >
                    {label}
                    {keys && (
                        <kbd aria-hidden="true" className="menu-keys">
                            {keys}
                        </kbd>
                    )}
                </button>
            ))}
        </div>
    );
};

export default EntryMenu;
