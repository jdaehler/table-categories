# Contributing

Thanks for looking. This is a one-person plugin, built in the open.

## Reporting a bug

Open an issue and say what you did, what you expected, and what happened
instead. Three things help more than anything else:

- your Obsidian version and platform (desktop or mobile)
- the theme you use, and whether it changes when you switch to the default
- the table itself, copied in source mode, so the hidden marks come along

Replace private text in the table first. The marks look like
`%%{tc cat:blue}%%` and hold no text of yours except, for a category you
saved yourself, a short form of its name.

## Suggesting a feature

Open an issue and describe the problem you ran into, not only the solution
you have in mind. The plugin keeps one idea at its center: a table gets a
category, and the category decides how the table looks. Suggestions that fit
that idea have the best chance.

## Translations

Every visible string lives twice in `main.js`, in `TEXTS_DE` and `TEXTS_EN`.
To add a language, copy `TEXTS_EN`, translate the values, and return the new
list from `chooseLanguage`. Keep the keys untouched, the code looks them up.
Pull requests for a new language are welcome.

## Pull requests

For anything larger than a typo, open an issue first so we can agree on the
approach before you spend time on it.

The source is `src/main.js`, plain JavaScript. `npm run build` copies it to
`main.js`, which is what Obsidian loads; there is nothing else to build. The
tests are not part of this repository. Say in the pull request what you
tried, and they will be run for you.

## What must not change

The ids of the ready-made categories (`blue`, `sand` …) and the names of the
colors (`solid-blue`, `yellow` …) are written into people's notes. Renaming
one would leave those tables without their look.

## Code style

Code, comments and commit messages are in English. The user interface is
translated, the source is not.

## License

By contributing you agree that your work is published under the MIT license,
the same as the rest of this repository.
