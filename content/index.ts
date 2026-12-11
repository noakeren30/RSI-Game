import messages from './messages.json';
import quiz from './quiz.json';
import bosses from './bosses.json';
import sectors from './sectors.json';
import { parseContent } from './schema';

/** All game content, validated once at start-up. */
export const content = parseContent({ messages, quiz, bosses, sectors });
