# File Directory React App

## Table of Contents

1. [Introduction](#introduction)
2. [Features](#features)
3. [Project Structure](#project-structure)
4. [Component Breakdown](#component-breakdown)
5. [Getting Started](#getting-started)
6. [Usage](#usage)
7. [Styling](#styling)
8. [State Management](#state-management)
9. [Performance Considerations](#performance-considerations)
10. [Future Enhancements](#future-enhancements)
11. [Troubleshooting](#troubleshooting)
12. [Contributing](#contributing)
13. [License](#license)

## Introduction

The File Directory React App is a sophisticated web application that provides an interactive and visual representation of a hierarchical file system. Built with React and styled using Tailwind CSS, this app offers a user-friendly interface for managing and navigating complex file structures.

## Features

- **Interactive file tree**: Expand and collapse directories. A directory remembers which of its subdirectories were open.
- **Add files and directories anywhere**: Inside any directory, empty or not, or at the top level. The name is typed in the place the entry will appear.
- **Rename, move and delete**: Rename in place. Move by dragging, or with cut and paste. Every change can be undone.
- **Find**: Searches names in closed directories too, and opens the way to each match.
- **Saved in the browser**: Changes are still there after a reload, with a way back to the demo tree.
- **Two layouts, one tree**: An indented outline on narrow screens. On wide ones the outline unrolls to the right, one column per level, so a whole path reads along one line.
- **Route to the selection**: The line from the top level to the selected entry is drawn in blue.
- **Keyboard and screen reader support**: Follows the WAI-ARIA tree view pattern.
- **Light and dark themes**: Follow the system setting.

## Project Structure

```
src/
|-- components/
|   |-- FileDirectory.jsx     state, keyboard and focus, page layout
|   |-- FileList.jsx          the entries of one directory
|   |-- FileItem.jsx          one file or directory
|   |-- NameForm.jsx          names an entry in place, new or renamed
|   |-- TargetBar.jsx         the add buttons and the path they add to
|   |-- FindField.jsx         search by name
|   |-- EntryMenu.jsx         the actions for one entry
|   |-- Notice.jsx            what just happened, and Undo
|   |-- icons.jsx
|-- data/
|   |-- data.jsx              the initial tree
|-- lib/
|   |-- tree.js               pure helpers for paths, lookups and validation
|   |-- directoryReducer.js   every state change
|   |-- treeKeyboard.js       key presses to actions
|   |-- useTreeDrag.js        drag and drop
|   |-- storage.js            saves and reads the tree
|   |-- tree.test.js
|-- App.jsx
|-- main.jsx
|-- index.css                 design tokens, page layout, buttons
|-- tree.css                  both tree layouts and the connector lines
```

## Component Breakdown

### FileDirectory.jsx

Holds the state in a reducer, handles keys and moves focus after an action. It passes one stable `actions` object down the tree.

### FileList.jsx

Renders the entries of one directory, then the form for a new entry if one is being named there, or buttons to add one if the directory is empty. It passes `current`, `draft`, `cut` and `added` only to the branch they belong to, so the memoised items in other branches skip rendering.

### FileItem.jsx

Renders one entry, or its form while it is renamed, and a `FileList` inside it when it is an open directory.

### Data

An entry is `{ name, isOpen, files, type }`. It is a directory unless `type` is `'file'`. Names are unique within a directory.

## Getting Started

1. Clone the repository:
   ```
   git clone https://github.com/rachanpadmanabha/directory-management.git
   ```
2. Navigate to the project directory:
   ```
   cd directory-management
   ```
3. Install dependencies:
   ```
   npm install
   ```
4. Start the development server:
   ```
   npm run dev
   ```
5. Open [http://localhost:5173](http://localhost:5173) in your browser.

Other commands: `npm run build`, `npm run preview`, `npm run lint` and `npm test`.

The app is live at [directory-showcase.web.app](https://directory-showcase.web.app/), on Firebase Hosting. To publish, run `npm run build`, then `npx firebase-tools deploy --only hosting`.

## Usage

**Browse.** Click a directory to open or close it. Click a file to select it.

**Add.** Select where the entry should go, then choose "Add file" or "Add directory" and type a name. The path beside the buttons shows where it will be added. If a file is selected, the new entry goes next to it. Click empty space, or `/` in the path, to add at the top level.

**Change.** Right-click an entry, or use its `⋯` button, to rename, cut, paste or delete it. Drag an entry onto a directory to move it there, or onto empty space for the top level. Hold it over a closed directory to open that first.

**Find.** Type part of a name. `Enter` goes to the next match, `Shift` + `Enter` to the previous one and `Escape` back to the tree. With a `/` in it, the text is matched against the whole path.

On a Mac, use `Cmd` for `Ctrl`.

| Key | Action |
| --- | --- |
| `Up` / `Down` | Previous / next entry |
| `Right` | Open a directory, or move into an open one |
| `Left` | Close a directory, or move to its parent |
| `Enter` / `Space` | Open or close a directory |
| `Home` / `End` | First / last entry |
| Letters | Jump to the next entry starting with them |
| `/` | Find |
| `Ctrl` + `Enter` | Add a file here |
| `Shift` + `Enter` | Add a directory here |
| `F2` | Rename |
| `Delete` | Delete (also `Backspace` on a Mac) |
| `Ctrl` + `X`, `Ctrl` + `V` | Cut, paste here |
| `Ctrl` + `Z` | Undo |
| `Shift` + `F10` | Open the menu |
| `Escape` | Cancel |

## Styling

Tailwind CSS 4, built by its Vite plugin. The design tokens are in the `@theme` block of `src/index.css`, with the dark theme's values below it. Use the tokens (`bg-canvas`, `text-ink-2`, `bg-accent`) rather than Tailwind's default palette.

Blue marks the primary action, the selection and the route to it, and nothing else.

`src/tree.css` is plain CSS because both layouts and the connector lines depend on the same measurements. The layout switches on the width of the tree's container, not the window.

The typeface is Atkinson Hyperlegible Next (SIL Open Font License, in `src/assets/fonts`). It keeps characters like `I l 1` and `0 O` distinct in file names.

## State Management

`directoryReducer` is the only place state changes. The comment above `createState` describes each part of the state. It is a pure function, covered by `npm test`.

Undo keeps the tree as it was before each of the last 50 changes. Unchanged branches are shared between them, so this costs little memory. It lasts until the page is reloaded.

The tree is saved to `localStorage` after each change. Saved data that can't be used is ignored, and the app starts from `data.jsx`.

## Performance Considerations

- An update copies only the branch it changes, and `FileItem` is memoised, so other branches keep their identity and are not rendered again.
- Every visible entry is in the DOM. Consider virtualization for trees with thousands of open entries.

## Future Enhancements

1. Add file upload capabilities.
2. Select and move several entries at once.

## Troubleshooting

- **Issue**: A file shows up as an empty directory
  **Solution**: Give its entry in `data.jsx` `type: 'file'`.

## Contributing

We welcome contributions to improve the File Directory React App! Please follow these steps:

1. Fork the repository
2. Create a new branch: `git checkout -b feature-branch-name`
3. Make your changes and commit them: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature-branch-name`
5. Submit a pull request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

For any additional questions or support, please open an issue in the GitHub repository.
