# Table Categories

Format a table by hand, save its look as a category, and use that category
for other tables. When you change the category later, every table in it
changes too.

The tables stay ordinary Markdown tables. You work in Obsidian's normal
editing view, without writing code.

![A table with a blue header row and header column](screenshots/overview.png)

## Formatting a table

Mark some cells and a small bar appears above the table. Obsidian cannot mark
a single cell, so for one cell you click into it and then on the palette icon
at the corner of the table.

Rest the pointer on a symbol to see its name. The symbols on the left work on
the cells you marked:

- background color and text color
- bold and italic; in most themes header cells are bold anyway, there the bold
  button makes the text normal
- align left, centered or right, always for the whole column
- clear the formatting, which removes the colors, bold and italic
- paint the format of one cell onto others with the brush, in any table of the
  same note

The button next to them shows the category of the table, for example
"Category: Sand". It opens the categories described below.

The eraser at the end turns the whole table back into a plain one. It also
removes the category, the column widths and the alignment. If that was a
mistake, click "Undo" in the line that appears.

![The bar above a table, with the colors open](screenshots/bar.png)

To change the width of a column, put the cursor in the table and drag the edge
of the column. A double-click on the edge makes the width automatic again.

## Categories

Seven categories are ready to use: Blue, Blue with header column, Gray, Green,
Sand, Stripes and Lines only. Click the category button in the bar and pick one.

Below them you can switch the header column, stripes and lines on or off for a
single table. A header column makes the first column look like the header row,
also in rows you add later.

![The categories to choose from](screenshots/categories.png)

To make your own, format a table the way you want it, click the category button,
then "Save as category", and give it a name. The category keeps the colors of
the header row and of the other cells, the header column, the stripes and the
lines. Cells you colored one by one stay as they are in their own table, and so
do column widths, bold and italic text and alignment.

If you change the look of a table that has a category, the bar asks what you
mean. "Apply to all" changes the category and with it every other table that
uses it. "Only here" keeps the change in this one table.

![The question after changing a table that has a category](screenshots/apply-to-all.png)

The ready-made categories can be changed the same way. "Reset category" brings
the original back. If you delete a category of your own, you are first told how
many tables use it. They then look like plain tables.

Categories of your own can be renamed in the settings, see below.

## Using your categories in another vault

Each vault has its own categories. To take yours along, click the category
button and then "Copy" in the last row. Open the other vault and click "Paste"
in the same place. Tables you copy into that vault find their category there.

If a category already exists in the other vault and looks different, you are
asked which one to keep.

## Settings

Under Settings → Table Categories you see every category with the number of
tables that use it, the ready-made ones and your own in two groups. Click the
heading of a group to fold it. The question mark next to "Ready-made categories"
opens a short guide.

![The settings page with the ready-made categories and one of your own](screenshots/settings.png)

- The pencil opens a category below its row: colors of the header row and the
  cells, header column, stripes and lines. Each click changes every table in
  that category at once. "Cancel" brings back the look it had when you opened
  it. Categories of your own can be renamed there too.
- "New category" makes a blue one, and the copy symbol makes a category of your
  own with the same look. Both open right away.
- A ready-made category you have changed is marked "changed". The arrow brings
  back its original look.
- The trash can deletes a category of your own. You are told first how many
  tables use it, and "Undo" brings it back.
- "Copy" and "Paste" at the bottom work like the ones in the bar.

## What is stored in your notes

The plugin writes short comments at the start of a cell:

```
| %%{tc cat:blue}%%Device | Room                      |
| ----------------------- | ------------------------- |
| Lamp                    | %%{tc bg:yellow}%%Kitchen |
```

Obsidian treats them as comments and leaves them out of the reading view. The
plugin also hides them while you edit a cell. Because the comment is part of
the cell, it moves along when you sort the table or move rows and columns.

Bold, italic and alignment are ordinary Markdown and stay without the plugin.
Colors, the header column, stripes, lines, column widths and a header that is
not bold need it.

The category of a table is stored in its header row. If you delete the column
that holds it, the table loses its category.

## Privacy

The plugin makes no network requests. There is no telemetry and no account.

Your categories are stored in `data.json` in the plugin's folder inside your
vault.

To show the look of your tables, the plugin reads the notes you have open, and
a note you export as a PDF.

It also counts how many tables use a category, while its settings are open and
when you change, reset or delete a category at a table. For that it goes
through the notes you have open and all notes in your vault that contain a
table.

The clipboard is used only when you click "Copy" or "Paste". If it holds
anything other than copied categories, the plugin says so and does nothing.

## Language

The plugin is in German if Obsidian is set to German, and in English otherwise.

## Installing

Download `main.js`, `manifest.json` and `styles.css` from the
[latest release](https://github.com/jdaehler/table-categories/releases/latest)
into `<vault>/.obsidian/plugins/table-categories/`, then turn the plugin on
under Settings → Community plugins.

## Requirements

Obsidian 1.12.4 or newer. Works on desktop and mobile.

## Changes

What each version brought is on the
[releases page](https://github.com/jdaehler/table-categories/releases).

## See also

[Explorer Categories](https://github.com/jdaehler/explorer-categories), by the
same author: assign categories to folders and color the file explorer by them.

## License

MIT, see [LICENSE](LICENSE).

Author: ARPMAN

Built with AI assistance.
