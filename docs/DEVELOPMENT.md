# Development

[Documentation](README.md)

```sh
npm ci            # the dependencies
npm run dev       # builds main.js and rebuilds it on every change
npm run build     # checks the types and builds main.js for a release
npm run lint      # eslint, with the rules of Obsidian's plugin review
```

`.github/workflows/lint.yml` runs the build and the linter on every push, on Node 20 and 22. There is no test suite in the repository; `test/` is ignored for local tests.

## Trying it in a vault

Copy `main.js`, `manifest.json` and `styles.css` into `.obsidian/plugins/time-tracker-statistics/` of a vault and reload Obsidian. Use a vault with invented notes: the dashboard and the planner write into monthly notes. Super Simple Time Tracker and Dataview must be enabled there.

`main.js` is built and not committed.

## Releasing

1. `npm version <version>` sets the version in `package.json`, and `version-bump.mjs` carries it into `manifest.json`. Tags carry no `v`, since Obsidian looks for a tag equal to the version in `manifest.json`: use `--tag-version-prefix=""`.
2. `versions.json` gains a line only when `minAppVersion` in `manifest.json` changes.
3. `npm run build`.
4. Make a GitHub release for the tag with `main.js`, `manifest.json` and `styles.css` attached.

After a new major version, the plugin shows the text of its GitHub release to every user, so that text is written for them.

A change to a setting, a block or a command lands in the same commit as its line in [`REFERENCE.md`](REFERENCE.md); a change to what is stored gets an entry in [`UPGRADING.md`](UPGRADING.md).
