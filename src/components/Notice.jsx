import { useEffect, useRef } from 'react';

const SHOWN_FOR_MS = 8000;

/** What the last action did, with a way back. Stays while it is pointed at or focused. */
const Notice = ({ notice, onUndo, onDismiss }) => {
    const ref = useRef(null);

    useEffect(() => {
        const timer = setInterval(() => {
            if (!ref.current.matches(':hover, :focus-within')) onDismiss();
        }, SHOWN_FOR_MS);
        return () => clearInterval(timer);
    }, [notice, onDismiss]);

    return (
        <section ref={ref} aria-label="Last action" className="notice">
            <span className="notice-text">{notice.text}</span>
            {notice.canUndo && (
                <button type="button" className="notice-undo" onClick={onUndo}>
                    Undo
                </button>
            )}
        </section>
    );
};

export default Notice;
