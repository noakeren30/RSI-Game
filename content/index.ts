import messages from './messages.json';
import quiz from './quiz.json';
import bosses from './bosses.json';
import sectors from './sectors.json';
import { parseContent } from './schema';
import { localize, type LanguagePack } from './i18n';

/** Wave 19: language packs in content/locales/ (the English template is left out). */
const packs = import.meta.glob<LanguagePack>(['./locales/*.json', '!./locales/template.json'], {
  eager: true,
  import: 'default',
});

/** The language asked for with `?lang=xx`, if there's a pack for it. */
function chosenPack(): LanguagePack | null {
  if (typeof location === 'undefined') return null;
  const lang = new URLSearchParams(location.search).get('lang');
  return Object.values(packs).find((p) => p.lang === lang) ?? null;
}

const english = parseContent({ messages, quiz, bosses, sectors });
const pack = chosenPack();

/** All game content, validated once at start-up (and translated, when a pack is chosen). */
export const content = pack ? localize(english, pack) : english;
/** The language of the content in play. */
export const contentLang = pack?.lang ?? 'en';
