# Development

[Documentation](README.md)

```sh
npm ci            # the dependencies
npm run dev       # builds main.js and rebuilds it on every change
npm run build     # checks the types and builds main.js for a release
npm run lint      # eslint, with the rules of Obsidian's plugin review
npm test          # checks the types of the tests and runs them
```

`.github/workflows/lint.yml` runs the build, the linter and the tests on every push, on Node 20 and 22.

## Tests

The tests lie in `tests/` and need no Obsidian, no vault and no network. `tests/run.mjs` bundles every `*.test.ts` with esbuild, puts `tests/obsidian-stub.ts` in the place of `obsidian`, and runs them with Node's own test runner in the time zone Europe/Berlin. `node tests/run.mjs holidays` runs only the files with that word in their name.

They cover the calculations, not what is drawn. Their data is invented, and what they expect is worked out by hand, not copied from what the plugin shows. The fix of a bug comes with a test that fails without it; a test marked `todo` shows a known bug that is not decided yet and does not fail the run. `test/`, without the *s*, stays ignored for tests of your own.

## Trying it in a vault

Copy `main.js`, `manifest.json` and `styles.css` into `.obsidian/plugins/time-tracker-statistics/` of a vault and reload Obsidian. Use a vault with invented notes: the dashboard and the planner write into monthly notes. Super Simple Time Tracker and Dataview must be enabled there.

`main.js` is built and not committed.

## Releasing

1. For a new minor version, write its sentence into `MINOR_NOTES` in `src/update-notice.ts`; a test fails without it.
2. `npm version <version>` sets the version in `package.json`, and `version-bump.mjs` carries it into `manifest.json`. Tags carry no `v`, since Obsidian looks for a tag equal to the version in `manifest.json`: use `--tag-version-prefix=""`.
3. `versions.json` gains a line only when `minAppVersion` in `manifest.json` changes.
4. `npm run build`, `npm run lint` and `npm test`.
5. Make a GitHub release for the tag with `main.js`, `manifest.json` and `styles.css` attached. Its text says what is new for users.

After a new major version, the plugin shows the text of its GitHub release to every user, so that text is written for them. After a new minor version it shows the sentence for 15 seconds, with a link to the release `x.n.0`; after a fix nothing.

A change to a setting, a block or a command lands in the same commit as its line in [`REFERENCE.md`](REFERENCE.md); a change to what is stored gets an entry in [`UPGRADING.md`](UPGRADING.md).
