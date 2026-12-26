# Format by Taedonn

Format JSON and SQL in your browser. **Your input is never sent to a server.**

**[format.taedonn.com](https://format.taedonn.com)**

## Features

Open a file or paste your text, choose 2 spaces, 4 spaces or tabs, and copy the result with one click. The editor has syntax highlighting, code folding, search, dark mode, full width and an adjustable height.

**JSON**

- Format or minify
- Syntax errors marked as you type, with the line and column
- Only whitespace changes, so large integers, duplicate keys and escape sequences stay exactly as written

**SQL**

- Standard SQL, MySQL, MariaDB, PostgreSQL, SQLite, SQL Server (T-SQL), Oracle (PL/SQL) and BigQuery
- Uppercase, lowercase or unchanged keywords

## Privacy

Formatting runs entirely in your browser. The site is a set of static files with no backend. Cookies only store your preferences, such as the theme and indentation, and never your input.

## Development

Requires Node.js 22.18+, 24 or 26+.

```sh
git clone https://github.com/taedonn/format-by-taedonn.git
cd format-by-taedonn
npm install
npm run dev
```

| Command           | Description                           |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Start the development server          |
| `npm run build`   | Build the static site into `build/`   |
| `npm run preview` | Preview the build                     |
| `npm test`        | Run the unit tests                    |
| `npm run check`   | Check types                           |
| `npm run lint`    | Check formatting and lint rules       |
| `npm run format`  | Format the source files with Prettier |

## Built with

- [SvelteKit](https://svelte.dev/docs/kit) for the static site
- [CodeMirror](https://codemirror.net) for the editor
- [jsonc-parser](https://github.com/microsoft/node-jsonc-parser) for JSON
- [sql-formatter](https://github.com/sql-formatter-org/sql-formatter) for SQL

Found a bug or have an idea? [Open an issue](https://github.com/taedonn/format-by-taedonn/issues).

## License

Copyright (c) 2026 [taedonn](https://github.com/taedonn)

Licensed under the [GNU Affero General Public License v3.0](LICENSE). If you run a modified version as a website, you must offer its source code to its users under the same license.
