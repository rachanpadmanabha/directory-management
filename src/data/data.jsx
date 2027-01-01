// Entries are directories unless they say `type: 'file'`. An empty `files`
// array alone can't tell the two apart: `express` is an empty directory,
// `App.js` is a file.

export const initialFiles = [
    {
        name: 'public',
        isOpen: false,
        files: [
            { name: 'index.html', type: 'file', isOpen: false, files: [] },
            {
                name: 'css',
                isOpen: false,
                files: [
                    { name: 'styles.css', type: 'file', isOpen: false, files: [] },
                    {
                        name: 'legacy',
                        isOpen: false,
                        files: [
                            { name: 'old-styles.css', type: 'file', isOpen: false, files: [] },
                            {
                                name: 'very-old',
                                isOpen: false,
                                files: [{ name: 'ancient-styles.css', type: 'file', isOpen: false, files: [] }],
                            },
                        ],
                    },
                ],
            },
        ],
    },
    {
        name: 'node_modules',
        isOpen: false,
        files: [
            { name: 'express', isOpen: false, files: [] },
            { name: 'react', isOpen: false, files: [] },
            { name: 'webpack', isOpen: false, files: [] },
            {
                name: 'babel',
                isOpen: false,
                files: [
                    { name: 'babel-core.js', type: 'file', isOpen: false, files: [] },
                    { name: 'babel-polyfill.js', type: 'file', isOpen: false, files: [] },
                ],
            },
        ],
    },
    {
        name: 'src',
        isOpen: true,
        files: [
            { name: 'App.js', type: 'file', isOpen: false, files: [] },
            { name: 'index.js', type: 'file', isOpen: false, files: [] },
            {
                name: 'components',
                isOpen: false,
                files: [
                    { name: 'Navbar.js', type: 'file', isOpen: false, files: [] },
                    { name: 'Sidebar.js', type: 'file', isOpen: false, files: [] },
                    {
                        name: 'features',
                        isOpen: false,
                        files: [
                            { name: 'Login.js', type: 'file', isOpen: false, files: [] },
                            {
                                name: 'Authentication',
                                isOpen: false,
                                files: [
                                    { name: 'authHelpers.js', type: 'file', isOpen: false, files: [] },
                                    { name: 'authService.js', type: 'file', isOpen: false, files: [] },
                                ],
                            },
                        ],
                    },
                ],
            },
            {
                name: 'utils',
                isOpen: false,
                files: [
                    { name: 'helpers.js', type: 'file', isOpen: false, files: [] },
                    {
                        name: 'nestedFolder',
                        isOpen: false,
                        files: [
                            { name: 'deepFile.js', type: 'file', isOpen: false, files: [] },
                            {
                                name: 'extraFolder',
                                isOpen: false,
                                files: [
                                    { name: 'superDeep.js', type: 'file', isOpen: false, files: [] },
                                    { name: 'ultraDeep.js', type: 'file', isOpen: false, files: [] },
                                ],
                            },
                        ],
                    },
                ],
            },
        ],
    },
    {
        name: 'Git',
        isOpen: false,
        files: [
            { name: 'config', type: 'file', isOpen: false, files: [] },
            { name: 'hooks', isOpen: false, files: [] },
            {
                name: 'info',
                isOpen: false,
                files: [{ name: 'exclude', type: 'file', isOpen: false, files: [] }],
            },
        ],
    },
    {
        name: 'config',
        isOpen: false,
        files: [
            { name: 'webpack.config.js', type: 'file', isOpen: false, files: [] },
            { name: 'babel.config.js', type: 'file', isOpen: false, files: [] },
            {
                name: 'environments',
                isOpen: false,
                files: [
                    { name: 'dev.js', type: 'file', isOpen: false, files: [] },
                    { name: 'prod.js', type: 'file', isOpen: false, files: [] },
                ],
            },
        ],
    },
    {
        name: 'tests',
        isOpen: false,
        files: [
            { name: 'App.test.js', type: 'file', isOpen: false, files: [] },
            { name: 'utils.test.js', type: 'file', isOpen: false, files: [] },
            {
                name: 'integration',
                isOpen: false,
                files: [
                    { name: 'loginIntegration.test.js', type: 'file', isOpen: false, files: [] },
                    { name: 'signupIntegration.test.js', type: 'file', isOpen: false, files: [] },
                ],
            },
        ],
    },
];
