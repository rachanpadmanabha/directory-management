import { useMemo, useRef } from 'react';
import { ROOT, isWithin, parentPath } from './tree';

const OPEN_AFTER_MS = 600;

/**
 * Drag and drop for moving entries, as handlers for the element around the tree.
 * What is highlighted is marked on the DOM directly: it changes with every few
 * pixels of movement, and nothing else depends on it.
 */
export const useTreeDrag = ({ onMove, onPeek }) => {
    const drag = useRef(null);

    return useMemo(() => {
        const mark = (element) => {
            if (drag.current.over === element) return;
            clearTimeout(drag.current.timer);
            delete drag.current.over?.dataset.drop;
            drag.current.over = element;
            if (!element) return;
            element.dataset.drop = '';
            if (element.getAttribute('aria-expanded') === 'false') {
                drag.current.timer = setTimeout(() => onPeek(element.dataset.path), OPEN_AFTER_MS);
            }
        };

        const end = () => {
            if (!drag.current) return;
            mark(null);
            delete drag.current.source.dataset.dragging;
            drag.current = null;
        };

        // A directory takes the drop itself, a file passes it to the directory it is in.
        const destination = (event) => {
            const node = event.target.closest('.row')?.closest('[data-kind="directory"]');
            const element = node ?? event.currentTarget;
            return { element, path: node ? node.dataset.path : ROOT };
        };

        const hover = (event) => {
            if (!drag.current) return;
            const { element, path } = destination(event);
            if (isWithin(path, drag.current.path) || path === parentPath(drag.current.path)) {
                mark(null);
                return;
            }
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
            mark(element);
        };

        return {
            onDragStart: (event) => {
                const source = event.target.closest?.('.node');
                if (!source) return;
                drag.current = { path: source.dataset.path, source, over: null };
                source.dataset.dragging = '';
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', source.dataset.path);
            },
            // Entering counts too: crossing into another element sends no "over" event.
            onDragEnter: hover,
            onDragOver: hover,
            onDragLeave: (event) => {
                if (drag.current && !event.currentTarget.contains(event.relatedTarget)) mark(null);
            },
            onDrop: (event) => {
                if (!drag.current) return;
                event.preventDefault();
                const from = drag.current.path;
                const { path } = destination(event);
                end();
                onMove(from, path);
            },
            onDragEnd: end,
        };
    }, [onMove, onPeek]);
};
