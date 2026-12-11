/* global URL, console */
// Wave 19: writes content/locales/template.json, every translatable string in English.
// Copy it to content/locales/<code>.json, set "lang" and "name", and translate the values.
import { readFileSync, writeFileSync } from 'node:fs';

const read = (f) => JSON.parse(readFileSync(new URL(`../content/${f}.json`, import.meta.url)));
const pick = (o, keys) =>
  Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const byId = (list, keys) => Object.fromEntries(list.map((x) => [x.id, pick(x, keys)]));

const template = {
  lang: 'xx',
  name: 'Language name',
  messages: byId(read('messages'), ['label', 'text', 'lesson', 'scan', 'from']),
  quiz: byId(read('quiz'), ['question', 'answers', 'explain']),
  bosses: byId(read('bosses'), ['name', 'title', 'intro', 'lesson']),
  sectors: byId(read('sectors'), ['name']),
};
writeFileSync(
  new URL('../content/locales/template.json', import.meta.url),
  JSON.stringify(template, null, 2) + '\n',
);
console.log(
  `Wrote content/locales/template.json (${Object.keys(template.messages).length} cards).`,
);
