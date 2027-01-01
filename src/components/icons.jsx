// 16px grid, 1.25px stroke, coloured by the text around them.
const Icon = ({ className = 'icon', children }) => (
    <svg
        className={className}
        viewBox="0 0 16 16"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        aria-hidden="true"
    >
        {children}
    </svg>
);

export const PlusIcon = () => (
    <Icon>
        <path d="M8 3v10M3 8h10" strokeWidth="1.5" />
    </Icon>
);

export const SearchIcon = () => (
    <Icon className="icon find-icon">
        <circle cx="7" cy="7" r="4.25" />
        <path d="m10.25 10.25 3.25 3.25" />
    </Icon>
);

export const PreviousIcon = () => (
    <Icon>
        <path d="m4 10 4-4 4 4" strokeWidth="1.5" />
    </Icon>
);

export const NextIcon = () => (
    <Icon>
        <path d="m4 6 4 4 4-4" strokeWidth="1.5" />
    </Icon>
);

export const MoreIcon = () => (
    <Icon>
        <path d="M3.5 8h.01M8 8h.01M12.5 8h.01" strokeWidth="2" strokeLinecap="round" />
    </Icon>
);

/** The boxed +/- of a tree control. The upright folds away when the directory opens. */
export const ToggleIcon = ({ isOpen }) => (
    <Icon className="toggle">
        <rect x="1.625" y="1.625" width="12.75" height="12.75" rx="2.5" />
        <path d="M5 8h6" />
        <path d="M8 5v6" className="toggle-upright" data-open={isOpen ? '' : undefined} />
    </Icon>
);
