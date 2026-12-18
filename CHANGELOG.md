## 2.8.6

- Move cards without rewriting distant duplicate orders. Change only the moved card when possible; otherwise rebalance the smallest feasible contiguous neighbor group while preserving requested placement and other cards’ relative order. Avoid writes for same-list no-ops and preserve numeric storage, including extreme values after reload. Write positive exponents in the existing readable form and correctly replace or remove legacy positive-exponent metadata.

## 2.8.5

- Preserve unresolved Git conflict files during automatic reads and watcher refreshes, keeping both ordering choices and conflict markers intact while cards remain inspectable. Recheck the source before automatic writeback so newly introduced conflicts are preserved, and resume ordinary normalization after resolution.

## 2.8.3

- Skip plugin registry discovery when no configured plugins are missing, preserving installed plugin loading and automatic installation of genuinely missing plugins within the existing shared network budget.

## 2.8.1

- Bound plugin registry, README, and archive network requests to 10 seconds each within a shared 30-second automatic discovery/download budget, and report actionable network, proxy, HTTP, or invalid-response errors while preserving successful automatic installation.

## 2.8.0

- Preserve requested card placement when numeric order values become too close or too large to insert another value; rebalance destination order without changing other cards' relative order.

## 2.7.0

- Keep hashtag-style Markdown cards recognizable when their titles are cleared, including bare list markers and whitespace-only titles; preserve body metadata and card boundaries through parsing, moves, and write-back.
- Return each streamed card once, including a final card without a trailing blank line.

## 2.6.1

- Preserve repeated and whitespace-only blank lines during Markdown/text task write-back when EOF task ending is enabled, including file-watcher transformations after an editor save. Default cleanup and code-file behavior are unchanged.

## 2.6.0

- Add opt-in `settings.cards.endTaskAtEndOfFile` for Markdown/text tasks to retain blank lines through EOF, while preserving next-task and explicit termination boundaries. Existing blank-line behavior remains the default; code-file parsing is unchanged.

## 2.5.3

- Reorder configured lists atomically with `repository.moveList`, preserving every list field and unrelated configuration, rolling back failed saves, and emitting `list.modified` only after persistence succeeds.

## 2.3.5

- Incorporate newly added watched files into repository state before emitting `file.update`, so live board consumers can render the new task without a reload or restart.

## 2.3.3

- Update `adm-zip` to `0.6.0` to address a high-severity ZIP parsing memory allocation vulnerability.

## 2.1.11

- Load extension and installed plugin modules through file URL import specifiers, so Windows users no longer see `ERR_UNSUPPORTED_ESM_URL_SCHEME` when project paths start with drive letters like `C:\`
- Keep generated library indexes from exporting tests, fixtures, hidden folders, or invalid namespace names, so build and type generation stay green when test fixtures include realistic `.imdone` directories

## 2.1.5

- Create GitHub releases automatically from the npm package version when changes merge to `master`.
- Improve test coverage for environment detection, board actions, views, and view retrieval.
- Add enforced coverage thresholds to prevent coverage regressions.
- Update `monquery` to `0.2.2`.
- Update the imdone CLI project config to use the GitHub provider format.

## 2.1.4

- Remove the deprecated `node-fetch` dependency from plugin downloads so installs no longer pull in `node-domexception`.

## 2.1.3

- Update imdone-api dependency
- Fix Plugin unimplemented logging to only log in devMode
- Fix plugins not loading in imdone-cli

## 2.0.21
- Make sure all project properties are available after init

## 2.0.10
- Use static `get pluginName()` method to get the plugin name

## 2.0.0
- Refactor to esm

## 1.28.8
- Allow Card and Board actions to return a value

# 1.5.31
- When moving a task, only change the order of the current task unless it's moving to the top of a list with more than one task, then we update the task that was previously first as well.

# 1.5.28
- Implement Repository.modifyTaskFromContent

# 1.5.10
- Switch to readdirp

# 1.5.2
- add allContext, allTags and allMeta to tasks

# 1.5.0
- Add frontMatter

# 1.4.19
- Add doc generation and move regex dependency

# 1.4.17
- Improve issue matching

# 1.4.15
- ignore hash and link style tasks in code files

# 1.4.14
- Add modifyDescription

# 1.4.13
- Add rawTask to opts for Task constructor

# 1.4.12
- Make Repository.query return an empty array if no tasks found

# 1.4.11
- Expose Repository.query to filter tasks without repo

# 1.4.10
- Add task properties (created, completed, due, remind) as dates if they exist in metadata and parse as dates

# 1.4.8
- use string.search as fallback to rql

# 1.4.7
- Add .vue extension

# 1.4.6
- ignore tasks found in list if list has property `ignore: true` in config.lists

# 1.4.4
- repository.query Add rql querying of tasks

# 1.4.3
- Add savingFiles attribute when saving modified files

# 1.4.2
- Fix add and remove metaData

# 1.4.1
- Fix updateMetaData

# 1.4.0
- Switch to metadata for created and completed dates

# 1.3.59
- Fix meta so it captures the first key:

# 1.3.58
- extend include_lists

# 1.3.54
- Add .pug to languages
- Update comment symbol for .jade and .pug to be //-

# 1.3.51
- Allow hash style tasks in code if they're in config.lists or config.code.include_lists

# 1.3.45
- switch to markdown-it for check-lists
- Add following lines as task description

# 1.3.38
- Add list to include_lists

# 1.3.34
- Update chokidar

# 1.3.27
- Allow umlauts and other special characters in contexts

# 1.3.26
- Check excludes for all files before running stat

# 1.3.25
- Use eachLimit for Repository.readFiles

# 1.3.24
- Simplify isBinary check

# 1.3.23
- file.isOk callback with false if isBinaryCheck errs

# 1.3.22
- Drop async file access limit to 10

# 1.3.21
- Reduce async file access limit to 256

# 1.3.20
- Improve stats performance
- emits tasks on update
- Add isListVisible

# 1.3.19
- Minor bug fixes

# 1.3.18
- Add delete tasks

# 1.3.17
- Simplify readdir with node-dir

# 1.3.16
- Add php block comment.
- Fix issue with hash style lists not getting added

# 1.3.15
- Fire config.loaded event after config is set

# 1.3.14
- Make sure list is in include_lists before adding it through listeners

# 1.3.13
- Raise async limit

# 1.3.11
- Add haml extension and -# comment

# 1.3.9
- Add .boot

# 1.3.8
- Add velocity comments

# 1.3.5
- Update .imdoneignore functionality to work like .gitignore

# 1.3.3
- Update marked and minimatch for security reasons

# 1.3.2
- When a user adds a list to the board, utomatically add list name to config.code.include_lists if it's all caps

# 1.3.0
- Add update task from metadata, tags and contexts
- meta is empty object if no metadata found
- make repo emit task.modified
- compare meta.id as backup for id compare
