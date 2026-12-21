/* Table Categories
 *
 * Plain CommonJS, no build step: this file is the source.
 *
 * Choose cells, format them from a small bar. The bar has two groups, what
 * applies to the chosen cells and what applies to the table. A table can also
 * be given a category, a ready-made look with a name.
 *
 * Where things are stored: as an Obsidian comment at the START of a cell.
 *
 *   | %%{tc cat:blue; stripes:on}%%Device | Room                     |
 *   | ----------------------------------- | ------------------------ |
 *   | Lamp                                | %%{tc bg:yellow}%%Kitchen |
 *
 * The note holds the id of the category only, never what it looks like. That
 * is kept once, in the plugin's data.json, so changing a category changes no
 * note and still every table in it.
 *
 * At the start rather than the end, because that is where nobody's
 * Backspace lands: correcting the last letter of a cell would otherwise
 * take the hidden mark with it.
 *
 * Bold and alignment are ordinary Markdown instead (**text**, :---:), so they
 * survive without this plugin.
 *
 * "tc" keeps these marks apart from other plugins' comments.
 */
'use strict';

const {
  Notice,
  Platform,
  Plugin,
  PluginSettingTab,
  Setting,
  SettingGroup,
  editorEditorField,
  editorInfoField,
  editorLivePreviewField,
  getLanguage,
  setIcon,
} = require('obsidian');
const { Decoration, EditorView, ViewPlugin } = require('@codemirror/view');
const { EditorState } = require('@codemirror/state');

const TEXTS_DE = {
  bar: 'Tabelle formatieren',
  bg: 'Hintergrundfarbe',
  fg: 'Schriftfarbe',
  bold: 'Fett',
  italic: 'Kursiv',
  clearFormat: 'Formatierung löschen',
  noColor: 'Keine Farbe',
  brushHint: 'Format dieser Zelle übertragen',
  brushAsk: 'Klick jetzt auf eine Zelle oder zieh über mehrere.',
  brushDone: 'Format übertragen.',
  brushTheme: 'Diese Farbe kommt vom Theme und lässt sich nicht übertragen.',
  again: 'Noch mal',
  align: 'Ausrichtung der Spalte',
  width: 'Breite ziehen, Doppelklick: automatisch',
  clearAll: 'Formatierung der ganzen Tabelle löschen',
  cleared: 'Formatierung der Tabelle gelöscht.',
  category: 'Kategorie',
  categoryHint: 'Aussehen der ganzen Tabelle',
  noCategory: 'Ohne Kategorie',
  none: 'ohne',
  lost: 'fehlt',
  extras: 'Dazu',
  column: 'Kopfspalte',
  columnHint: 'Erste Spalte wie die Kopfzeile',
  stripes: 'Streifen',
  stripesHint: 'Jede zweite Zeile hinterlegen',
  lines: 'Nur Linien',
  linesHint: 'Nur waagerechte Linien',
  saveAs: 'Als Kategorie speichern',
  name: 'Name der Kategorie',
  save: 'Speichern',
  cancel: 'Abbrechen',
  nameMissing: 'Gib einen Namen ein',
  nameTaken: 'Den Namen gibt es schon',
  differs: (name) => `Weicht jetzt von „${name}“ ab.`,
  forAll: 'Für alle übernehmen',
  onlyHere: 'Nur hier',
  changed: (name, count) =>
    `„${name}“ geändert${count === null ? '' : count === 0 ? ', keine Tabelle folgt' : `, ${count} ${count === 1 ? 'Tabelle folgt' : 'Tabellen folgen'}`}.`,
  undo: 'Zurück',
  done: 'Fertig',
  remove: 'Kategorie löschen',
  removeAsk: (name, count) =>
    `„${name}“ löschen?${count ? ` ${count} ${count === 1 ? 'Tabelle sieht' : 'Tabellen sehen'} dann normal aus.` : ''}`,
  removeYes: 'Löschen',
  removed: (name) => `„${name}“ gelöscht.`,
  reset: 'Kategorie zurücksetzen',
  resetHint: 'Ursprüngliches Aussehen zurückholen',
  take: 'Mitnehmen',
  copy: 'Kopieren',
  copyHint: 'Eigene und geänderte Kategorien kopieren',
  copied: (count) =>
    `${count} ${count === 1 ? 'Kategorie' : 'Kategorien'} kopiert. Öffne jetzt das andere Notizbuch und klick dort auf „Einfügen“.`,
  copyNone: 'Du hast hier noch keine eigenen Kategorien.',
  paste: 'Einfügen',
  pasteHint: 'Kopierte Kategorien in dieses Notizbuch einfügen',
  pasteNone: 'Es sind keine Kategorien kopiert.',
  pasteSame: 'Alle kopierten Kategorien sind schon da.',
  pasteAsk: (names, more) =>
    `${names.map((name) => `„${name}“`).join(', ')}${more ? ` und ${more} weitere` : ''} gibt es hier schon, ${names.length + more === 1 ? 'sieht' : 'sehen'} aber anders aus.`,
  replace: 'Ersetzen',
  keep: 'Behalten',
  pasted: (added, replaced) =>
    `${[added && `${added} eingefügt`, replaced && `${replaced} ersetzt`].filter(Boolean).join(', ') || 'Nichts geändert'}.`,
  clipboardFailed: 'Die Zwischenablage ließ sich nicht erreichen.',
  version: (number) => `Fassung ${number}`,
  startTitle: 'So fängst du an',
  startSteps: [
    'Markiere Zellen einer Tabelle, dann erscheint über ihr die Leiste. Für eine einzelne Zelle klickst du hinein und dann auf das Paletten-Symbol an der Ecke der Tabelle.',
    'Die Symbole links formatieren die markierten Zellen. Fährst du mit dem Zeiger auf ein Symbol, siehst du seinen Namen.',
    'Der Knopf „Kategorie“ wählt das Aussehen der ganzen Tabelle. Änderst du eine Kategorie, folgen alle Tabellen darin.',
    'Eine Kategorie änderst du hier mit dem Stift oder an einer Tabelle mit „Für alle übernehmen“. Bei einer fertigen holt der Rückpfeil ihr ursprüngliches Aussehen zurück.',
    'Eine eigene Kategorie legst du hier mit „Neue Kategorie“ oder dem Kopier-Symbol an, oder an einer Tabelle mit „Kategorie“ → „Als Kategorie speichern“.',
  ],
  help: 'Hilfe',
  close: 'Schließen',
  readyTitle: 'Fertige Kategorien',
  ownTitle: 'Eigene Kategorien',
  changedBadge: 'geändert',
  edit: 'Bearbeiten',
  newCategory: 'Neue Kategorie',
  copyAs: 'Als eigene Kategorie kopieren',
  copyName: (name) => `${name} (Kopie)`,
  editHead: 'Kopfzeile',
  editCells: 'Zellen',
  editOriginal: 'Ursprüngliches Aussehen',
  renamed: (old, name) => `„${old}“ heißt jetzt „${name}“.`,
  inTables: (count) =>
    count === 0 ? 'In keiner Tabelle' : `In ${count} ${count === 1 ? 'Tabelle' : 'Tabellen'}`,
  takeTitle: 'In ein anderes Notizbuch mitnehmen',
  takeHint:
    'Kopiert deine eigenen und geänderten Kategorien. Im anderen Notizbuch klickst du dann auf „Einfügen“, hier oder an einer Tabelle.',
  unreadable:
    'Die Datei mit deinen Tabellen-Kategorien ist beschädigt. Damit nichts verloren geht, wird nichts gespeichert.',
  notSaved: 'Die Tabellen-Kategorien konnten nicht gespeichert werden.',
  yellow: 'Gelb',
  green: 'Grün',
  blue: 'Blau',
  red: 'Rot',
  orange: 'Orange',
  purple: 'Violett',
  gray: 'Grau',
  'solid-blue': 'Kräftiges Blau',
  'solid-navy': 'Dunkelblau',
  'solid-green': 'Dunkelgrün',
  'solid-sand': 'Sand',
  'solid-silver': 'Hellgrau',
  'solid-purple': 'Kräftiges Violett',
  'solid-graphite': 'Dunkelgrau',
  categories: {
    blue: 'Blau',
    'blue-column': 'Blau mit Kopfspalte',
    gray: 'Grau',
    green: 'Grün',
    sand: 'Sand',
    stripes: 'Streifen',
    lines: 'Nur Linien',
  },
};
const TEXTS_EN = {
  bar: 'Format table',
  bg: 'Background color',
  fg: 'Text color',
  bold: 'Bold',
  italic: 'Italic',
  clearFormat: 'Clear formatting',
  noColor: 'No color',
  brushHint: 'Paint the format of this cell onto others',
  brushAsk: 'Now click a cell, or drag across several.',
  brushDone: 'Format painted.',
  brushTheme: 'This color comes from the theme and cannot be painted.',
  again: 'Once more',
  align: 'Column alignment',
  width: 'Drag to change the width, double-click: automatic',
  clearAll: 'Clear the formatting of the whole table',
  cleared: 'Formatting of the table cleared.',
  category: 'Category',
  categoryHint: 'Look of the whole table',
  noCategory: 'No category',
  none: 'none',
  lost: 'missing',
  extras: 'Plus',
  column: 'Header column',
  columnHint: 'First column like the header row',
  stripes: 'Stripes',
  stripesHint: 'Shade every other row',
  lines: 'Lines only',
  linesHint: 'Horizontal lines only',
  saveAs: 'Save as category',
  name: 'Name of the category',
  save: 'Save',
  cancel: 'Cancel',
  nameMissing: 'Enter a name',
  nameTaken: 'This name is taken',
  differs: (name) => `Now differs from “${name}”.`,
  forAll: 'Apply to all',
  onlyHere: 'Only here',
  changed: (name, count) =>
    `“${name}” changed${count === null ? '' : count === 0 ? ', no table follows' : `, ${count} ${count === 1 ? 'table follows' : 'tables follow'}`}.`,
  undo: 'Undo',
  done: 'Done',
  remove: 'Delete category',
  removeAsk: (name, count) =>
    `Delete “${name}”?${count ? ` ${count} ${count === 1 ? 'table' : 'tables'} will look plain.` : ''}`,
  removeYes: 'Delete',
  removed: (name) => `“${name}” deleted.`,
  reset: 'Reset category',
  resetHint: 'Bring back the original look',
  take: 'Take along',
  copy: 'Copy',
  copyHint: 'Copy your own and changed categories',
  copied: (count) =>
    `${count} ${count === 1 ? 'category' : 'categories'} copied. Now open the other vault and click “Paste” there.`,
  copyNone: 'You have no categories of your own here yet.',
  paste: 'Paste',
  pasteHint: 'Paste copied categories into this vault',
  pasteNone: 'There are no copied categories.',
  pasteSame: 'All copied categories are already here.',
  pasteAsk: (names, more) =>
    `${names.map((name) => `“${name}”`).join(', ')}${more ? ` and ${more} more` : ''} already ${names.length + more === 1 ? 'exists here but looks' : 'exist here but look'} different.`,
  replace: 'Replace',
  keep: 'Keep',
  pasted: (added, replaced) =>
    `${[added && `${added} pasted`, replaced && `${replaced} replaced`].filter(Boolean).join(', ') || 'Nothing changed'}.`,
  clipboardFailed: 'The clipboard could not be reached.',
  version: (number) => `Version ${number}`,
  startTitle: 'Getting started',
  startSteps: [
    'Mark some cells of a table and the bar appears above it. For a single cell, click into it and then on the palette icon at the corner of the table.',
    'The symbols on the left format the marked cells. Rest the pointer on a symbol to see its name.',
    'The “Category” button sets the look of the whole table. Change a category and every table in it follows.',
    'Change a category here with the pencil, or at a table with “Apply to all”. For a ready-made one, the arrow brings back its original look.',
    'Create a category of your own here with “New category” or the copy symbol, or at a table with “Category” → “Save as category”.',
  ],
  help: 'Help',
  close: 'Close',
  readyTitle: 'Ready-made categories',
  ownTitle: 'Your own categories',
  changedBadge: 'changed',
  edit: 'Edit',
  newCategory: 'New category',
  copyAs: 'Copy as your own category',
  copyName: (name) => `${name} (copy)`,
  editHead: 'Header row',
  editCells: 'Cells',
  editOriginal: 'Original look',
  renamed: (old, name) => `“${old}” is now called “${name}”.`,
  inTables: (count) =>
    count === 0 ? 'In no table' : `In ${count} ${count === 1 ? 'table' : 'tables'}`,
  takeTitle: 'Take them to another vault',
  takeHint:
    'Copies your own and changed categories. In the other vault, click “Paste”, here or at a table.',
  unreadable:
    'The file with your table categories is damaged. Nothing is saved, so that nothing gets lost.',
  notSaved: 'The table categories could not be saved.',
  yellow: 'Yellow',
  green: 'Green',
  blue: 'Blue',
  red: 'Red',
  orange: 'Orange',
  purple: 'Purple',
  gray: 'Gray',
  'solid-blue': 'Strong blue',
  'solid-navy': 'Dark blue',
  'solid-green': 'Dark green',
  'solid-sand': 'Sand',
  'solid-silver': 'Light gray',
  'solid-purple': 'Strong purple',
  'solid-graphite': 'Dark gray',
  categories: {
    blue: 'Blue',
    'blue-column': 'Blue with header column',
    gray: 'Gray',
    green: 'Green',
    sand: 'Sand',
    stripes: 'Stripes',
    lines: 'Lines only',
  },
};

/* Names, not colour values: the colours themselves are in styles.css. The soft
   ones have a shade each for light and dark, so a table stays readable when the
   theme changes. The solid ones are the same in both and bring the colour of
   their text along. */
const SOFT = ['yellow', 'green', 'blue', 'red', 'purple', 'gray'];
const SOLID = [
  'solid-blue',
  'solid-navy',
  'solid-green',
  'solid-sand',
  'solid-silver',
  'solid-purple',
  'solid-graphite',
];
const COLORS = {
  bg: [...SOFT, ...SOLID],
  fg: ['red', 'green', 'blue', 'orange', 'purple', 'gray'],
};

/* The colours a category can hold, and the cells they are for. A table says the
   same by having all of these cells in one colour. */
const AREAS = {
  head: { kind: 'bg', has: ({ row }) => row === 0 },
  headText: { kind: 'fg', has: ({ row }) => row === 0 },
  body: { kind: 'bg', has: ({ row, col }, column) => row > 0 && !(column && col === 0) },
  bodyText: { kind: 'fg', has: ({ row, col }, column) => row > 0 && !(column && col === 0) },
};

/* The ready-made categories. The id is what notes refer to: it is the same in
   every vault and must never change. "none" is a plain area, whatever the theme
   has for it. An area left out stays as the theme has it. */
const CATEGORIES = [
  { id: 'blue', head: 'solid-blue' },
  { id: 'blue-column', head: 'solid-blue', column: true },
  { id: 'gray', head: 'solid-silver' },
  { id: 'green', head: 'solid-green' },
  { id: 'sand', head: 'solid-sand' },
  { id: 'stripes', head: 'solid-graphite', stripes: true },
  { id: 'lines', head: 'none', lines: true },
].map((category) => ({ ...category, body: 'none' }));

/* What a category brings along and a single table can still turn on or off,
   with the rule that says so: "col1:head", "stripes:on", "lines:off". */
const SWITCHES = {
  column: { key: 'col1', on: 'head' },
  stripes: { key: 'stripes', on: 'on' },
  lines: { key: 'lines', on: 'on' },
};

/* Rules about the table as a whole, as opposed to the cell they stand in. */
const TABLE_KEYS = ['cat', ...Object.values(SWITCHES).map(({ key }) => key)];

/* Everything a category is made of, apart from its id and name. */
const LOOK_KEYS = [...Object.keys(AREAS), ...Object.keys(SWITCHES)];

function chooseLanguage() {
  try {
    return String(getLanguage() || '').toLowerCase().split('-')[0] === 'de'
      ? TEXTS_DE
      : TEXTS_EN;
  } catch (e) {
    return TEXTS_EN;
  }
}

const TEXTS = chooseLanguage();

/* ------------------------------------------------------------------ */
/* The categories: the ready-made ones and those from data.json         */
/* ------------------------------------------------------------------ */

let categories = CATEGORIES;

/* What data.json holds may come from another device or another version. Only
   what is understood is used here; the file itself keeps the rest. */
function readEntry(entry) {
  const category = { id: entry.id };
  if (typeof entry.name === 'string' && entry.name) category.name = entry.name;
  for (const [key, { kind }] of Object.entries(AREAS)) {
    if (entry[key] === 'none' || COLORS[kind].includes(entry[key])) category[key] = entry[key];
  }
  for (const key of Object.keys(SWITCHES)) if (entry[key] === true) category[key] = true;
  return category;
}

/* An entry with the id of a ready-made category is that one, changed. */
function useCategories(entries) {
  const stored = new Map(
    entries
      .filter((entry) => entry && typeof entry.id === 'string' && entry.id)
      .map((entry) => [entry.id, readEntry(entry)])
  );
  const readyMade = CATEGORIES.map((category) =>
    stored.has(category.id) ? { ...stored.get(category.id), changed: true } : category
  );
  const ids = CATEGORIES.map(({ id }) => id);
  const own = [...stored.values()].filter(({ id }) => !ids.includes(id));
  categories = [...readyMade, ...own.map((category) => ({ ...category, own: true }))];
}

function nameOf({ id, name }) {
  return name || TEXTS.categories[id] || id;
}

/* Why a name cannot be used, or an empty text. "id" is the category being
   renamed, which may keep its own name. */
function nameProblem(name, id) {
  if (!name) return TEXTS.nameMissing;
  const same = (category) =>
    category.id !== id && nameOf(category).toLowerCase() === name.toLowerCase();
  return categories.some(same) ? TEXTS.nameTaken : '';
}

/* A name no other category has yet: "New category", "New category 2" … */
function freeName(base) {
  let name = base;
  for (let n = 2; nameProblem(name, null); n++) name = `${base} ${n}`;
  return name;
}

/* Starts with the name, so that the note can be read without the plugin. The
   end keeps two vaults from using one id for different categories. */
function newId(name) {
  const plain = name
    .toLowerCase()
    .replace(/[äöüß]/g, (letter) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[letter])
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 20)
    .replace(/^-+|-+$/g, '');
  const end = Math.random().toString(36).slice(2, 7).padEnd(5, '0');
  return plain ? `${plain}-${end}` : end;
}

/* The look of a table or category, ready for data.json. */
function pickLook(look) {
  return Object.fromEntries(LOOK_KEYS.filter((key) => look[key]).map((key) => [key, look[key]]));
}

/* The entry for data.json after a change to the look of a category. Its own
   name comes along, a ready-made one is known by its id. */
function editEntry(category, patch) {
  const look = pickLook({ ...category, ...patch });
  return { id: category.id, ...(category.own && category.name ? { name: category.name } : {}), ...look };
}

/* The new list with this entry in it, in its old place if it had one. */
function putEntry(entries, entry) {
  const at = entries.findIndex((old) => old && old.id === entry.id);
  return at < 0 ? [...entries, entry] : entries.map((old, n) => (n === at ? entry : old));
}

function dropEntry(entries, id) {
  return entries.filter((entry) => !entry || entry.id !== id);
}

/* Taking categories along to another vault, as text on the clipboard: another
   vault is another window, and the clipboard is all the two share. The ids stay
   as they are, or tables brought along would not find their category. */
const CLIP_ID = 'table-categories';

/* What makes this vault's list its own: new categories and changed ones. */
function ownCategories() {
  return categories.filter(({ own, changed }) => own || changed);
}

function writeClip(list) {
  const entries = list.map(({ id, name, ...look }) => ({
    id,
    ...(name ? { name } : {}),
    ...pickLook(look),
  }));
  return JSON.stringify({ plugin: CLIP_ID, version: 1, categories: entries }, null, 2);
}

/* The categories in a text from the clipboard, which can hold anything. */
function readClip(text) {
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return [];
  }
  if (!data || data.plugin !== CLIP_ID || !Array.isArray(data.categories)) return [];
  const found = new Map();
  for (const raw of data.categories) {
    if (!raw || typeof raw.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(raw.id)) continue;
    const entry = readEntry(raw);
    if (entry.name || TEXTS.categories[entry.id]) found.set(entry.id, entry);
  }
  return [...found.values()];
}

/* Which of them are new here, and which are here with another look. A new one
   whose name is taken by a different category gets a number. */
function sortClip(list) {
  const fresh = [];
  const other = [];
  for (const entry of list) {
    const here = categories.find(({ id }) => id === entry.id);
    if (here) {
      if (!sameLook(here, entry)) other.push(entry);
      continue;
    }
    const taken = [...categories, ...fresh].map((one) => nameOf(one).toLowerCase());
    let { name } = entry;
    for (let n = 2; taken.includes(name.toLowerCase()); n++) name = `${entry.name} ${n}`;
    fresh.push({ ...entry, name });
  }
  return { fresh, other };
}

/* ------------------------------------------------------------------ */
/* Marks inside a cell. Text in, text out -- testable without Obsidian */
/* ------------------------------------------------------------------ */

const MARK_RE = /%%\{tc ([^{}%|\n]*)\}%%/g;

/* Every mark in a text with its position. */
function findMarks(text) {
  const marks = [];
  for (const hit of text.matchAll(MARK_RE)) {
    marks.push({ from: hit.index, to: hit.index + hit[0].length, body: hit[1] });
  }
  return marks;
}

/* "bg:yellow; col1:head" -> { bg: 'yellow', col1: 'head' }. Two marks in
   one cell are read as one; pasting can bring in a second. */
function readRules(text) {
  const rules = {};
  for (const mark of findMarks(text)) {
    for (const part of mark.body.split(';')) {
      const cut = part.indexOf(':');
      if (cut < 1) continue;
      const key = part.slice(0, cut).trim();
      const value = part.slice(cut + 1).trim();
      if (key && value) rules[key] = value;
    }
  }
  return rules;
}

function writeMark(rules) {
  const parts = Object.keys(rules).map((key) => `${key}:${rules[key]}`);
  return parts.length ? `%%{tc ${parts.join('; ')}}%%` : '';
}

/* The edits that change rules in a cell. A value of null drops the rule.
   Only the mark is touched, never the cell's own text, so a cursor in
   the cell stays where it is. */
function ruleEdits(text, patch) {
  const rules = readRules(text);
  for (const key of Object.keys(patch)) {
    if (patch[key] === null) delete rules[key];
    else rules[key] = patch[key];
  }

  const fresh = writeMark(rules);
  const marks = findMarks(text);
  const edits = [];
  const first = marks.length && marks[0].from === 0 ? marks.shift() : null;
  if (first) {
    if (text.slice(first.from, first.to) !== fresh) {
      edits.push({ from: first.from, to: first.to, insert: fresh });
    }
  } else if (fresh) {
    edits.push({ from: 0, to: 0, insert: fresh });
  }
  for (const mark of marks) edits.push({ from: mark.from, to: mark.to, insert: '' });
  return edits;
}

/* Puts a mark that slipped into the text back to the start of its cell.
   Asterisks set around the mark instead of the word leave an empty pair
   behind ("*mark*Word"), which is dropped here. */
function settle(text) {
  const marks = findMarks(text);
  if (!marks.length || marks[0].from === 0) return text;
  const before = text.slice(0, marks[0].from);
  const rest = text.slice(marks[0].to).replace(MARK_RE, '');

  const [signs, sign] = /([*_~=])\1*$/.exec(before) || ['', ''];
  let drop = 0;
  if (sign) {
    const open = rest.length - rest.replace(new RegExp(`^[${sign}]+`), '').length;
    const close =
      open === rest.length ? 0 : rest.length - rest.replace(new RegExp(`[${sign}]+$`), '').length;
    const surplus = signs.length + open - close;
    if (surplus > 0 && surplus % 2 === 0 && surplus / 2 <= Math.min(signs.length, open)) {
      drop = surplus / 2;
    }
  }
  return writeMark(readRules(text)) + before.slice(0, before.length - drop) + rest.slice(drop);
}

/* ------------------------------------------------------------------ */
/* Bold and italic. Plain Markdown around the text, behind the mark    */
/* ------------------------------------------------------------------ */

/* The second one is for a text that has the first one in it: "3*4". */
const SIGNS = { bold: ['**', '__'], italic: ['*', '_'] };

/* Where the visible text of a cell begins: after a mark at its start. */
function textStart(text) {
  const first = findMarks(text)[0];
  if (!first || first.from !== 0) return 0;
  return first.to + (/^\s*/.exec(text.slice(first.to))[0].length);
}

/* Whether a sign in front of a text and the same one behind it belong together.
   In "**a** and **b**" they do not, the first pair ends before. */
function isPair(sign, inner) {
  const rest = inner.replace(/\\./g, '').replace(/\s(?:\*+|_+)(?=\s)/g, ' ');
  if (sign.length === 2) return !rest.includes(sign);
  const double = sign[0] === '*' ? /\*\*(?=\S)(.*?\S)\*\*/g : /__(?=\S)(.*?\S)__/g;
  return !(sign.length === 1 ? rest.replace(double, '$1') : rest).includes(sign[0]);
}

/* The edits that take the signs around a whole text away, for bold and for
   italic. No edits: the text is not bold, or not from end to end. */
function readSigns(text) {
  const signs = { bold: [], italic: [] };
  let from = textStart(text);
  let to = text.length;
  for (;;) {
    const hit = /^(\*{1,3}|_{1,3})(?=\S)(.*[^\s\\])\1$/.exec(text.slice(from, to));
    if (!hit || !isPair(hit[1], hit[2])) return signs;
    /* "***a***" is both. Italic takes the outer sign, bold the two inside. */
    for (const [kind, size] of [['italic', 1], ['bold', 2]]) {
      if (hit[1].length !== size && hit[1].length !== 3) continue;
      signs[kind].push(
        { from, to: from + size, insert: '' },
        { from: to - size, to, insert: '' }
      );
      from += size;
      to -= size;
    }
  }
}

/* Takes the signs around single words out. Only asterisks: that is what
   Obsidian writes, and an underscore may be part of a link. In "20*30*5" they
   are part of the text. */
function dropSigns(plain, kind) {
  const inside =
    kind === 'bold'
      ? /(\\.|`[^`]*`)|\*\*(?=\S)(.*?[^\s\\])\*\*/g
      : /(\\.|`[^`]*`|\*\*|\d\*(?=\d))|\*(?=[^\s*])([^*]*[^\s*\\])\*/g;
  return plain.replace(inside, (_, keep, inner) => keep || inner);
}

/* "holdCursor" marks an insertion the cursor must stay in front of, so that
   somebody typing on at the end of the text keeps typing bold or italic. */
function signEdits(text, kind, on) {
  const signs = readSigns(text)[kind];
  if (!on) return signs;
  const start = textStart(text);
  const plain = text.slice(start);
  if (!plain || signs.length) return [];
  const bare = dropSigns(plain, kind);
  const sign = SIGNS[kind].find((one) => readSigns(one + bare + one)[kind].length);
  if (!sign) return [];
  if (bare !== plain) return [{ from: start, to: text.length, insert: sign + bare + sign }];
  return [
    { from: start, to: start, insert: sign },
    { from: text.length, to: text.length, insert: sign, holdCursor: true },
  ];
}

/* Nothing bold or italic left, not even a single word. */
function plainEdits(text) {
  const start = textStart(text);
  const signs = readSigns(text);
  const edits = [...signs.italic, ...signs.bold];
  const whole = applyChanges(text, edits).slice(start);
  const bare = dropSigns(dropSigns(whole, 'bold'), 'italic');
  return bare === whole ? edits : [{ from: start, to: text.length, insert: bare }];
}

/* In most themes the header is bold by itself ("byItself"). Markdown cannot
   take that away, so a rule does: "bold:off". It means nothing in the body. */
function looks(text, kind, byItself) {
  if (readSigns(text)[kind].length) return true;
  return kind === 'bold' && !!byItself && readRules(text).bold !== 'off';
}

/* Does one thing after the other to a text. The edits stay small where they can,
   or the cursor would jump. Where they get in each other's way, the text is
   written anew as a whole. */
function chainEdits(text, steps) {
  const edits = steps.flatMap((step) => step(text));
  const insert = steps.reduce((now, step) => applyChanges(now, step(now)), text);
  if (applyChanges(text, edits) === insert) return edits;
  return [{ from: 0, to: text.length, insert }];
}

/* Rules, bold and italic of a cell in one go. What is null stays as it is. */
function formatEdits(text, patch, { bold = null, italic = null }, byItself) {
  const steps = [];
  if (bold === null) {
    steps.push((now) => ruleEdits(now, patch));
  } else {
    const off = !bold && byItself && text.slice(textStart(text));
    steps.push((now) => ruleEdits(now, { ...patch, bold: off ? 'off' : null }));
    steps.push((now) => signEdits(now, 'bold', bold && !byItself));
  }
  if (italic !== null) steps.push((now) => signEdits(now, 'italic', italic));
  return chainEdits(text, steps);
}

/* ------------------------------------------------------------------ */
/* Finding tables in the note's text                                   */
/* ------------------------------------------------------------------ */

/* The cells of one table line, as the range of their trimmed content. */
function splitRow(line) {
  const edges = [];
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\') i++;
    else if (line[i] === '|') edges.push(i);
  }
  if (!edges.length) return [];
  if (line.slice(0, edges[0]).trim()) edges.unshift(-1);
  if (line.slice(edges[edges.length - 1] + 1).trim()) edges.push(line.length);

  const cells = [];
  for (let k = 0; k + 1 < edges.length; k++) {
    const start = edges[k] + 1;
    const end = edges[k + 1];
    const raw = line.slice(start, end);
    if (!raw.trim()) {
      /* Empty cell: one space in, so a mark does not stick to the pipe. */
      const at = Math.min(start + 1, end);
      cells.push({ from: at, to: at });
    } else {
      cells.push({
        from: start + (raw.length - raw.trimStart().length),
        to: end - (raw.length - raw.trimEnd().length),
      });
    }
  }
  return cells;
}

const SEPARATOR_RE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

/* The table whose header is line "start" (0-based), or null. The rule for
   where it ends is Obsidian's own, read in its 1.15.1 code: a line without
   a pipe ends it, and so does a switch between lines with and without a
   leading pipe. */
function parseTableAt(getLine, count, start) {
  if (start < 0 || start + 1 >= count) return null;
  const header = getLine(start);
  const separator = getLine(start + 1);
  if (!header.includes('|') || !separator.includes('|')) return null;
  if (!SEPARATOR_RE.test(separator)) return null;

  const leading = header[0] === '|';
  const rows = [{ line: start, cells: splitRow(header) }];
  let n = start + 2;
  for (; n < count; n++) {
    const line = getLine(n);
    if (!line.includes('|') || (line[0] === '|') !== leading) break;
    rows.push({ line: n, cells: splitRow(line) });
  }
  return { start, end: n - 1, rows };
}

/* All tables between two lines, in order. Skips code blocks. */
function findTables(getLine, count, from, to) {
  const found = [];
  let fence = null;
  for (let n = from; n <= to && n < count; n++) {
    const mark = /^\s*(```+|~~~+)/.exec(getLine(n));
    if (mark) {
      if (!fence) fence = mark[1][0];
      else if (fence === mark[1][0]) fence = null;
      continue;
    }
    if (fence) continue;
    const table = parseTableAt(getLine, count, n);
    if (table) {
      found.push(table);
      n = table.end;
    }
  }
  return found;
}

function cellText(getLine, table, row, col) {
  const entry = table.rows[row];
  const cell = entry && entry.cells[col];
  return cell ? getLine(entry.line).slice(cell.from, cell.to) : '';
}

/* Is this what the table looks like once drawn? Only letters and digits
   count, and only that the drawn ones occur in the text in this order: the
   text also has the signs, link targets and tags that are not drawn. */
function isDrawnAs(getLine, table, drawn) {
  const letters = (text) => text.toLowerCase().match(/[\p{L}\p{N}]/gu) || [];
  if (drawn.length !== table.rows.length) return false;
  if (drawn[0].length !== table.rows[0].cells.length) return false;
  return drawn.every((cells, row) =>
    cells.every((text, col) => {
      const source = letters(cellText(getLine, table, row, col).replace(MARK_RE, ''));
      let at = -1;
      return letters(text).every((letter) => (at = source.indexOf(letter, at + 1)) >= 0);
    })
  );
}

/* The text of a drawn cell, without what Obsidian puts there in its own
   characters: formulas, the numbers of footnotes, embedded notes. */
function drawnText(cellEl) {
  const copy = cellEl.cloneNode(true);
  copy.querySelectorAll('.math, .footnote-ref, .internal-embed').forEach((el) => el.remove());
  return copy.textContent;
}

/* Finds the table in the note for each one drawn, given as rows of texts, or
   null. Counting alone will not do: a note also has tables this plugin does
   not handle, in quotes or written in HTML, and some that are not drawn. */
function pairTables(getLine, tables, drawn) {
  let next = 0;
  return drawn.map((one) => {
    const at = tables.findIndex((table, n) => n >= next && isDrawnAs(getLine, table, one));
    if (at < 0) return null;
    next = at + 1;
    return tables[at];
  });
}

/* Every cell with its rules. */
function readCells(getLine, table) {
  return allCells(table).map(({ row, col }) => ({
    row,
    col,
    rules: readRules(cellText(getLine, table, row, col)),
  }));
}

/* Looked for in every cell, not just the first: move the first column or
   the header row and the mark travels along with its cell. The first one
   found counts, a duplicated column brings a second. */
function tableRules(cells) {
  const found = {};
  for (const { rules } of cells) {
    for (const key of TABLE_KEYS) {
      if (rules[key] && !(key in found)) found[key] = rules[key];
    }
  }
  return found;
}

/* What the table as a whole looks like: what its category says, and over that
   what the table says itself. "own" holds the colours from its cells. */
function tableLook(getLine, table) {
  const cells = readCells(getLine, table);
  const rules = tableRules(cells);
  const category = categories.find(({ id }) => id === rules.cat) || null;
  const usual = category || {};
  const look = { category, lost: !!rules.cat && !category, own: {}, widths: columnWidths(cells) };
  for (const [name, { key, on }] of Object.entries(SWITCHES)) {
    look[name] = rules[key] ? rules[key] === on : !!usual[name];
  }
  for (const [name, { kind, has }] of Object.entries(AREAS)) {
    const there = cells.filter((cell) => has(cell, look.column));
    const color = common(there.map((cell) => cell.rules[kind] || null));
    look.own[name] = COLORS[kind].includes(color) ? color : null;
  }
  for (const area of ['head', 'body']) {
    const text = `${area}Text`;
    look[area] = look.own[area] || usual[area] || null;
    /* A new colour brings its own text colour. */
    look[text] = look.own[text] || (!look.own[area] && usual[text]) || null;
  }
  return look;
}

/* The width of a column in pixels, for those that have one. It stands in the
   header cell and is looked for in the whole column, so it survives when the
   header row is moved. Not part of a category: every table has other texts. */
function columnWidths(cells) {
  const widths = {};
  for (const { col, rules } of cells) {
    if (!(col in widths) && /^\d{2,4}$/.test(rules.w || '')) widths[col] = Number(rules.w);
  }
  return widths;
}

function sameLook(a, b) {
  return LOOK_KEYS.every((key) => (a[key] || null) === (b[key] || null));
}

/* The note's lines as they will be once these edits are in. */
function withEdits(getLine, edits) {
  return (n) =>
    applyChanges(
      getLine(n),
      edits.filter(({ line }) => line === n)
    );
}

/* ------------------------------------------------------------------ */
/* What the buttons do. Each returns edits as positions within a line  */
/* ------------------------------------------------------------------ */

function cellEdits(getLine, table, targets, makeEdits) {
  const edits = [];
  for (const { row, col } of targets) {
    const entry = table.rows[row];
    const cell = entry && entry.cells[col];
    if (!cell) continue;
    const text = cellText(getLine, table, row, col);
    const sound = settle(text);
    let changes = makeEdits(sound);
    if (sound !== text) {
      /* A damaged cell is written anew, repaired and changed in one go. */
      changes = [{ from: 0, to: text.length, insert: applyChanges(sound, changes) }];
    }
    for (const edit of changes) {
      edits.push({
        ...edit,
        line: entry.line,
        from: cell.from + edit.from,
        to: cell.from + edit.to,
      });
    }
  }
  return edits;
}

/* All changes are given as positions in the old text. Sorting is stable, so
   two changes at the same place keep their order. */
function applyChanges(text, changes) {
  let out = '';
  let at = 0;
  for (const change of [...changes].sort((a, b) => a.from - b.from)) {
    out += text.slice(at, change.from) + change.insert;
    at = Math.max(at, change.to);
  }
  return out + text.slice(at);
}

function allCells(table) {
  return table.rows.flatMap((entry, row) => entry.cells.map((_, col) => ({ row, col })));
}

function common(values) {
  return values.length && values.every((value) => value === values[0]) ? values[0] : null;
}

/* What all chosen cells have in common, or null when they differ. */
function commonRule(getLine, table, targets, key) {
  return common(
    targets.map(({ row, col }) => readRules(cellText(getLine, table, row, col))[key] || null)
  );
}

/* Empty cells have nothing to make bold and do not count either way. "heavy"
   says that the theme has the header bold. */
function allStyled(getLine, table, targets, kind, heavy) {
  const { column } = tableLook(getLine, table);
  const filled = targets
    .map((at) => ({
      text: settle(cellText(getLine, table, at.row, at.col)),
      byItself: heavy && isHead(at, column),
    }))
    .filter(({ text }) => text.slice(textStart(text)));
  return filled.length > 0 && filled.every(({ text, byItself }) => looks(text, kind, byItself));
}

function setColor(kind, name) {
  return (getLine, table, targets) =>
    cellEdits(getLine, table, targets, (text) => ruleEdits(text, { [kind]: name }));
}

/* Back to what the cell looks like without anything of its own. Its width and
   what it says about the table stay. */
function clearFormat(getLine, table, targets) {
  return cellEdits(getLine, table, targets, (text) =>
    chainEdits(text, [
      (now) => ruleEdits(now, { bg: null, fg: null, bold: null }),
      (now) => plainEdits(now),
    ])
  );
}

function toggleStyle(kind) {
  return (getLine, table, targets, heavy) => {
    const on = !allStyled(getLine, table, targets, kind, heavy);
    const { column } = tableLook(getLine, table);
    return targets.flatMap((at) =>
      cellEdits(getLine, table, [at], (text) =>
        formatEdits(text, {}, { [kind]: on }, heavy && isHead(at, column))
      )
    );
  };
}

/* What a cell looks like, for painting it onto others. A cell without a colour
   of its own has the one its category gives to the header or the body. "themed"
   is a header cell whose colour only the theme knows. */
function cellFormat(getLine, table, { row, col }, heavy) {
  const look = tableLook(getLine, table);
  const text = settle(cellText(getLine, table, row, col));
  const rules = readRules(text);
  const head = isHead({ row, col }, look.column);
  const area = head ? 'head' : 'body';
  const known = (kind, name) => (COLORS[kind].includes(name) ? name : null);
  const own = known('bg', rules.bg);
  const filled = !!text.slice(textStart(text));
  return {
    bg: own || known('bg', look[area]),
    fg: known('fg', rules.fg) || (own ? null : known('fg', look[`${area}Text`])),
    bold: filled ? looks(text, 'bold', head && heavy) : null,
    italic: filled ? looks(text, 'italic') : null,
    heavy,
    head,
    themed: head && !own && !look[area],
  };
}

function isHead({ row, col }, column) {
  return row === 0 || (!!column && col === 0);
}

/* Paints a format onto cells. What their category gives them anyway is not
   written down, so they keep following it. Header cells are bold without
   asterisks ("heavy"), a cell of the body needs them to look the same. */
function useFormat({ bg, fg, bold, italic, heavy }) {
  return (getLine, table, targets) => {
    const { category, column } = tableLook(getLine, table);
    const usual = category || {};
    return targets.flatMap((at) => {
      const toHead = isHead(at, column);
      const area = toHead ? 'head' : 'body';
      const same = bg === (usual[area] || null);
      const patch = {
        bg: same ? null : bg,
        fg: same && fg === (usual[`${area}Text`] || null) ? null : fg,
      };
      return cellEdits(getLine, table, [at], (text) =>
        formatEdits(text, patch, { bold, italic }, heavy && toHead)
      );
    });
  };
}

/* Puts cells back to an earlier text, except those changed again since. */
function restoreCells(cells, before, after) {
  return (getLine, table) =>
    cells.flatMap(({ row, col }, n) => {
      const text = cellText(getLine, table, row, col);
      if (text !== after[n] || text === before[n]) return [];
      const { line, cells: own } = table.rows[row];
      return [{ line, from: own[col].from, to: own[col].to, insert: before[n] }];
    });
}

/* The way back from "clearAll", worked out before it runs. Like above, what
   was changed again since stays as it is. */
function restoreTable(getLine, table) {
  const cells = allCells(table);
  const texts = cells.map(({ row, col }) => cellText(getLine, table, row, col));
  const bare = texts.map((text) =>
    applyChanges(settle(text), clearCell(settle(text)))
  );
  const sides = table.rows[0].cells.map((_, col) => readAlign(getLine, table, col));
  return (getLineNow, now) => {
    const sameColumns = now.rows[0].cells.length === sides.length;
    const turned = sides.flatMap((side, col) =>
      sameColumns && side !== 'left' && readAlign(getLineNow, now, col) === 'left'
        ? setAlign(getLineNow, now, [col], side)
        : []
    );
    return [...restoreCells(cells, texts, bare)(getLineNow, now), ...turned];
  };
}

/* Rules about the table go into its first cell and out of every other one.
   "more" can add changes for each cell. */
function setTableRules(getLine, table, patch, more = () => ({})) {
  const cells = readCells(getLine, table);
  const rules = { ...tableRules(cells), ...patch };
  const here = Object.fromEntries(TABLE_KEYS.map((key) => [key, rules[key] || null]));
  const gone = Object.fromEntries(TABLE_KEYS.map((key) => [key, null]));
  return cells.flatMap((cell, n) => {
    const marked = TABLE_KEYS.some((key) => cell.rules[key]);
    const change = { ...more(cell), ...(n === 0 ? here : marked ? gone : {}) };
    if (!Object.keys(change).length) return [];
    return cellEdits(getLine, table, [cell], (text) => ruleEdits(text, change));
  });
}

/* Nothing is written down when the table ends up the way its category has it
   anyway. That way it keeps following the category. */
function toggleSwitch(name) {
  const { key, on } = SWITCHES[name];
  return (getLine, table) => {
    const look = tableLook(getLine, table);
    const want = !look[name];
    const usual = !!(look.category && look.category[name]);
    return setTableRules(getLine, table, { [key]: want === usual ? null : want ? on : 'off' });
  };
}

/* A category decides about the whole table, so what was switched on or off
   before is gone, and so is a colour of the whole header row or the whole body.
   Colours of single cells stay. */
function setCategory(id) {
  return (getLine, table) => {
    const look = tableLook(getLine, table);
    if (!id && !look.category && !look.lost) return [];
    const patch = Object.fromEntries(TABLE_KEYS.map((key) => [key, null]));
    return setTableRules(getLine, table, { ...patch, cat: id }, (cell) => {
      const areas = Object.entries(AREAS).filter(
        ([name, { has }]) => look.own[name] && has(cell, look.column)
      );
      return Object.fromEntries(areas.map(([, { kind }]) => [kind, null]));
    });
  };
}

/* "patch" has the new width for some columns, null for automatic. */
function setWidths(patch) {
  return (getLine, table) =>
    readCells(getLine, table).flatMap((cell) => {
      if (!(cell.col in patch)) return [];
      const width = cell.row === 0 ? patch[cell.col] : null;
      const w = width === null ? null : String(width);
      if ((cell.rules.w || null) === w) return [];
      return cellEdits(getLine, table, [cell], (text) => ruleEdits(text, { w }));
    });
}

/* The line of dashes below the header holds the alignment. */
function readAlign(getLine, table, col) {
  const line = getLine(table.start + 1);
  const cell = splitRow(line)[col];
  const dashes = cell ? line.slice(cell.from, cell.to) : '';
  if (!dashes.endsWith(':')) return 'left';
  return dashes.startsWith(':') ? 'center' : 'right';
}

/* Left, centre, right and round again. The first chosen column decides. */
function nextAlign(getLine, table, targets) {
  const order = ['left', 'center', 'right'];
  const now = readAlign(getLine, table, targets.length ? targets[0].col : 0);
  return order[(order.indexOf(now) + 1) % order.length];
}

function turnAlign(getLine, table, targets) {
  const cols = Array.from(new Set(targets.map(({ col }) => col)));
  return setAlign(getLine, table, cols, nextAlign(getLine, table, targets));
}

function setAlign(getLine, table, cols, value) {
  const line = getLine(table.start + 1);
  const cells = splitRow(line);
  const edits = [];
  for (const col of cols) {
    const cell = cells[col];
    if (!cell) continue;
    const width = Math.max(3, cell.to - cell.from);
    const insert =
      value === 'center'
        ? `:${'-'.repeat(width - 2)}:`
        : value === 'right'
          ? `${'-'.repeat(width - 1)}:`
          : '-'.repeat(width);
    if (line.slice(cell.from, cell.to) !== insert) {
      edits.push({ line: table.start + 1, from: cell.from, to: cell.to, insert });
    }
  }
  return edits;
}

function clearCell(text) {
  return chainEdits(text, [
    (now) => findMarks(now).map(({ from, to }) => ({ from, to, insert: '' })),
    (now) => plainEdits(now),
  ]);
}

/* Back to a bare table: everything the bar can do, undone in one go. */
function clearAll(getLine, table) {
  const cols = splitRow(getLine(table.start + 1)).map((_, col) => col);
  return [
    ...cellEdits(getLine, table, allCells(table), clearCell),
    ...setAlign(getLine, table, cols, 'left'),
  ];
}

/* ------------------------------------------------------------------ */
/* Typing must not delete a mark nobody can see                        */
/* ------------------------------------------------------------------ */

/* Takes the changes of one keystroke and cuts the marks out of them.
 *
 * Select everything in a cell and type: the hidden mark is part of the
 * selection and would be gone without a word. Here the text goes and the
 * mark stays. Returns null when no mark is touched -- the normal case, and
 * then the keystroke passes through untouched.
 *
 * "cursor" is a position in the OLD text; the caller maps it. */
function keepMarks(text, changes) {
  const marks = findMarks(text);
  const touches = (c, m) =>
    c.from === c.to ? c.from > m.from && c.from < m.to : c.from < m.to && c.to > m.from;
  if (!changes.some((c) => marks.some((m) => touches(c, m)))) return null;

  const kept = [];
  let cursor = 0;
  for (const change of changes) {
    const inside = marks.filter((m) => touches(change, m));
    if (!inside.length) {
      kept.push(change);
      cursor = change.to;
      continue;
    }
    const pieces = [];
    let at = change.from;
    for (const mark of inside) {
      if (at < mark.from) pieces.push({ from: at, to: mark.from, insert: '' });
      at = Math.max(at, mark.to);
    }
    const end = Math.max(at, change.to);
    if (at < end || change.insert) pieces.push({ from: at, to: end, insert: change.insert });
    kept.push(...pieces);
    cursor = end;
  }
  return { changes: kept, cursor };
}

/* Puts what would land right in front of a mark right behind it.
 *
 * Obsidian's own buttons for bold, italic and the like work on the whole
 * cell when several are marked, hidden mark included. Their asterisks would
 * end up around the mark and push it away from the start of the cell.
 *
 * They also fail to see that such a cell is bold already: they take its
 * asterisks away and set new ones. Once those are behind the mark nothing
 * would change at all, and that is how to tell that "off" was meant.
 *
 * Returns null when nothing lands in front of a mark. Spaces are left alone,
 * they are Obsidian evening out the width of a column. */
function keepBehindMarks(text, changes) {
  const marks = findMarks(text);
  const shifts = [];
  const moved = changes.map((change) => {
    const mark =
      change.from === change.to &&
      change.insert.trim() &&
      marks.find((m) => m.from === change.from);
    if (!mark) return change;
    shifts.push({ at: mark.from, mark: mark.to - mark.from, insert: change.insert.length });
    return { from: mark.to, to: mark.to, insert: change.insert };
  });
  if (!shifts.length) return null;
  if (applyChanges(text, moved) !== text) return { changes: moved, shifts };
  return { changes: moved.map((change) => ({ ...change, insert: '' })), shifts: [] };
}

/* Obsidian's buttons for bold, italic and the like work on the word next to
 * the cursor. With the cursor in front of a mark they find no word and set an
 * empty pair of signs, "****", for whatever is typed next. This is what the
 * same button does without the mark: the signs go around the first word, or
 * away again if they are there.
 *
 * Returns null when the change is something else or no word follows. "cursor"
 * is a position in the NEW text. */
function formatBehindMark(text, { from, to, insert }) {
  const sign = insert.slice(insert.length / 2);
  if (from !== to || insert !== sign + sign || !/^(?:\*\*?|~~|==|`|\$)$/.test(sign)) return null;
  const mark = findMarks(text).find((one) => one.from === from);
  if (!mark) return null;
  const [, lead, word] = /^(\s*[*~=`$]*)([\p{L}\p{N}_]*)/u.exec(text.slice(mark.to));
  if (!word) return null;

  const start = mark.to + lead.length;
  /* One asterisk is italic, two are bold, three are both. */
  const stars = (/\*+/.exec(lead) || [''])[0].length;
  const on = { '*': stars % 2 === 1, '**': stars >= 2 }[sign] ?? lead.includes(sign);
  if (!on) {
    const end = start + word.length;
    return {
      changes: [
        { from: start, to: start, insert: sign },
        { from: end, to: end, insert: sign },
      ],
      cursor: start + sign.length,
    };
  }
  const open = mark.to + lead.indexOf(sign);
  const close = text.indexOf(sign, start);
  if (close < 0) return null;
  return {
    changes: [open, close].map((at) => ({ from: at, to: at + sign.length, insert: '' })),
    cursor: open,
  };
}

/* ------------------------------------------------------------------ */
/* Editor: hiding the marks                                            */
/* ------------------------------------------------------------------ */

/* Obsidian opens a small editor of its own inside the cell being typed in,
   and hands it the extensions of every plugin. */
function isCellEditor(view) {
  return !!view.dom.closest('.table-cell-wrapper');
}

function hiddenMarks(view) {
  if (!view.state.field(editorLivePreviewField, false)) return Decoration.none;
  const ranges = [];
  for (const { from, to } of view.visibleRanges) {
    for (const mark of findMarks(view.state.doc.sliceString(from, to))) {
      ranges.push(Decoration.replace({}).range(from + mark.from, from + mark.to));
    }
  }
  return Decoration.set(ranges);
}

const hideMarks = ViewPlugin.fromClass(
  class {
    constructor(view) {
      this.decorations = hiddenMarks(view);
    }
    update(update) {
      const was = update.startState.field(editorLivePreviewField, false);
      const is = update.state.field(editorLivePreviewField, false);
      if (update.docChanged || update.viewportChanged || was !== is) {
        this.decorations = hiddenMarks(update.view);
      }
    }
  },
  {
    decorations: (value) => value.decorations,
    /* The cursor steps over a mark in one go instead of through it. */
    provide: (plugin) =>
      EditorView.atomicRanges.of((view) => {
        const value = view.plugin(plugin);
        return value ? value.decorations : Decoration.none;
      }),
  }
);

/* What the bar's own edits are called. */
const OWN_EVENT = 'input.table-categories';

/* Only for a person's own typing, and only inside a cell. Obsidian's table
   commands (clear, delete, sort) must be free to remove a cell with
   everything in it. The note itself gets the part about asterisks alone:
   that is where they arrive when several cells are marked.

   The bar's own edits have to pass too: while a cell is open, Obsidian takes
   an edit to that cell out of the note and replays it inside the cell, where
   it arrives here looking like typing. Without the exception nobody could
   remove a colour with just the cursor in the cell. */
function guardTyping(tr) {
  if (!tr.docChanged || !(tr.isUserEvent('input') || tr.isUserEvent('delete'))) return tr;
  if (tr.isUserEvent(OWN_EVENT)) return tr;
  const view = tr.startState.field(editorEditorField, false);
  if (!view) return tr;
  const inCell = isCellEditor(view);
  if (!inCell && !tr.isUserEvent('input.type')) return tr;

  const changes = [];
  tr.changes.iterChanges((from, to, _fromNew, _toNew, insert) => {
    changes.push({ from, to, insert: insert.toString() });
  });
  const { doc } = tr.startState;
  /* A long note is not searched from end to end on every keystroke. */
  const beforeMark = ({ from }) => doc.sliceString(from, from + 6) === '%%{tc ';
  if (!inCell && !changes.some(beforeMark)) return tr;
  const text = doc.toString();
  const kept = inCell ? keepMarks(text, changes) : null;
  if (kept) {
    const set = tr.startState.changes(kept.changes);
    return {
      changes: set,
      selection: { anchor: set.mapPos(kept.cursor, 1) },
      userEvent: tr.isUserEvent('delete') ? 'delete' : 'input',
      scrollIntoView: true,
    };
  }

  const pressed = inCell && tr.isUserEvent('input.type') && changes.length === 1;
  const format = pressed ? formatBehindMark(text, changes[0]) : null;
  if (format) {
    return {
      changes: tr.startState.changes(format.changes),
      selection: { anchor: format.cursor },
      userEvent: 'input.type',
      scrollIntoView: true,
    };
  }

  const behind = keepBehindMarks(text, changes);
  if (!behind) return tr;
  const set = tr.startState.changes(behind.changes);
  /* What was selected stays selected, only past the mark. */
  const move = (pos) => {
    for (const { at, mark, insert } of behind.shifts) {
      const start = tr.changes.mapPos(at, -1);
      if (pos >= start && pos <= start + insert) return pos + mark;
      if (pos > start + insert && pos < start + insert + mark) return start + insert + mark;
    }
    return pos;
  };
  const { anchor, head } = tr.newSelection.main;
  return {
    changes: set,
    selection: behind.shifts.length
      ? { anchor: move(anchor), head: move(head) }
      : tr.startState.selection.map(set),
    userEvent: 'input.type',
    scrollIntoView: inCell,
  };
}

const guardMarks = EditorState.transactionFilter.of(guardTyping);

/* ------------------------------------------------------------------ */
/* Painting: classes on what Obsidian has drawn                        */
/* ------------------------------------------------------------------ */

/* Writes only on a real difference. The watcher below listens to class
   changes, and a pointless write would wake it up again and again. */
function setClass(el, name, on) {
  if (el.classList.contains(name) !== on) el.classList.toggle(name, on);
}

function setVariable(el, name, value) {
  if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
}

/* The look of the table as a whole: classes on the table, not on its cells, so
   a new row is right the moment it appears. The colours come along as variables
   and work in every window, also in one popped out. The small pictures in the
   bar are dressed by this too. */
function dress(el, look) {
  setClass(el, 'tc-table', true);
  setClass(el, 'tc-head-column', !!look.column);
  setClass(el, 'tc-stripes', !!look.stripes);
  setClass(el, 'tc-lines', !!look.lines);
  for (const area of ['head', 'body']) {
    const color = look[area];
    const text = look[`${area}Text`];
    const plain = color === 'none';
    const bg = plain ? 'transparent' : color ? `var(--tc-bg-${color})` : '';
    const usual = plain ? 'var(--text-normal)' : color ? `var(--tc-on-${color}, var(--text-normal))` : '';
    const fg = text && text !== 'none' ? `var(--tc-fg-${text})` : usual;
    setClass(el, `tc-${area}-color`, !!bg);
    setClass(el, `tc-${area}-text`, !!fg);
    setVariable(el, `--tc-${area}-bg`, bg);
    setVariable(el, `--tc-${area}-fg`, fg);
  }
}

/* "sizes" are the widths while somebody is dragging, before they are written. */
function paint(host, tableEl, getLine, table, sizes) {
  const look = tableLook(getLine, table);
  const widths = sizes || look.widths;
  dress(host, look);
  /* Cells whose colour the table as a whole already has need no class. That
     way stripes show on a coloured body, and the header column follows a
     coloured header row. */
  const areas = Object.entries(AREAS).filter(([name]) => look.own[name]);
  Array.from(tableEl.rows).forEach((rowEl, row) => {
    Array.from(rowEl.cells).forEach((cellEl, col) => {
      const text = cellText(getLine, table, row, col);
      const rules = readRules(text);
      for (const kind of Object.keys(COLORS)) {
        const covered = areas.some(
          ([, area]) => area.kind === kind && area.has({ row, col }, look.column)
        );
        for (const name of COLORS[kind]) {
          setClass(cellEl, `tc-${kind}-${name}`, rules[kind] === name && !covered);
        }
      }
      setClass(cellEl, 'tc-bold', looks(text, 'bold'));
      setClass(cellEl, 'tc-light', rules.bold === 'off' && isHead({ row, col }, look.column));
      const width = row === 0 && widths[col];
      setClass(cellEl, 'tc-sized', !!width);
      setVariable(cellEl, '--tc-width', width ? `${width}px` : '');
    });
  });
}

function unpaint(root) {
  root.querySelectorAll('.tc-table').forEach((host) => {
    [host, ...host.querySelectorAll('th, td')].forEach((el) => {
      const ours = Array.from(el.classList).filter((name) => name.startsWith('tc-'));
      el.classList.remove(...ours.filter((name) => name !== 'tc-section'));
      el.style.removeProperty('--tc-width');
    });
    for (const name of ['--tc-head-bg', '--tc-head-fg', '--tc-body-bg', '--tc-body-fg']) {
      host.style.removeProperty(name);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Editing view: paints tables, shows the bar and the button for it    */
/* ------------------------------------------------------------------ */

/* Room for Obsidian's own handles above the columns. */
const BAR_GAP = 20;

/* A note narrower than this gets a shorter name of the category in the bar,
   which would need a second row otherwise. */
const ROOMY = 740;

/* The most the categories take up, and what stays free below them for the line
   with questions and answers. */
const GALLERY_HEIGHT = 420;
const NOTE_ROOM = 56;

class TableWatcher {
  constructor(view, plugin) {
    this.view = view;
    this.plugin = plugin;
    this.frame = 0;
    this.bar = null;
    this.opener = null;
    this.target = null;
    this.note = null;
    this.brush = null;
    this.grips = null;
    this.sizing = null;
    /* The table whose bar was asked for with the button. Marking cells shows
       the bar by itself; with just a cursor it would be in the way. */
    this.openedFor = null;
    /* Set until the cell has been brought into sight, on phones and tablets. */
    this.reveal = false;
    this.win = view.dom.ownerDocument.defaultView || window;
    this.schedule = this.schedule.bind(this);

    this.observer = new MutationObserver(this.schedule);
    this.observer.observe(view.contentDOM, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
    /* Caught on the way down, as a wide table scrolls inside the note. */
    view.scrollDOM.addEventListener('scroll', this.schedule, { passive: true, capture: true });
    this.win.addEventListener('resize', this.schedule);
    plugin.watchers.add(this);
    this.schedule();
  }

  update(update) {
    if (update.docChanged || update.viewportChanged || update.geometryChanged) this.schedule();
    const typed = update.transactions.some(
      (tr) =>
        tr.docChanged &&
        (tr.isUserEvent('input') || tr.isUserEvent('delete')) &&
        !tr.isUserEvent(OWN_EVENT)
    );
    if (typed) this.openedFor = null;
    if (typed && this.brush) this.say(null);
  }

  destroy() {
    if (this.brush) this.dropBrush();
    this.observer.disconnect();
    this.view.scrollDOM.removeEventListener('scroll', this.schedule, { capture: true });
    this.win.removeEventListener('resize', this.schedule);
    if (this.frame) this.win.cancelAnimationFrame(this.frame);
    if (this.bar) this.bar.el.remove();
    if (this.opener) this.opener.remove();
    if (this.grips) {
      this.grips.stop.abort();
      this.grips.el.remove();
    }
    this.plugin.watchers.delete(this);
    unpaint(this.view.contentDOM);
  }

  schedule() {
    if (this.frame) return;
    this.frame = this.win.requestAnimationFrame(() => {
      this.frame = 0;
      /* The editor inside a cell gets this extension too. The outer one
         looks after the table, the inner one stays quiet. */
      if (isCellEditor(this.view)) return;
      this.paintAll();
      this.placeBar();
      this.placeGrips();
    });
  }

  widgets() {
    return Array.from(this.view.contentDOM.querySelectorAll('.cm-table-widget')).filter(
      (widget) => widget.closest('.cm-editor') === this.view.dom
    );
  }

  /* From the drawn table back to its lines in the note. */
  read(widget) {
    const doc = this.view.state.doc;
    const getLine = (n) => doc.line(n + 1).text;
    let start;
    try {
      start = doc.lineAt(this.view.posAtDOM(widget)).number - 1;
    } catch (e) {
      return null;
    }
    const table = parseTableAt(getLine, doc.lines, start);
    return table ? { table, getLine } : null;
  }

  paintAll() {
    this.widgets().forEach((widget) => this.paintOne(widget));
  }

  paintOne(widget) {
    const tableEl = widget.querySelector('table');
    const found = tableEl && this.read(widget);
    const sizes = this.sizing && this.sizing.widget === widget ? this.sizing.widths : null;
    if (found) paint(widget, tableEl, found.getLine, found.table, sizes);
  }

  /* The marked cells, or the one with the cursor. Obsidian cannot mark a
     single cell, so the second case is the only way to reach one. */
  currentTarget() {
    const widgets = this.widgets();
    const widget =
      widgets.find((w) => w.classList.contains('has-selection')) ||
      widgets.find((w) => w.classList.contains('has-focus'));
    const tableEl = widget && widget.querySelector('table');
    if (!tableEl) return null;

    const cells = Array.from(tableEl.querySelectorAll('th, td'));
    const place = (el) => ({ row: el.parentElement.rowIndex, col: el.cellIndex });
    const marked = cells.filter((el) => el.classList.contains('is-selected'));
    const open = cells.find((el) => el.querySelector('.cm-editor'));
    return {
      widget,
      tableEl,
      marked: marked.length > 0,
      open: open ? place(open) : null,
      cells: (marked.length ? marked : open ? [open] : []).map(place),
    };
  }

  /* What both the bar and its button need: a press must not take the focus
     out of the table, and what was chosen is noted before anything else can
     change it. */
  float(className) {
    const doc = this.view.dom.ownerDocument;
    const el = doc.createElement('div');
    el.className = className;
    /* Or a finger moving along the bar would pull out Obsidian's side panel. */
    el.dataset.ignoreSwipe = 'true';
    el.addEventListener('pointerdown', () => {
      this.target = this.currentTarget();
    });
    el.addEventListener('mousedown', (evt) => {
      if (!evt.target.closest('input')) evt.preventDefault();
    });
    doc.body.appendChild(el);
    return el;
  }

  addButton(parent, { label, icon, text, onClick }) {
    const el = parent.ownerDocument.createElement('button');
    el.className = 'tc-button';
    el.setAttribute('aria-label', label);
    if (icon) {
      const iconEl = parent.ownerDocument.createElement('span');
      iconEl.className = 'tc-icon';
      setIcon(iconEl, icon);
      el.appendChild(iconEl);
    }
    if (text) {
      const textEl = parent.ownerDocument.createElement('span');
      textEl.className = 'tc-text';
      textEl.textContent = text;
      el.appendChild(textEl);
    }
    el.addEventListener('click', onClick);
    parent.appendChild(el);
    return el;
  }

  buildOpener() {
    const el = this.float('tc-opener');
    this.addButton(el, {
      label: TEXTS.bar,
      icon: 'lucide-palette',
      onClick: () => {
        const target = this.takeTarget();
        this.openedFor = target && target.widget;
        this.reveal = Platform.isMobile;
        this.schedule();
      },
    });
    return el;
  }

  buildBar() {
    const el = this.float('tc-bar');
    const doc = el.ownerDocument;
    el.setAttribute('role', 'toolbar');
    el.setAttribute('aria-label', TEXTS.bar);
    /* On a phone this is what moves sideways under the finger. */
    const rowEl = doc.createElement('div');
    rowEl.className = 'tc-bar-row';
    el.appendChild(rowEl);

    const group = () => {
      const groupEl = doc.createElement('div');
      groupEl.className = 'tc-bar-group';
      groupEl.setAttribute('role', 'group');
      rowEl.appendChild(groupEl);
      return groupEl;
    };

    const bar = { el, popups: [], palettes: {} };
    /* What works on the marked cells, in the order of a word processor. */
    const cell = group();
    this.addPalette(bar, cell, 'bg', 'lucide-paint-bucket');
    this.addPalette(bar, cell, 'fg', 'lucide-baseline');
    bar.styles = {};
    for (const kind of Object.keys(SIGNS)) {
      bar.styles[kind] = this.addButton(cell, {
        label: TEXTS[kind],
        icon: `lucide-${kind}`,
        onClick: () => this.run((...found) => toggleStyle(kind)(...found, this.bar.heavy)),
      });
    }
    bar.align = this.addButton(cell, {
      label: TEXTS.align,
      icon: 'lucide-align-left',
      onClick: () => this.run(turnAlign),
    });
    this.addButton(cell, {
      label: TEXTS.clearFormat,
      icon: 'lucide-remove-formatting',
      onClick: () => this.run(clearFormat),
    });
    bar.brush = this.addButton(cell, {
      label: TEXTS.brushHint,
      icon: 'lucide-paintbrush',
      onClick: () => this.pressBrush(),
    });

    /* The whole table. Everything a category keeps is behind its button. The
       eraser is not: it also takes what the cells have of their own. */
    const table = group();
    this.addGallery(bar, table);
    this.addButton(table, {
      label: TEXTS.clearAll,
      icon: 'lucide-eraser',
      onClick: () => this.clearTable(),
    });

    bar.note = doc.createElement('div');
    bar.note.className = 'tc-note';
    bar.note.setAttribute('role', 'status');
    el.appendChild(bar.note);
    return bar;
  }

  /* A button with something that opens next to it. */
  addPopup(bar, parent, { label, icon, text }) {
    const doc = parent.ownerDocument;
    const holder = doc.createElement('div');
    holder.className = 'tc-popup-holder';
    parent.appendChild(holder);
    const button = this.addButton(holder, {
      label,
      icon,
      text,
      onClick: () => {
        const open = !holder.classList.contains('is-open');
        this.target = null;
        this.say(null);
        this.closePopups();
        setClass(holder, 'is-open', open);
        setClass(list, 'is-open', open);
        this.fitPopups();
      },
    });
    const list = doc.createElement('div');
    list.className = 'tc-popup';
    holder.appendChild(list);
    const popup = { holder, button, list };
    bar.popups.push(popup);
    return popup;
  }

  /* The colours, soft ones in the first row and solid ones below. */
  addPalette(bar, parent, kind, icon) {
    const { list } = this.addPopup(bar, parent, { label: TEXTS[kind], icon });
    list.classList.add('tc-palette');
    const swatches = {};
    for (const name of COLORS[kind]) {
      const swatch = this.addButton(list, {
        label: TEXTS[name],
        onClick: () => this.run(setColor(kind, name)),
      });
      swatch.classList.add('tc-swatch', `tc-swatch-${kind}-${name}`);
      swatches[name] = swatch;
    }
    this.addButton(list, {
      label: TEXTS.noColor,
      icon: 'lucide-x',
      onClick: () => this.run(setColor(kind, null)),
    }).classList.add('tc-swatch', 'tc-swatch-none');
    bar.palettes[kind] = { swatches };
  }

  /* The categories, each with a small picture of itself. */
  addGallery(bar, parent) {
    const popup = this.addPopup(bar, parent, {
      label: TEXTS.categoryHint,
      text: TEXTS.none,
    });
    const doc = parent.ownerDocument;
    popup.list.classList.add('tc-gallery');

    const grid = doc.createElement('div');
    grid.className = 'tc-cards';
    popup.list.appendChild(grid);
    popup.cards = grid;
    const addRow = (name) => {
      const row = doc.createElement('div');
      row.className = 'tc-extras';
      popup.list.appendChild(row);
      const label = doc.createElement('span');
      label.className = 'tc-bar-label';
      label.textContent = name;
      row.appendChild(label);
      return row;
    };
    const extras = addRow(TEXTS.extras);
    extras.classList.add('tc-switches');
    const addSwitch = (name, icon) =>
      this.addButton(extras, {
        label: TEXTS[`${name}Hint`],
        icon,
        text: TEXTS[name],
        onClick: () => this.run(toggleSwitch(name), true),
      });
    const switches = {
      column: addSwitch('column', 'lucide-panel-left'),
      stripes: addSwitch('stripes', 'lucide-rows-3'),
      lines: addSwitch('lines', 'lucide-align-justify'),
    };
    const remove = this.addButton(extras, {
      label: TEXTS.remove,
      icon: 'lucide-trash-2',
      text: TEXTS.remove,
      onClick: () => this.askRemove(),
    });
    remove.classList.add('tc-remove');
    const take = addRow(TEXTS.take);
    this.addButton(take, {
      label: TEXTS.copyHint,
      icon: 'lucide-copy',
      text: TEXTS.copy,
      onClick: () => this.copyCategories(),
    });
    this.addButton(take, {
      label: TEXTS.pasteHint,
      icon: 'lucide-clipboard-paste',
      text: TEXTS.paste,
      onClick: () => this.pasteCategories(),
    });
    /* The only button with words: like the box with the styles in a word
       processor it says which one the table has. "Category:" stands apart from
       the name, so that a long name is cut and this is not. */
    const text = popup.button.querySelector('.tc-text');
    const prefix = doc.createElement('span');
    prefix.className = 'tc-prefix';
    prefix.textContent = `${TEXTS.category}:`;
    text.before(prefix);
    const arrow = doc.createElement('span');
    arrow.className = 'tc-icon tc-arrow';
    setIcon(arrow, 'lucide-chevron-down');
    text.after(arrow);
    bar.gallery = { button: popup.button, text, grid, cards: [], switches, remove };
    this.drawCards(bar.gallery);
  }

  /* One card for each category, and one to make a new one from this table. */
  drawCards(gallery) {
    const { grid } = gallery;
    const doc = grid.ownerDocument;
    grid.textContent = '';
    const addCard = (category, name) => {
      const card = this.addButton(grid, {
        label: name,
        text: name,
        onClick: () => this.run(setCategory(category ? category.id : null)),
      });
      card.classList.add('tc-card');
      card.prepend(previewTable(doc, category));
      return { id: category ? category.id : null, card };
    };
    gallery.cards = [
      ...categories.map((category) => addCard(category, nameOf(category))),
      addCard(null, TEXTS.noCategory),
    ];
    this.addButton(grid, {
      label: TEXTS.saveAs,
      icon: 'lucide-plus',
      text: TEXTS.saveAs,
      onClick: () => this.askName(),
    }).classList.add('tc-card', 'tc-card-new');
  }

  closePopups() {
    if (!this.bar) return;
    for (const { holder, list } of this.bar.popups) {
      setClass(holder, 'is-open', false);
      setClass(list, 'is-open', false);
    }
  }

  /* The part of the note in sight. On a phone the note also runs under
     Obsidian's header and the clock, which float above it. */
  viewport() {
    const frame = this.view.scrollDOM.getBoundingClientRect();
    if (!Platform.isPhone) return frame;
    const leaf = this.view.dom.closest('.workspace-leaf-content');
    const header = leaf && leaf.querySelector('.view-header');
    const root = this.win.getComputedStyle(this.view.dom.ownerDocument.body);
    const top = Math.max(
      frame.top,
      header ? header.getBoundingClientRect().bottom : 0,
      parseFloat(root.getPropertyValue('--safe-area-inset-top')) || 0
    );
    const { left, right, bottom, width } = frame;
    return { left, right, top, bottom, width };
  }

  /* With the keyboard open little is left of the note. Once the bar is there,
     the cell it works on moves to between the bar and the lower edge. */
  revealCell({ tableEl, cells: [at] }, frame) {
    const rowEl = at && tableEl.rows[at.row];
    const cellEl = rowEl && rowEl.cells[at.col];
    if (!cellEl) return;
    const box = cellEl.getBoundingClientRect();
    const highest = frame.top + this.bar.el.offsetHeight + BAR_GAP;
    const lowest = frame.bottom - 8 - box.height;
    const by = box.top - Math.max(Math.min(box.top, lowest), highest);
    if (by) this.view.scrollDOM.scrollTop += by;
  }

  /* Keeps what is open inside the note. */
  fitPopups() {
    if (!this.bar) return;
    const open = this.bar.popups.find(({ holder }) => holder.classList.contains('is-open'));
    if (!open) return;
    const { holder, list, cards } = open;
    /* Next to the row on a phone, where the row would cut it off. Decided here,
       as a tablet showing two apps side by side turns into a phone. */
    const home = Platform.isPhone ? this.bar.el : holder;
    if (list.parentElement !== home) home.appendChild(list);
    const frame = this.viewport();
    list.style.maxWidth = `${frame.width - 8}px`;
    list.style.left = '0px';
    const box = list.getBoundingClientRect();
    const wanted = holder.getBoundingClientRect().left;
    const left = Math.max(Math.min(wanted, frame.right - 4 - box.width), frame.left + 4);
    list.style.left = `${left - box.left}px`;
    if (cards) this.fitGallery(list, cards, frame);
    else if (Platform.isMobile) {
      /* Below the bar the colours would lie on the cell they are for. */
      this.putList(list, this.bar.el.getBoundingClientRect().top - frame.top >= box.height + 8);
    }
  }

  /* Above the bar, or below it. The stylesheet puts it right below the button,
     where a finger could not reach the second row of the bar any more. */
  putList(list, up) {
    const bar = this.bar.el.getBoundingClientRect();
    const around = list.offsetParent.getBoundingClientRect();
    const below = Platform.isMobile ? `${bar.bottom - around.top + 4}px` : '';
    list.style.top = up ? 'auto' : below;
    list.style.bottom = up ? `${around.bottom - bar.top + 4}px` : '';
  }

  /* Upwards where there is room, so that the table stays in sight, otherwise
     to the roomier side. What does not fit is scrolled, and the height is
     worked out without touching it, or the scrolling would jump back. */
  fitGallery(list, cards, frame) {
    const bar = this.bar.el.getBoundingClientRect();
    const above = bar.top - frame.top - 8;
    const below = frame.bottom - bar.bottom - NOTE_ROOM;
    const scrolled = list.classList.contains('is-low') ? list : cards;
    const full = list.offsetHeight + scrolled.scrollHeight - scrolled.clientHeight;
    const up = above >= Math.min(full, GALLERY_HEIGHT, below);
    this.putList(list, up);
    let height = Math.max(Math.min(up ? above : below, GALLERY_HEIGHT), 160);
    if (Platform.isMobile) {
      /* Not behind Obsidian's own buttons above the keyboard. */
      height = Math.max(Math.min(height, up ? above : frame.bottom - bar.bottom - 8), 96);
    }
    list.style.maxHeight = `${height}px`;
    /* With little room all of it scrolls, otherwise just the cards. */
    setClass(list, 'is-low', Platform.isPhone || (Platform.isMobile && height < 240));
  }

  /* A line next to the bar: a question, what just happened, or a field for a
     name. It belongs to one table and goes when the bar moves on. */
  say(content) {
    if (this.brush && !(content && content.brush)) this.dropBrush();
    if (!this.bar) return;
    const { note } = this.bar;
    note.textContent = '';
    this.note = content;
    setClass(note, 'is-shown', !!content);
    if (!content) return;
    const doc = note.ownerDocument;
    if (content.input) note.appendChild(content.input);
    const textEl = doc.createElement('span');
    textEl.className = 'tc-note-text';
    textEl.textContent = content.text || '';
    note.appendChild(textEl);
    content.textEl = textEl;
    /* The first one stands out, unless another is marked. */
    const main = content.actions.find((action) => action.main) || content.actions[0];
    content.actions.forEach((action) => {
      const { label, onClick } = action;
      const button = this.addButton(note, { label, text: label, onClick });
      setClass(button, 'is-main', action === main);
    });
    this.placeNote();
    this.schedule();
  }

  /* A line that asks nothing. "Done" closes it and leaves the bar alone, while
     a click next to it closes both. */
  tell({ widget, text, actions = [] }) {
    this.say({ widget, text, actions: [...actions, this.doneAction()] });
  }

  doneAction() {
    return { label: TEXTS.done, main: true, onClick: () => this.say(null) };
  }

  /* The number of tables takes a moment, the rest of the line does not wait. */
  sayWithCount(id, makeText, content) {
    const said = { ...content, text: makeText(null) };
    this.say(said);
    this.plugin.countTables(id).then((count) => {
      if (this.note !== said) return;
      said.textEl.textContent = makeText(count);
      this.placeNote();
    });
  }

  /* Above the bar and whatever is open there, so that nothing moves away from
     under the pointer. Below it where there is no room. */
  placeNote() {
    if (!this.bar || !this.note) return;
    const { el, note, popups } = this.bar;
    const frame = this.viewport();
    note.style.maxWidth = `${frame.width - 8}px`;
    const open = popups.filter(({ holder }) => holder.classList.contains('is-open'));
    const boxes = [el, ...open.map(({ list }) => list)].map((one) => one.getBoundingClientRect());
    const top = Math.min(...boxes.map((box) => box.top)) - note.offsetHeight - 4;
    const bottom = Math.max(...boxes.map((box) => box.bottom)) + 4;
    const left = Math.min(boxes[0].left, frame.right - 4 - note.offsetWidth);
    note.style.left = `${Math.max(left, frame.left + 4)}px`;
    const lowest = frame.bottom - note.offsetHeight - 4;
    note.style.top = `${top >= frame.top ? top : Math.min(bottom, lowest)}px`;
  }

  placeBar() {
    if (this.brush) {
      this.holdBar();
      return;
    }
    const target = this.currentTarget();
    const found = target && this.read(target.widget);
    const box = found && target.tableEl.getBoundingClientRect();
    const frame = this.viewport();
    const visible = box && box.width > 0 && box.bottom > frame.top && box.top < frame.bottom;
    if (!target || target.widget !== this.openedFor) this.openedFor = null;

    const showBar = visible && (target.marked || this.openedFor !== null);
    const showOpener = visible && !showBar && target.cells.length > 0;
    if (showBar && !this.bar) this.bar = this.buildBar();
    if (showOpener && !this.opener) this.opener = this.buildOpener();
    if (this.bar) setClass(this.bar.el, 'is-shown', !!showBar);
    if (this.opener) setClass(this.opener, 'is-shown', !!showOpener);
    if (!showBar) this.closePopups();
    if (this.note && (!showBar || target.widget !== this.note.widget)) this.say(null);

    if (showBar) {
      /* First what it says, then where it goes: a name makes it wider. */
      this.showState(target, found);
      this.moveBar(box, frame);
      if (this.reveal) this.revealCell(target, frame);
      this.reveal = false;
      this.fitPopups();
      this.placeNote();
    }
    if (showOpener) {
      const right = Math.min(box.right, frame.right - 4);
      this.opener.style.left = `${Math.max(right - this.opener.offsetWidth, frame.left + 4)}px`;
      const top = box.top - this.opener.offsetHeight - BAR_GAP;
      this.opener.style.top = `${Math.max(top, frame.top + 4)}px`;
    }
  }

  moveBar(box, frame) {
    const { el } = this.bar;
    setClass(el, 'is-tight', frame.width < ROOMY);
    el.style.maxWidth = `${frame.width - 8}px`;
    const left = Math.min(Math.max(box.left, frame.left + 4), frame.right - el.offsetWidth - 4);
    const lowest = frame.bottom - el.offsetHeight - 4;
    const top = Math.min(Math.max(box.top - el.offsetHeight - BAR_GAP, frame.top + 4), lowest);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  /* While a format is being carried, the bar stays with the table it was taken
     from, and in sight when that one is scrolled away: the line next to it says
     what the next click is going to do. */
  holdBar() {
    const frame = this.viewport();
    if (!frame.width) {
      this.say(null);
      return;
    }
    const { widget, source } = this.brush;
    const tableEl = widget.isConnected && widget.querySelector('table');
    if (tableEl) {
      this.moveBar(tableEl.getBoundingClientRect(), frame);
      const rowEl = source && tableEl.rows[source.row];
      const cellEl = rowEl && rowEl.cells[source.col];
      if (cellEl) setClass(cellEl, 'tc-brush-source', true);
    }
    if (this.opener) setClass(this.opener, 'is-shown', false);
    this.fitPopups();
    this.placeNote();
  }

  /* A grip on the right border of every column, as long as the cursor is in the
     table. They lie above the note and not in it, so that pulling one does not
     mark cells. While cells are being marked they let the pointer through. */
  buildGrips() {
    const el = this.float('tc-grips');
    const stop = new AbortController();
    const off = (on) => () => setClass(el, 'is-off', on);
    const options = { capture: true, signal: stop.signal };
    this.view.contentDOM.addEventListener('pointerdown', off(true), options);
    this.win.addEventListener('pointerup', off(false), options);
    this.win.addEventListener('pointercancel', off(false), options);
    return { el, stop, list: [] };
  }

  addGrip(parent, col) {
    const el = parent.ownerDocument.createElement('div');
    el.className = 'tc-grip';
    el.setAttribute('role', 'separator');
    el.setAttribute('aria-orientation', 'vertical');
    el.setAttribute('aria-label', TEXTS.width);
    el.addEventListener('pointerdown', (evt) => this.pullGrip(evt, col));
    el.addEventListener('dblclick', () => this.changeWidths({ [col]: null }));
    const scroll = ({ deltaX, deltaY }) => this.view.scrollDOM.scrollBy(deltaX, deltaY);
    el.addEventListener('wheel', scroll, { passive: true });
    parent.appendChild(el);
    return el;
  }

  placeGrips() {
    const target = this.brush ? null : this.currentTarget();
    const rowEl = target && target.tableEl.rows[0];
    if (!rowEl && !this.grips) return;
    if (!this.grips) this.grips = this.buildGrips();
    const { el, list } = this.grips;
    const cells = rowEl ? Array.from(rowEl.cells) : [];
    while (list.length < cells.length) list.push(this.addGrip(el, list.length));

    const frame = this.viewport();
    const boxes = target ? [target.widget, target.tableEl] : [];
    const [widget, table] = boxes.map((one) => one.getBoundingClientRect());
    list.forEach((grip, col) => {
      const box = cells[col] && cells[col].getBoundingClientRect();
      const top = box ? Math.max(table.top, frame.top) : 0;
      const bottom = box ? Math.min(table.bottom, frame.bottom) : 0;
      const shown =
        bottom > top &&
        box.right > Math.max(frame.left, widget.left) &&
        box.right <= Math.min(frame.right, widget.right) + 1;
      setClass(grip, 'is-shown', shown);
      if (!shown) return;
      grip.style.left = `${box.right}px`;
      grip.style.top = `${top}px`;
      grip.style.height = `${bottom - top}px`;
      setVariable(grip, '--tc-grip-top', `${box.top + box.height / 2 - top}px`);
    });
  }

  changeWidths(patch) {
    const target = this.currentTarget();
    const found = target && this.read(target.widget);
    this.target = null;
    if (found) this.apply(setWidths(patch)(found.getLine, found.table), target, found);
  }

  /* Nothing is written before the grip is let go. The browser keeps a column as
     wide as its longest word, so what counts is the width it really has.

     In a table as wide as the note the columns share the room, and the others
     move when one changes. Those to the left are held while dragging, or the
     border would slip away from under the pointer, and they get a width of
     their own when they would not stay where they are without. */
  pullGrip(evt, col) {
    const target = this.currentTarget();
    const found = target && this.read(target.widget);
    if (evt.button !== 0 || !found) return;
    const { widget, tableEl } = target;
    const { widths } = tableLook(found.getLine, found.table);
    const measure = () =>
      Array.from(tableEl.rows[0].cells).map((cell) => cell.getBoundingClientRect().width);
    const show = (sizes) => {
      this.sizing = { widget, widths: sizes };
      this.paintOne(widget);
      return measure();
    };
    const start = measure();
    const left = start.slice(0, col);
    const hold = (width) => show({ ...widths, ...left, [col]: Math.max(width, 10) });
    /* What the others leave over: those with a width keep the one they have, an
       automatic one to the right gives way as far as it can. */
    const room = (now) =>
      now.reduce((sum, size, n) => {
        if (n === col) return sum + size;
        return n < col || n in widths ? sum + size - start[n] : sum;
      }, 0);
    let width = null;

    const grip = evt.currentTarget;
    const stop = new AbortController();
    const on = (el, name, act) =>
      el.addEventListener(name, act, { capture: true, signal: stop.signal });
    const end = () => {
      stop.abort();
      setClass(grip, 'is-active', false);
      this.sizing = null;
      this.schedule();
    };
    on(grip, 'pointermove', ({ clientX }) => {
      if (width === null && Math.abs(clientX - evt.clientX) < 3) return;
      if (!widget.isConnected) {
        end();
        return;
      }
      const wish = start[col] + clientX - evt.clientX;
      let now = hold(wish);
      for (let n = 0; n < 3 && wish > room(now) + 1 && now[col] > room(now) + 1; n++) {
        now = hold(room(now));
      }
      width = now[col];
      this.placeGrips();
    });
    on(grip, 'pointerup', () => {
      if (width === null || !widget.isConnected) {
        end();
        return;
      }
      const whole = (size) => Math.ceil(size - 0.05);
      const free = show({ ...widths, [col]: width });
      const moved = left.some((size, n) => Math.abs(size - free[n]) > 1);
      this.changeWidths({ ...(moved ? left.map(whole) : []), [col]: whole(width) });
      end();
    });
    on(grip, 'pointercancel', end);
    on(this.win, 'keydown', (key) => {
      if (key.key !== 'Escape') return;
      key.preventDefault();
      key.stopPropagation();
      end();
    });
    grip.setPointerCapture(evt.pointerId);
    setClass(grip, 'is-active', true);
  }

  /* Lights up what the chosen cells already have. */
  showState(target, { table, getLine }) {
    const { palettes, gallery, styles, align } = this.bar;
    for (const kind of Object.keys(palettes)) {
      const now = commonRule(getLine, table, target.cells, kind);
      for (const name of COLORS[kind]) {
        setClass(palettes[kind].swatches[name], 'is-active', name === now);
      }
    }
    this.bar.heavy = this.isHeaderBold(target.tableEl);
    for (const kind of Object.keys(styles)) {
      const on = allStyled(getLine, table, target.cells, kind, this.bar.heavy);
      setClass(styles[kind], 'is-active', on);
    }

    /* Themes set the header colour for notes only. The picture of a table
       without a category needs it out here too. */
    const header = '--table-header-background';
    const { defaultView } = this.view.dom.ownerDocument;
    const usual = defaultView.getComputedStyle(this.view.dom).getPropertyValue(header);
    setVariable(this.bar.el, header, usual);

    const look = tableLook(getLine, table);
    const { category } = look;
    const id = category && category.id;
    const name = look.lost ? TEXTS.lost : category ? nameOf(category) : TEXTS.none;
    if (gallery.text.textContent !== name) gallery.text.textContent = name;
    for (const { id: own, card } of gallery.cards) {
      setClass(card, 'is-active', own === id && !look.lost);
    }
    for (const key of Object.keys(gallery.switches)) {
      setClass(gallery.switches[key], 'is-active', look[key]);
    }

    /* Only what is in data.json can be taken out of it. */
    const { remove } = gallery;
    const own = !!category && !!category.own;
    const label = own ? TEXTS.remove : TEXTS.reset;
    setClass(remove, 'is-shown', own || !!(category && category.changed));
    if (remove.getAttribute('aria-label') !== label) {
      remove.setAttribute('aria-label', label);
      remove.querySelector('.tc-text').textContent = label;
      setIcon(remove.querySelector('.tc-icon'), own ? 'lucide-trash-2' : 'lucide-rotate-ccw');
    }

    const side = readAlign(getLine, table, target.cells.length ? target.cells[0].col : 0);
    if (align.dataset.side !== side) {
      align.dataset.side = side;
      setIcon(align.querySelector('.tc-icon'), `lucide-align-${side}`);
    }
  }

  /* The cells noted when the button was pressed, used once. */
  takeTarget() {
    const target = this.target || this.currentTarget();
    this.target = null;
    return target && target.widget.isConnected ? target : null;
  }

  run(action, stayOpen) {
    const target = this.takeTarget();
    const found = target && this.read(target.widget);
    if (!stayOpen) this.closePopups();
    this.say(null);
    if (found) this.change(action, target, found);
  }

  /* Hands back whether it had to ask something. */
  change(action, target, found) {
    const edits = action(found.getLine, found.table, target.cells);
    const before = tableLook(found.getLine, found.table);
    const getLine = withEdits(found.getLine, edits);
    const { lines } = this.view.state.doc;
    const after = tableLook(getLine, parseTableAt(getLine, lines, found.table.start));
    this.apply(edits, target, found);
    if (!after.category || sameLook(before, after) || sameLook(after, after.category)) return false;
    this.say({
      widget: target.widget,
      text: TEXTS.differs(nameOf(after.category)),
      actions: [
        { label: TEXTS.forAll, onClick: () => this.changeForAll() },
        /* The harmless one: the other changes tables nobody is looking at. */
        { label: TEXTS.onlyHere, main: true, onClick: () => this.say(null) },
      ],
    });
    return true;
  }

  /* Takes the format of the chosen cell, the next click or drag paints it. Just
     the next one: otherwise somebody who only wants to type colours a cell. */
  pressBrush() {
    const carrying = !!this.brush;
    const target = this.takeTarget();
    const found = target && this.read(target.widget);
    this.closePopups();
    this.say(null);
    if (carrying || !found || !target.cells.length) return;
    const { widget } = target;
    const format = this.takeFormat(target, found);
    if (format) this.carryBrush(format, widget, target.cells[0]);
    else this.tell({ widget, text: TEXTS.brushTheme });
  }

  /* Whether the theme has the header bold. A cell we made light says nothing
     about that, but it is only ever made light where the theme does. */
  isHeaderBold(tableEl) {
    const weight = (el) => Number(this.win.getComputedStyle(el).fontWeight);
    const cells = Array.from(tableEl.rows[0].cells);
    const cellEl = cells.find((el) => !el.classList.contains('tc-light'));
    return !cellEl || weight(cellEl) - weight(this.view.contentDOM) >= 100;
  }

  /* A header colour from the theme has no name of ours, unless it happens to be
     one of our colours. It is read from the picture of a table without a
     category, because marking a cell changes the colour of the cell itself. */
  takeFormat({ tableEl, cells: [at] }, { getLine, table }) {
    const format = cellFormat(getLine, table, at, this.isHeaderBold(tableEl));
    const { palettes, gallery } = this.bar;
    const style = (el) => this.win.getComputedStyle(el);
    if (!format.themed) return format;
    const { card } = gallery.cards.find(({ id }) => id === null);
    const seen = style(card.querySelector('th')).backgroundColor;
    if (/^transparent$|, 0\)$/.test(seen)) return format;
    const { swatches } = palettes.bg;
    format.bg = COLORS.bg.find((name) => style(swatches[name]).backgroundColor === seen) || null;
    return format.bg ? format : null;
  }

  carryBrush(format, widget, source) {
    const stop = new AbortController();
    const on = (el, name, act) =>
      el.addEventListener(name, act, { capture: true, signal: stop.signal });
    let press = null;
    on(this.view.contentDOM, 'pointerdown', (evt) => {
      if (evt.button !== 0) return;
      const cell = evt.target.closest('.cm-table-widget :is(td, th)');
      if (!cell) {
        this.say(null);
        return;
      }
      const handle = !!evt.target.closest('.table-col-drag-handle, .table-row-drag-handle');
      press = { cell, handle, x: evt.clientX, y: evt.clientY };
    });
    on(this.win, 'pointerup', (evt) => {
      const done = press;
      press = null;
      if (!done) return;
      /* A handle marks its column when clicked and moves it when dragged. */
      if (done.handle && Math.hypot(evt.clientX - done.x, evt.clientY - done.y) > 4) return;
      /* Obsidian opens or marks the cells first. */
      this.win.setTimeout(() => this.useBrush(done.cell), 0);
    });
    on(this.win, 'pointercancel', () => {
      press = null;
    });
    on(this.win, 'keydown', (evt) => {
      if (evt.key !== 'Escape') return;
      evt.preventDefault();
      evt.stopPropagation();
      this.say(null);
    });
    this.brush = { format, widget, source, stop };
    setClass(this.bar.brush, 'is-active', true);
    setClass(this.view.scrollDOM, 'tc-brushing', true);
    this.say({
      widget,
      brush: true,
      text: TEXTS.brushAsk,
      actions: [{ label: TEXTS.cancel, onClick: () => this.say(null) }],
    });
  }

  dropBrush() {
    this.brush.stop.abort();
    this.brush = null;
    if (this.bar) setClass(this.bar.brush, 'is-active', false);
    setClass(this.view.scrollDOM, 'tc-brushing', false);
    this.view.contentDOM
      .querySelectorAll('.tc-brush-source')
      .forEach((el) => el.classList.remove('tc-brush-source'));
    this.schedule();
  }

  useBrush(pressed) {
    if (!this.brush) return;
    const { format } = this.brush;
    const target = this.currentTarget();
    const found = target && this.read(target.widget);
    const hit = (at) => target.tableEl.rows[at.row].cells[at.col] === pressed;
    if (!found || (pressed.isConnected && !target.cells.some(hit))) return;
    const { widget, cells } = target;
    this.target = null;
    this.say(null);
    /* The bar goes along to the table that was painted. */
    this.openedFor = widget;

    const texts = (getLine, table) =>
      cells.map(({ row, col }) => cellText(getLine, table, row, col));
    const paintCells = useFormat(format);
    const edits = paintCells(found.getLine, found.table, cells);
    const before = texts(found.getLine, found.table);
    const getLine = withEdits(found.getLine, edits);
    const after = texts(
      getLine,
      parseTableAt(getLine, this.view.state.doc.lines, found.table.start)
    );
    if (this.change(paintCells, target, found)) return;

    const again = { label: TEXTS.again, onClick: () => this.carryBrush(format, widget, null) };
    const undo = this.undoInTable(widget, restoreCells(cells, before, after));
    this.tell({ widget, text: TEXTS.brushDone, actions: edits.length ? [again, undo] : [again] });
  }

  /* The eraser is quickly hit by mistake and takes everything along, so the
     way back is offered right there. */
  clearTable() {
    const target = this.takeTarget();
    const found = target && this.read(target.widget);
    this.closePopups();
    this.say(null);
    if (!found) return;
    const { widget } = target;
    const edits = clearAll(found.getLine, found.table);
    if (!edits.length) return;
    const undo = this.undoInTable(widget, restoreTable(found.getLine, found.table));
    this.apply(edits, target, found);
    this.tell({ widget, text: TEXTS.cleared, actions: [undo] });
  }

  /* Takes back something in the table itself, "undoAction" something in the
     list of categories. */
  undoInTable(widget, restore) {
    return {
      label: TEXTS.undo,
      onClick: () => {
        const now = this.takeTarget();
        const there = now && now.widget === widget && this.read(widget);
        this.say(null);
        if (there) this.apply(restore(there.getLine, there.table), now, there);
      },
    };
  }

  /* The category takes over the look of this table. The table then has nothing
     of its own left and follows like all the others. */
  changeForAll() {
    const target = this.takeTarget();
    const found = target && this.read(target.widget);
    const look = found && tableLook(found.getLine, found.table);
    this.say(null);
    this.closePopups();
    if (!look || !look.category) return;
    const { id, name } = look.category;
    const entry = { id, ...(name ? { name } : {}), ...pickLook(look) };
    const before = this.plugin.entries;
    if (!this.plugin.store(putEntry(before, entry))) return;
    this.apply(setCategory(id)(found.getLine, found.table), target, found);
    this.sayChanged(target.widget, look.category, before);
  }

  sayChanged(widget, category, before) {
    this.sayWithCount(category.id, (count) => TEXTS.changed(nameOf(category), count), {
      widget,
      actions: [this.undoAction(before), this.doneAction()],
    });
  }

  undoAction(before) {
    return {
      label: TEXTS.undo,
      onClick: () => {
        this.say(null);
        this.plugin.store(before);
      },
    };
  }

  askName() {
    const target = this.takeTarget();
    this.closePopups();
    if (!target) return;
    const input = this.bar.el.ownerDocument.createElement('input');
    input.type = 'text';
    input.maxLength = 40;
    input.placeholder = TEXTS.name;
    input.setAttribute('aria-label', TEXTS.name);
    const close = () => {
      this.say(null);
      this.focusCell(target);
    };
    const save = () => {
      const name = input.value.trim().replace(/\s+/g, ' ');
      const problem = nameProblem(name);
      if (problem) {
        this.note.textEl.textContent = problem;
        input.focus();
        return;
      }
      this.saveAs(name, target);
      close();
    };
    input.addEventListener('input', () => {
      this.note.textEl.textContent = '';
    });
    input.addEventListener('keydown', (evt) => {
      if (evt.isComposing || !['Enter', 'Escape'].includes(evt.key)) return;
      evt.preventDefault();
      evt.stopPropagation();
      if (evt.key === 'Enter') save();
      else close();
    });
    this.say({
      widget: target.widget,
      input,
      actions: [
        { label: TEXTS.save, onClick: save },
        { label: TEXTS.cancel, onClick: close },
      ],
    });
    input.focus();
  }

  saveAs(name, target) {
    const found = target.widget.isConnected && this.read(target.widget);
    if (!found) return;
    const look = tableLook(found.getLine, found.table);
    const entry = { id: newId(name), name, ...pickLook(look) };
    if (!this.plugin.store(putEntry(this.plugin.entries, entry))) return;
    this.apply(setCategory(entry.id)(found.getLine, found.table), target, found);
  }

  /* Back from the name field into the cell that was open. */
  focusCell({ widget }) {
    const content = widget.querySelector('.cm-editor .cm-content');
    if (content) content.focus();
  }

  /* An own category is deleted, a changed ready-made one gets its first look
     back. Only the first leaves tables without a look, so only that asks. */
  askRemove() {
    const target = this.takeTarget();
    const found = target && this.read(target.widget);
    const category = found && tableLook(found.getLine, found.table).category;
    this.closePopups();
    if (!category) return;
    const { widget } = target;
    const before = this.plugin.entries;
    const remove = () => this.plugin.store(dropEntry(this.plugin.entries, category.id));
    if (!category.own) {
      if (remove()) this.sayChanged(widget, category, before);
      return;
    }
    this.sayWithCount(category.id, (count) => TEXTS.removeAsk(nameOf(category), count), {
      widget,
      actions: [
        {
          label: TEXTS.removeYes,
          onClick: () => {
            this.target = null;
            this.say(null);
            if (!remove()) return;
            const text = TEXTS.removed(nameOf(category));
            this.tell({ widget, text, actions: [this.undoAction(before)] });
          },
        },
        { label: TEXTS.cancel, onClick: () => this.say(null) },
      ],
    });
  }

  copyCategories() {
    const line = this.lineHere();
    if (line) copyToClipboard(line);
  }

  pasteCategories() {
    const line = this.lineHere();
    if (line) pasteFromClipboard(this.plugin, line);
  }

  /* The line next to this table, for what copying and pasting have to say. */
  lineHere() {
    const target = this.takeTarget();
    this.closePopups();
    if (!target) return null;
    const { widget } = target;
    return {
      say: (content) => this.say({ widget, ...content }),
      tell: (content) => this.tell({ widget, ...content }),
      undo: (before) => this.undoAction(before),
      close: () => {
        this.target = null;
        this.say(null);
      },
    };
  }

  /* The list of categories is a new one, from here or from another device. */
  categoriesChanged() {
    if (this.bar) this.drawCards(this.bar.gallery);
    this.schedule();
  }

  /* Marks the same cells again after Obsidian has drawn the table anew. Not
     part of its documented interface, so it may be missing one day. The
     marking is then gone after aligning, and nothing else. */
  markAgain({ widget, cells }) {
    const info = this.view.state.field(editorInfoField, false);
    const component = info && info.editor && info.editor.editorComponent;
    const table = component && component.tableCell && component.tableCell.table;
    if (!table || table.containerEl !== widget) return;
    if (typeof table.selectCells !== 'function' || typeof table.getCellAt !== 'function') return;
    const [first, last] = [cells[0], cells[cells.length - 1]].map((at) =>
      table.getCellAt(at.row, at.col)
    );
    if (first && last) table.selectCells(first, last);
  }

  apply(edits, target, { table }) {
    if (!edits.length) return;
    const { state } = this.view;
    const { doc } = state;
    const held = new Set();
    const changes = state.changes(
      edits.map((edit) => {
        const start = doc.line(edit.line + 1).from;
        if (edit.holdCursor) held.add(start + edit.from);
        return { from: start + edit.from, to: start + edit.to, insert: edit.insert };
      })
    );

    /* The selection goes along explicitly: without it Obsidian puts the
       cursor of an open cell back to the beginning. It has to lie inside
       that cell, or Obsidian drops the edit. */
    let { anchor, head } = state.selection.main;
    const entry = target.open && table.rows[target.open.row];
    const cell = entry && entry.cells[target.open.col];
    if (cell) {
      const start = doc.line(entry.line + 1).from;
      const outside = (pos) => pos < start + cell.from || pos > start + cell.to;
      if (outside(anchor) || outside(head)) anchor = head = start + cell.to;
    }
    const move = (pos) => changes.mapPos(pos, held.has(pos) ? -1 : 1);
    const selection = { anchor: move(anchor), head: move(head) };
    this.view.dispatch({ changes, selection, userEvent: OWN_EVENT });

    /* A new line of dashes redraws the table and closes the open cell. */
    if (cell && edits.some((edit) => edit.line === table.start + 1)) {
      this.view.focus();
      this.view.dispatch({ selection });
      if (target.marked) this.markAgain(target);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Shared by the bar and the settings                                  */
/* ------------------------------------------------------------------ */

/* A real table of three by three, dressed like the ones in the note. */
function previewTable(doc, category) {
  const tableEl = doc.createElement('table');
  tableEl.className = 'tc-preview';
  tableEl.setAttribute('aria-hidden', 'true');
  const parts = [tableEl.createTHead(), tableEl.createTBody()];
  for (let r = 0; r < 4; r++) {
    const rowEl = parts[r ? 1 : 0].insertRow();
    for (let c = 0; c < 3; c++) rowEl.appendChild(doc.createElement(r ? 'td' : 'th'));
  }
  dress(tableEl, category || {});
  return tableEl;
}

/* "line" is where the answer shows: next to the table or in the settings.
   say() asks, tell() only reports, undo() makes the button that brings an
   older list back, close() takes the line away.

   The clipboard is asked for at the main window, also for a note in a window
   of its own: Obsidian puts its own way to the clipboard there. */
async function copyToClipboard(line) {
  const list = ownCategories();
  if (!list.length) {
    line.tell({ text: TEXTS.copyNone });
    return;
  }
  try {
    await navigator.clipboard.writeText(writeClip(list));
  } catch (e) {
    line.tell({ text: TEXTS.clipboardFailed });
    return;
  }
  line.tell({ text: TEXTS.copied(list.length) });
}

/* Adds what is new. What is here with another look is asked about first. */
async function pasteFromClipboard(plugin, line) {
  let text;
  try {
    text = await navigator.clipboard.readText();
  } catch (e) {
    line.tell({ text: TEXTS.clipboardFailed });
    return;
  }
  const list = readClip(text);
  const { fresh, other } = sortClip(list);
  if (!fresh.length && !other.length) {
    line.tell({ text: list.length ? TEXTS.pasteSame : TEXTS.pasteNone });
    return;
  }
  const add = (replaced) => {
    const before = plugin.entries;
    line.close();
    const added = [...replaced, ...fresh];
    if (added.length && !plugin.store(added.reduce(putEntry, before))) return;
    line.tell({
      text: TEXTS.pasted(fresh.length, replaced.length),
      actions: added.length ? [line.undo(before)] : [],
    });
  };
  if (!other.length) {
    add([]);
    return;
  }
  const names = other.slice(0, 3).map(nameOf);
  line.say({
    text: TEXTS.pasteAsk(names, other.length - names.length),
    actions: [
      { label: TEXTS.replace, onClick: () => add(other) },
      { label: TEXTS.keep, onClick: () => add([]) },
    ],
  });
}

/* ------------------------------------------------------------------ */
/* Settings: how to start, the categories, taking them along           */
/* ------------------------------------------------------------------ */

/* Everything here can also be done at a table. The page is there so that it
   can be found at all: a new user looks under Settings first. Colors are set
   at a table, where the result is in sight. */
class CategorySettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
    this.parts = null;
    this.lines = [];
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass('tc-settings');
    this.lines = [];
    this.help = this.addHelp();

    const section = (title, how) => {
      const { list, count, end } = this.addGroup(title, how);
      return { list, count, line: this.addLine(end) };
    };
    const ready = section(TEXTS.readyTitle, { fold: 'open', help: () => this.toggleHelp() });
    const own = section(TEXTS.ownTitle, { fold: 'open' });

    const takeGroup = this.addGroup(TEXTS.takeTitle);
    const take = new Setting(takeGroup.list).setDesc(TEXTS.takeHint);
    const takeLine = this.addLine(takeGroup.end);
    take
      .addButton((button) =>
        button
          .setButtonText(TEXTS.copy)
          .setTooltip(TEXTS.copyHint)
          .onClick(() => copyToClipboard(takeLine))
      )
      .addButton((button) =>
        button
          .setButtonText(TEXTS.paste)
          .setTooltip(TEXTS.pasteHint)
          .onClick(() => pasteFromClipboard(this.plugin, takeLine))
      );
    containerEl.createDiv({
      cls: 'setting-item-description tc-version',
      text: TEXTS.version(this.plugin.manifest.version),
    });

    this.parts = { ready, own };
    this.drawLists();
  }

  /* A group like those on Obsidian's own pages, built only from what
     SettingGroup offers to plugins (since Obsidian 1.11.0). Hands back the
     place for the rows, the number next to the heading and the place for the
     line: right after the rows, inside the group, because between two groups
     it would take the space above the second heading.
     "fold" ('open' or 'closed') lets the heading open and close the rows,
     "help" puts the question mark into the heading. */
  addGroup(title, { fold, help } = {}) {
    const group = new SettingGroup(this.containerEl);
    const list = group.listEl;
    /* Built with Obsidian's createFragment: the settings may open in a
       window of their own, and a fragment made there is not taken as one. */
    let heading = null;
    const text = createFragment((frag) => {
      heading = frag.createSpan({ cls: 'tc-heading' });
    });
    heading.createSpan({ text: title });
    const count = heading.createSpan({ cls: 'tc-count' });
    if (fold) {
      const arrow = createSpan({ cls: 'tc-fold-arrow' });
      heading.prepend(arrow);
      heading.addClass('tc-fold');
      heading.setAttribute('role', 'button');
      heading.tabIndex = 0;
      const turn = (open) => {
        setClass(list, 'tc-folded', !open);
        heading.setAttribute('aria-expanded', String(open));
        setIcon(arrow, open ? 'lucide-chevron-down' : 'lucide-chevron-right');
      };
      turn(fold === 'open');
      heading.addEventListener('click', () => turn(list.classList.contains('tc-folded')));
      heading.addEventListener('keydown', (evt) => {
        if (evt.key !== 'Enter' && evt.key !== ' ') return;
        evt.preventDefault();
        turn(list.classList.contains('tc-folded'));
      });
    }
    group.setHeading(text);
    if (help) {
      group.addExtraButton((button) =>
        button.setIcon('lucide-help-circle').setTooltip(TEXTS.help).onClick(help)
      );
    }
    return { list, count, end: list.parentElement };
  }

  /* How to start, at the top and closed until the question mark opens it:
     spelled out on the page it took more room than the categories. */
  addHelp() {
    const el = this.containerEl.createDiv({ cls: 'tc-help' });
    el.createDiv({ cls: 'tc-help-title', text: TEXTS.startTitle });
    const steps = el.createEl('ol');
    TEXTS.startSteps.forEach((step) => steps.createEl('li', { text: step }));
    const foot = el.createDiv({ cls: 'tc-help-foot' });
    const close = foot.createEl('button', { text: TEXTS.close });
    close.addEventListener('click', () => this.toggleHelp());
    return el;
  }

  toggleHelp() {
    if (this.help) this.help.toggleClass('is-shown', !this.help.hasClass('is-shown'));
  }

  hide() {
    this.parts = null;
    this.help = null;
    this.editing = null;
    this.lines = [];
    this.counting = null;
    this.containerEl.empty();
  }

  /* After any change, made here, at a table or on another device. A line that
     is open stays, so that "Undo" is still there. */
  drawLists() {
    if (!this.parts) return;
    const { ready, own } = this.parts;
    ready.list.empty();
    own.list.empty();
    const rows = new Map();
    for (const category of categories) {
      const where = category.own ? own : ready;
      rows.set(category.id, this.addRow(where, category));
    }
    const editing = this.editing && categories.find(({ id }) => id === this.editing.id);
    if (editing) rows.get(editing.id).settingEl.after(this.buildEditor(editing));
    else this.editing = null;
    /* An opened category moves to the top of the page, or its fields would
       open out of sight below a row at the bottom. A closed one stays in
       sight, though the page got shorter. */
    const moved = this.reveal && rows.get(this.reveal.id);
    if (moved) {
      const block = this.reveal.open ? 'start' : 'nearest';
      moved.settingEl.scrollIntoView({ block, behavior: this.reveal.open ? 'smooth' : 'auto' });
    }
    this.reveal = null;
    const owned = categories.filter((category) => category.own).length;
    ready.count.textContent = String(categories.length - owned);
    own.count.textContent = String(owned);
    if (!owned) {
      new Setting(own.list).setDesc(TEXTS.copyNone).settingEl.addClass('tc-empty');
    }
    new Setting(own.list).addButton((button) =>
      button.setButtonText(TEXTS.newCategory).onClick(() => this.addCategory(null))
    ).settingEl.addClass('tc-new');
    const asked = {};
    this.counting = asked;
    this.plugin.tableCounts().then((counts) => {
      if (this.counting !== asked) return;
      rows.forEach((row, id) => row.setDesc(TEXTS.inTables(counts.get(id) || 0)));
    });
  }

  addRow({ list, line }, category) {
    const row = new Setting(list).setName(nameOf(category));
    row.settingEl.addClass('tc-row');
    row.settingEl.prepend(previewTable(list.ownerDocument, category));
    const editing = !!this.editing && this.editing.id === category.id;
    row.settingEl.toggleClass('is-editing', editing);
    row.addExtraButton((button) => {
      button
        .setIcon('lucide-pencil')
        .setTooltip(TEXTS.edit)
        .onClick(() => this.toggleEdit(category));
      button.extraSettingsEl.toggleClass('is-active', editing);
    });
    row.addExtraButton((button) =>
      button
        .setIcon('lucide-copy')
        .setTooltip(TEXTS.copyAs)
        .onClick(() => this.addCategory(category))
    );
    if (category.changed) {
      row.nameEl.createSpan({ cls: 'tc-badge', text: TEXTS.changedBadge });
      row.addExtraButton((button) =>
        button
          .setIcon('lucide-undo-2')
          .setTooltip(TEXTS.resetHint)
          .onClick(() => this.reset(line, category))
      );
    }
    if (category.own) {
      row.addExtraButton((button) =>
        button
          .setIcon('lucide-trash-2')
          .setTooltip(TEXTS.remove)
          .onClick(() => this.askRemove(line, category))
      );
    }
    return row;
  }

  /* A ready-made category gets its first look back. */
  reset(line, category) {
    const before = this.plugin.entries;
    line.close();
    if (!this.plugin.store(dropEntry(before, category.id))) return;
    const said = line.tell({
      text: TEXTS.changed(nameOf(category), null),
      actions: [line.undo(before)],
    });
    this.fillCount(line, said, category.id, (count) => TEXTS.changed(nameOf(category), count));
  }

  askRemove(line, category) {
    const name = nameOf(category);
    const said = line.say({
      text: TEXTS.removeAsk(name, null),
      actions: [
        {
          label: TEXTS.removeYes,
          onClick: () => {
            const before = this.plugin.entries;
            line.close();
            if (!this.plugin.store(dropEntry(before, category.id))) return;
            line.tell({ text: TEXTS.removed(name), actions: [line.undo(before)] });
          },
        },
        { label: TEXTS.cancel, onClick: () => line.close() },
      ],
    });
    this.fillCount(line, said, category.id, (count) => TEXTS.removeAsk(name, count));
  }

  /* Opens the look of a category below its row, or closes it again. Every
     click is saved at once and every table follows; "Cancel" brings back the
     list from before. Opening another one keeps what was done. */
  toggleEdit(category) {
    const open = this.editing && this.editing.id === category.id;
    this.closeLines();
    this.editing = open
      ? null
      : { id: category.id, before: this.plugin.entries, name: nameOf(category), problem: '' };
    this.reveal = { id: category.id, open: !open };
    this.drawLists();
  }

  /* A new category of one's own, open for its name and look: blue to start
     with, or a copy of "source". "Cancel" takes it away again. */
  addCategory(source) {
    const before = this.plugin.entries;
    const name = freeName(source ? TEXTS.copyName(nameOf(source)) : TEXTS.newCategory);
    const look = source ? pickLook(source) : { head: 'solid-blue', body: 'none' };
    const id = newId(name);
    this.closeLines();
    this.editing = { id, before, name, problem: '' };
    this.reveal = { id, open: true };
    if (!this.plugin.store([...before, { id, name, ...look }])) {
      this.editing = null;
      this.reveal = null;
      return;
    }
    const input = this.containerEl.querySelector('.tc-editor input[type="text"]');
    if (input) {
      input.focus({ preventScroll: true });
      input.select();
    }
  }

  buildEditor(category) {
    const edit = this.editing;
    const doc = this.containerEl.ownerDocument;
    const el = doc.createElement('div');
    el.className = 'tc-editor';
    const preview = previewTable(doc, category);
    preview.classList.add('tc-editor-preview');
    el.appendChild(preview);
    let problemEl = null;
    if (category.own) {
      new Setting(el).setName(TEXTS.name).addText((text) => {
        text.setValue(edit.name).onChange((value) => {
          edit.name = value;
          edit.problem = '';
          problemEl.textContent = '';
        });
        text.inputEl.maxLength = 40;
        /* Only Enter: Escape belongs to Obsidian, it closes the settings. */
        text.inputEl.addEventListener('keydown', (evt) => {
          if (evt.isComposing || evt.key !== 'Enter') return;
          evt.preventDefault();
          this.finishEdit(category);
        });
      });
    }
    const colors = (label, area, names) => {
      const setting = new Setting(el).setName(label);
      setting.settingEl.addClass('tc-colors');
      for (const name of names) {
        const plain = name === 'none';
        const swatch = setting.controlEl.createEl('button', {
          cls: ['tc-swatch', plain ? 'tc-swatch-none' : `tc-swatch-bg-${name}`],
        });
        swatch.setAttribute('aria-label', plain ? TEXTS.noColor : TEXTS[name]);
        if (plain) setIcon(swatch, 'lucide-x');
        swatch.toggleClass('is-active', category[area] === name);
        swatch.addEventListener('click', () => this.changeLook(category, { [area]: name }));
      }
    };
    colors(TEXTS.editHead, 'head', ['none', ...SOLID, ...SOFT]);
    colors(TEXTS.editCells, 'body', ['none', ...SOFT]);
    for (const key of Object.keys(SWITCHES)) {
      new Setting(el)
        .setName(TEXTS[key])
        .setDesc(TEXTS[`${key}Hint`])
        .addToggle((toggle) =>
          toggle.setValue(!!category[key]).onChange((on) => this.changeLook(category, { [key]: on }))
        );
    }
    const foot = el.createDiv({ cls: 'tc-editor-foot' });
    problemEl = foot.createSpan({ cls: 'tc-editor-problem', text: edit.problem });
    if (category.changed) {
      foot.createEl('button', { text: TEXTS.editOriginal }).addEventListener('click', () => {
        this.plugin.store(dropEntry(this.plugin.entries, category.id));
      });
    }
    foot.createEl('button', { text: TEXTS.cancel }).addEventListener('click', () => this.cancelEdit());
    const done = foot.createEl('button', { cls: 'mod-cta', text: TEXTS.done });
    done.addEventListener('click', () => this.finishEdit(category));
    edit.showProblem = (text) => {
      edit.problem = text;
      problemEl.textContent = text;
    };
    return el;
  }

  changeLook(category, patch) {
    this.plugin.store(putEntry(this.plugin.entries, editEntry(category, patch)));
  }

  cancelEdit() {
    const { before } = this.editing;
    this.editing = null;
    if (before === this.plugin.entries) this.drawLists();
    else this.plugin.store(before);
  }

  /* The id stays when the name changes, so every table keeps its category. */
  finishEdit(category) {
    const edit = this.editing;
    const old = nameOf(category);
    const name = category.own ? edit.name.trim().replace(/\s+/g, ' ') : old;
    const problem = category.own ? nameProblem(name, category.id) : '';
    if (problem) {
      edit.showProblem(problem);
      return;
    }
    this.editing = null;
    const before = this.plugin.entries;
    const entry = before.find((one) => one && one.id === category.id);
    if (name === old || !entry) {
      this.drawLists();
      return;
    }
    if (!this.plugin.store(putEntry(before, { ...entry, name }))) return;
    const { line } = this.parts.own;
    line.tell({ text: TEXTS.renamed(old, name), actions: [line.undo(before)] });
  }

  /* The number of tables takes a moment, the rest of the line does not wait. */
  fillCount(line, said, id, makeText) {
    this.plugin.countTables(id).then((count) => {
      if (line.shown === said) said.textEl.textContent = makeText(count);
    });
  }

  /* A line for questions and answers, like the one next to the bar. Only one
     is open at a time. */
  addLine(parent) {
    const el = parent.createDiv({ cls: 'tc-note' });
    const done = { label: TEXTS.done, main: true, onClick: () => line.close() };
    const line = {
      shown: null,
      say: (content) => this.show(line, el, content),
      tell: ({ text, actions = [] }) => line.say({ text, actions: [...actions, done] }),
      undo: (before) => ({
        label: TEXTS.undo,
        onClick: () => {
          line.close();
          this.plugin.store(before);
        },
      }),
      close: () => line.say(null),
    };
    this.lines.push(line);
    return line;
  }

  show(line, el, content) {
    if (content) this.lines.forEach((other) => other !== line && other.shown && other.close());
    el.empty();
    line.shown = content;
    el.toggleClass('is-shown', !!content);
    if (!content) return null;
    if (content.input) el.appendChild(content.input);
    content.textEl = el.createSpan({ cls: 'tc-note-text', text: content.text || '' });
    const main = content.actions.find((action) => action.main) || content.actions[0];
    content.actions.forEach((action) => {
      const button = el.createEl('button', { cls: 'tc-button', text: action.label });
      button.toggleClass('is-main', action === main);
      button.addEventListener('click', action.onClick);
    });
    return content;
  }

  /* The list came in changed from another device: what a line offers may no
     longer fit. */
  closeLines() {
    this.lines.forEach((line) => line.shown && line.close());
  }
}

/* ------------------------------------------------------------------ */
/* Plugin                                                              */
/* ------------------------------------------------------------------ */

class TableCategoriesPlugin extends Plugin {
  async onload() {
    this.watchers = new Set();
    this.sections = new WeakMap();
    this.timers = [];
    await this.readCategories();
    this.settingTab = new CategorySettings(this.app, this);
    this.addSettingTab(this.settingTab);

    const plugin = this;
    this.registerEditorExtension([
      hideMarks,
      guardMarks,
      ViewPlugin.define((view) => new TableWatcher(view, plugin)),
    ]);

    /* Reading view. Comments never reach its HTML, so the marks are read
       from the note's text. It also keeps a section as it is when only a
       comment changed, hence the second look on the events below. */
    this.registerMarkdownPostProcessor((el, ctx) => {
      if (!el.querySelector('table') || el.closest('.cm-table-widget')) return undefined;
      this.sections.set(el, ctx);
      el.classList.add('tc-section');
      return this.paintSection(el);
    });
    const again = () => this.refreshSoon();
    this.registerEvent(this.app.workspace.on('layout-change', again));
    this.registerEvent(this.app.workspace.on('active-leaf-change', again));
    this.registerEvent(this.app.vault.on('modify', again));
  }

  onunload() {
    this.timers.forEach((timer) => window.clearTimeout(timer));
    this.documents().forEach((doc) => {
      unpaint(doc);
      doc.querySelectorAll('.tc-section').forEach((el) => el.classList.remove('tc-section'));
    });
  }

  /* Obsidian hands out null for a missing file and undefined for one it could
     not read. Saving over the second would wipe out every category in it. */
  async readCategories() {
    const data = await this.loadData();
    this.readable = data !== undefined;
    this.data = data && typeof data === 'object' ? data : {};
    this.entries = Array.isArray(this.data.categories) ? this.data.categories : [];
    useCategories(this.entries);
    if (!this.readable) new Notice(TEXTS.unreadable);
  }

  /* The file came in changed from another device. */
  async onExternalSettingsChange() {
    await this.readCategories();
    this.watchers.forEach((watcher) => watcher.say(null));
    this.settingTab.closeLines();
    this.categoriesChanged();
  }

  /* Takes over a new list, shows it everywhere and writes it down. The lists
     themselves are never changed, so an old one is good for going back. */
  store(entries) {
    if (!this.readable) {
      new Notice(TEXTS.unreadable);
      return false;
    }
    this.entries = entries;
    this.data = { ...this.data, version: 1, categories: entries };
    useCategories(entries);
    this.categoriesChanged();
    this.saveData(this.data).catch(() => new Notice(TEXTS.notSaved));
    return true;
  }

  categoriesChanged() {
    this.watchers.forEach((watcher) => watcher.categoriesChanged());
    this.settingTab.drawLists();
    this.refreshSoon();
  }

  async countTables(id) {
    return (await this.tableCounts()).get(id) || 0;
  }

  /* How many tables in the vault have each category. Notes that are open count
     as they are on screen, the others as they are on disk. */
  async tableCounts() {
    const texts = new Map();
    this.app.workspace.iterateAllLeaves(({ view }) => {
      if (view && view.file && view.editor) texts.set(view.file.path, view.editor.getValue());
    });
    const counts = new Map();
    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!texts.has(file.path)) {
        const { sections } = this.app.metadataCache.getFileCache(file) || {};
        if (!sections || !sections.some(({ type }) => type === 'table')) continue;
        texts.set(file.path, await this.app.vault.cachedRead(file));
      }
      const lines = texts.get(file.path).split('\n');
      const getLine = (n) => lines[n];
      for (const table of findTables(getLine, lines.length, 0, lines.length - 1)) {
        const id = tableRules(readCells(getLine, table)).cat;
        if (id) counts.set(id, (counts.get(id) || 0) + 1);
      }
    }
    return counts;
  }

  documents() {
    const docs = new Set([document]);
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view && leaf.view.containerEl) docs.add(leaf.view.containerEl.ownerDocument);
    });
    return docs;
  }

  /* Returns a promise if the note has to be read first. */
  paintSection(el) {
    const ctx = this.sections.get(el);
    if (!ctx) return undefined;
    const tableEls = Array.from(el.querySelectorAll('table'));
    const info = ctx.getSectionInfo(el);
    if (!info) return this.paintFromNote(ctx.sourcePath, tableEls);
    const lines = info.text.split('\n');
    const getLine = (n) => lines[n];
    const tables = findTables(getLine, lines.length, info.lineStart, info.lineEnd);
    tableEls.forEach((tableEl, n) => {
      if (tables[n]) paint(tableEl, tableEl, getLine, tables[n]);
    });
    return undefined;
  }

  /* For a PDF Obsidian draws the whole note in one go and does not say which
     lines a table came from. It waits for this before it prints. */
  async paintFromNote(path, tableEls) {
    const file = this.app.vault.getFileByPath(path);
    if (!file) return;
    const drawn = tableEls.map((tableEl) =>
      Array.from(tableEl.rows, (rowEl) => Array.from(rowEl.cells, drawnText))
    );
    const lines = (await this.app.vault.cachedRead(file)).split('\n');
    const getLine = (n) => lines[n];
    const tables = findTables(getLine, lines.length, 0, lines.length - 1);
    pairTables(getLine, tables, drawn).forEach((table, n) => {
      if (table) paint(tableEls[n], tableEls[n], getLine, table);
    });
  }

  /* Twice, because Obsidian reads the changed note again in its own time. */
  refreshSoon() {
    this.timers.forEach((timer) => window.clearTimeout(timer));
    this.timers = [60, 500].map((wait) =>
      window.setTimeout(() => {
        this.watchers.forEach((watcher) => watcher.schedule());
        this.documents().forEach((doc) =>
          doc.querySelectorAll('.tc-section').forEach((el) => this.paintSection(el))
        );
      }, wait)
    );
  }
}

module.exports = TableCategoriesPlugin;
