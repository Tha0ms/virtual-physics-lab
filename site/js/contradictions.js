// Finds things in a write-up that are wrong or unsafe: a meter wired the wrong way, a step that spoils the readings, a conclusion the wrong way round.
// It only speaks up when the words are clear. Anything it isn't sure of, it leaves alone.
import { TRENDS } from './practicals/trends.js';

const NOT = String.raw`(?:do not|don['’]?t|does not|doesn['’]?t|did not|didn['’]?t|should not|shouldn['’]?t|must not|mustn['’]?t|need not|needn['’]?t|cannot|can['’]?t|won['’]?t|will not|never|not|no|without|avoid\w*|rather than|instead of|no need to|wrong(?:ly)?(?: to)?|incorrect(?:ly)?(?: to)?|dangerous(?: to)?|unsafe(?: to)?)`;
const no = new RegExp(String.raw`\b${NOT}\b`, 'i');
/** Is this said as something to do, not something to avoid? Looks back as far as the start of the clause. */
const asserted = (s, at) => { const back = s.slice(0, at).split(/[,;:]|\b(?:but|and then|then|so)\b/i).at(-1); return !no.test(back) && !/\b(if|otherwise|in case|could|might|risk|error|would)\b/i.test(back); };
const find = (s, re) => { const m = s.match(re); return m && asserted(s, m.index) ? m : null; };

// ------------------------------------------------------------------ meters
/** "Connect the ammeter in parallel": which meter each "series" or "parallel" belongs to. */
function meters(s) {
  const out = [];
  for (const m of s.matchAll(/\b(in )?(series|parallel)\b/gi)) {
    const back = s.slice(0, m.index), names = [...back.matchAll(/\b(ammeter|voltmeter)s?\b/gi)], last = names.at(-1); if (!last) continue;
    const between = back.slice(last.index + last[0].length); if (between.length > 45 || /[;:]|\b(then|resistors|lamps|bulbs|cells|components|circuits?|while|whereas|measure|read)\b/i.test(between)) continue;
    if (no.test(between) || !asserted(s, last.index)) continue;
    // "the ammeter and voltmeter in parallel" is about both, so leave it alone
    if (names.length > 1 && /^[\s,]*(and|&)\s+(the |a |an )?$/i.test(back.slice(names.at(-2).index + names.at(-2)[0].length, last.index))) continue;
    const which = last[1].toLowerCase(), how = m[2].toLowerCase();
    if (which === 'ammeter' && how === 'parallel') out.push('An ammeter goes in series. In parallel it’s almost a short circuit, because its resistance is so small.');
    if (which === 'voltmeter' && how === 'series') out.push('A voltmeter goes in parallel. In series its huge resistance stops almost all the current.');
  }
  if (find(s, /\bammeter\b(?: (?:is|was|should be|goes|connected|placed|put|wired))* across\b/i)) out.push('An ammeter goes in series, not across a component. Its resistance is so small that it would short it out.');
  return out;
}

// ----------------------------------------------------------- spoiled steps
// [what is said, what to say back]. These look for good practice being turned down.
const STEP = String.raw`\b(?:do not|don['’]?t|never|without|no need to|not necessary to|needn['’]?t|need not|did not|didn['’]?t|should not|shouldn['’]?t|not bother\w*(?: to| with)?|there(?:['’]s| is) no point(?: in)?)\s+(?:\w+\s+){0,2}?`;
const SPOILED = [
  [new RegExp(`${STEP}(?:wait|let\\b[^.]*\\bsettle|allow\\w*\\b[^.]*\\bsettle)(?!\\w*\\s+(?:too|so|very|more|for more|long|any longer))`, 'i'), 'You need to wait for things to settle before you take a reading.'],
  [new RegExp(`${STEP}(?:repeat\\w*|tak(?:e|ing) (?:a |the )?(?:repeats?|mean|average)|calculat\\w+ (?:a |the )?(?:mean|average)|averag\\w+)`, 'i'), 'Repeat the readings and find a mean. It shows up mistakes and reduces the effect of random errors.'],
  [new RegExp(`${STEP}(?:keep\\w*|control\\w*)\\b[^.;,]{0,60}\\b(?:the same|constant|fixed|unchanged)`, 'i'), 'The control variables have to stay the same, or it isn’t a fair test.'],
  [new RegExp(`${STEP}(?:control\\w*)\\s+(?:the |any |other )*variables?`, 'i'), 'The control variables have to stay the same, or it isn’t a fair test.'],
  [new RegExp(`${STEP}(?:check\\w*|zero\\w*|correct\\w*)\\b[^.;,]{0,40}\\bzero`, 'i'), 'Check the zero first, or every reading will be out by the same amount.'],
  [new RegExp(`${STEP}stir\\w*`, 'i'), 'Stir it, so the thermometer reads the temperature of all of it.'],
  [new RegExp(`${STEP}(?:measur\\w+|subtract\\w*|record\\w*)\\b[^.;,]{0,20}\\bbackground`, 'i'), 'Measure the background count and take it away, or every count rate is too high.'],
  [/\b(?:chang(?:e|ing)|vary(?:ing)?)\s+(?:all|everything|several|two|both)\b[^.]{0,30}\b(?:at once|at the same time|together|variables)/i, 'Change one thing at a time, or you can’t tell which one had the effect.'],
];
const UNSAFE = [
  [/\b(?:until|till|so that)\s+(?:the |it |a )*(?:spring|wire|string|elastic|rubber band|it)?\s*(?:snaps?|breaks?|fails)\b/i, 'Don’t load it until it breaks. The end can fly up and the masses can fall.'],
  [/\b(?:look|stare|staring|looking|gaze)\w*\s+(?:straight |directly |right )*(?:into|at|down)\s+(?:the )?(?:laser|beam)\b/i, 'Never look into a laser beam. It can damage your eye for good.'],
  [new RegExp(`${STEP}(?:wear\\w*|put(?:ting)? on|us(?:e|ing))\\s+(?:any |the |my |your |safety |eye )*(?:goggles|specs|spectacles|glasses|protection|gloves|tongs)`, 'i'), 'Wear the protection this practical needs.'],
  [/\b(?:take|taking|took|remove|removing)\s+(?:off )?(?:the |my |your |our )*(?:safety )*(?:goggles|specs|spectacles)(?: off)?\b/i, 'Keep your safety specs on until everything is put away.'],
  [new RegExp(`${STEP}(?:clamp\\w*)`, 'i'), 'Clamp the stand to the bench, so it can’t topple.'],
  [new RegExp(`${STEP}(?:switch\\w*|turn\\w*)\\s+(?:it |the \\w+(?: \\w+)? )?off\\b(?![^.;,]*\\b(?:until|till|before|too|yet)\\b)`, 'i'), 'Switch off between readings. A current left on heats the wire and changes its resistance.'],
  [/\b(?:touch|hold|pick up|handle|picking up|touching|holding|handling)\w*\s+(?:the )?(?:hot|radioactive|source)\b[^.;,]{0,40}\b(?:hand|hands|fingers?|bare)\b/i, 'Use tongs, and keep it away from your body.'],
  [/\b(?:point|aim)\w*\s+(?:the )?(?:source|laser|beam)\s+(?:at|towards)\s+(?:a |my |your |the |other )*(?:person|people|friend|partner|face|eyes?|students?|someone)\b/i, 'Never point it at anyone.'],
];
// Only true of some practicals: [practicals, what is said, what to say back].
const WIRES = ['g-resistance', 'a5-resistivity'], SPRINGS = ['a7-mass-spring', 'e-unknown-mass'], SWINGS = [...SPRINGS, 'a7-pendulum'];
const LOCAL = [
  [WIRES, /\b(?:leave|leaving|left|keep|keeping|kept)\s+(?:the )?(?:\w+ ){0,3}(?:switched |turned )?on\b(?![^.;,]*\b(?:briefly|short|only)\b)/i, 'Switch off between readings. A current left on heats the wire and changes its resistance.'],
  [WIRES, /\b(?:[6-9]|1\d|2\d|2[0-9]{2})(?:\.\d+)?\s?(?:v|volts?)\b/i, 'Use a small voltage, about 1 to 2 V. More than that heats the wire and could burn you.'],
  [SWINGS, /\b(?:time|measure|record)\w*\s+(?:just |only )*(?:one|1|a single)\s+(?:complete |full )*(?:oscillation|swing|bounce)s?\b(?![^.]*\b(?:not|error|too short)\b)/i, 'Time at least 10 oscillations and divide. Your reaction time is too big a part of just one.'],
  [['a7-pendulum'], /\b(?:large|big|wide|huge)\s+(?:angle|amplitude|swing)/i, 'Keep the swing small, under about 10°. The equation only works for small angles.'],
  [['a7-pendulum'], /\b(?:to|from)\s+the\s+(?:top|bottom)\s+of\s+the\s+bob\b/i, 'Measure to the centre of the bob.'],
  [['a12-inverse-square', 'e-gamma-absorption', 'a-half-life'], /\bignor\w+\s+(?:the )?background/i, 'Measure the background count and take it away, or every count rate is too high.'],
  [['g-shc', 'e-latent-heat'], new RegExp(`${STEP}(?:insulat\\w*|lag\\b|lagging|wrap\\w*)`, 'i'), 'Insulate it, or energy escapes to the room and your answer is wrong.'],
  [['g-waves', 'g-string-waves', 'a1-stationary-waves'], /\b(?:measure|use)\w*\s+(?:just |only )+(?:one|1|a single)\s+wave(?:length)?\b/i, 'Measure across several waves and divide, to reduce the uncertainty.'],
  [['g-refraction', 'g-reflection'], /^(?!.*\bnormal\b).*\bangles?\b[^.;,]{0,40}\b(?:from|to|with|between)\b[^.;,]{0,25}\b(?:surface|mirror|edge|face)\b/i, 'Measure angles from the normal, not from the surface.'],
];

// ------------------------------------------------------- which way it goes
const UP = String.raw`increas\w*|ris(?:e|es|ing)|rose|goes up|go up|went up|gets? (?:bigger|larger|greater|higher|longer|faster|hotter)|doubles?|grows?|(?:bigger|larger|greater|higher|longer|more|faster|hotter)\b`, DOWN = String.raw`decreas\w*|reduc(?:es|ed)|falls?|fell|drops?|dropped|goes down|go down|went down|gets? (?:smaller|lower|less|shorter|slower|cooler)|halves|shrinks?|(?:smaller|lower|less|shorter|slower|cooler)\b`;
const WAYS = new RegExp(String.raw`\b(?:(${UP})|(${DOWN}))`, 'gi');
/** For each thing it says: +1 both go the same way, −1 opposite ways. null if it doesn't clearly say. */
function ways(said) {
  if (/\binversely\b/i.test(said)) return [-1];
  // "drop height" and "more slowly" have direction words in them, but don't say which way anything goes
  const s = said.replace(/,?\s*\b(?:because|since|due to)\b.*/i, '').replace(/\bat constant \w+/gi, '').replace(/\b(?:drop height|fall(?:ing)? time|(?:temperature|voltage|pd|potential) drop|(?:more|less) than)s?\b/gi, 'it').replace(/,?\s*(?:quickly|slowly|fastest|slowest|faster|slower|rapidly) (?:at (?:first|the start)|and then|to begin with)\b.*/gi, '').replace(/,?\s*(?:more|less) (?:slowly|quickly|steeply|gradually|rapidly)\b/gi, '');
  if (/1 ?\/|√|\b(?:root|cos|cosine|ln|log|reciprocal|constant|same|until|except|not)\b/i.test(s) && !/^\s*(?:as|when|if)\b/i.test(s)) return null;
  const d = [...s.matchAll(WAYS)].map((m) => (m[1] ? 1 : -1));
  if (d.length === 1 && /\b(?:with|as)\b/i.test(s)) return [d[0]];
  if (d.length >= 2 && /\b(?:as|when|if|the more|the \w+er|because|then|so)\b/i.test(s)) return d.slice(1).map((x) => x * d[0]);
  if (!d.length && /\b(?:directly )?proportional\b/i.test(s)) return [1];
  return null;
}
const ODD = new Set(['e-latent-heat', 'e-collisions', 'g-insulation', 'g-density', 'g-infrared', 'g-waves-solid', 'g-water-ice', 'g-reflection', 'a-oscilloscope', 'g-resistor-networks', 'g-series-parallel']); // no single direction to check
/** Which way this practical's two variables go, from the conclusion it should reach. */
export const wayOf = (id) => (ODD.has(id) ? null : ways(TRENDS[id].split(/(?<=\.)\s/)[0]));

/** Sentences of the conclusion that say the opposite of what happens. about(sentence): is it about both variables? */
export function backwards(id, sentences, about) {
  const right = wayOf(id); if (!right) return [];
  return sentences.filter((s) => { if (/\b(lost|fixed resistor|evaporat|expected|predict\w*|hypothesis|thought|supposed)\b/i.test(s) || !about(s)) return false; const w = ways(s); return !!w && !w.some((x) => right.includes(x)); });
}

/** Everything wrong in a list of sentences: [{ i, say, grave }]. i is which sentence. grave: it makes the experiment unsafe, or stops it working at all. */
export function wrongs(id, sentences) {
  const out = [], add = (i, say, grave = false) => { if (!out.some((x) => x.say === say)) out.push({ i, say, grave }); };
  sentences.forEach((s, i) => {
    meters(s).forEach((say) => add(i, say, true));
    for (const [re, say] of SPOILED) if (re.test(s)) add(i, say);
    for (const [re, say] of UNSAFE) { const m = s.match(re); if (m && (re.source.startsWith(STEP) || asserted(s, m.index))) add(i, say, true); }
    for (const [ids, re, say] of LOCAL) if (ids.includes(id) && find(s, re)) add(i, say, /burn/.test(say));
  });
  return out;
}

// ------------------------------------------------------------ sense
const VERB = /^(?:measur|record|connect|join|set|put|plac|hang|hung|add|tim|count|calculat|plot|draw|drew|repeat|keep|kept|mov|chang|vary|vari|us|tak|took|read|switch|turn|clamp|attach|stand|stood|fill|pour|heat|cool|weigh|find|found|work|wait|start|stop|press|adjust|lin|mark|position|releas|drop|pull|push|roll|slid|insert|wrap|stir|divid|multipl|subtract|check|zero|wear|wore|make|made|do|did|is|are|was|were|has|have|show|increas|decreas|giv|get|got|tie|tap|lay|laid|run|ran|look|cut|note|open|clos|remov|compar|choos|select|start|begin|began|let|allow|charg|discharg|reduc|rotat|tilt|shin|direct|trac|step|walk|hold|held|insulat|collect|observ|determin|estimat|label|tap|strik|hit|swing|lift|lower|rais|load|unload|go|went|need|can|will|should|must|would)(?:e|es|s|ed|ing|d|ting|ning|ping|ted|ies|ied|y)?$/i;
const SMALL = new Set('the a an and of to in on at it is are was were be with from for by as so i we my then that this each until every its into when which after before between if not than'.split(' '));
const words = (s) => s.toLowerCase().match(/[a-zα-ω]+/g) || [], small = (w) => w.filter((x) => SMALL.has(x)).length / w.length;
/** A long run of physics words with nothing joining them. "Equipment: …" is a list on purpose. */
export const jumble = (s) => { const w = words(s); return w.length >= 9 && small(w) < 0.1 && !/^\s*(?:equipment|apparatus|kit|you (?:will )?need|materials|variables?)\b/i.test(s); };
/** Is the whole thing just words? Short notes such as "Read ammeter. Move clip." are fine, because each one says what to do. */
export function nonsense(sentences) {
  const all = words(sentences.join(' ')); if (all.length < 8 || small(all) >= 0.1) return false;
  return sentences.filter((s) => { const w = words(s); return w.length <= 8 && w.slice(0, 3).some((x) => VERB.test(x)); }).length < sentences.length / 2;
}
