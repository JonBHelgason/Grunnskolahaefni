export type Difficulty = 1 | 2 | 3;

export type GameId =
  | 'letter-hunt'
  | 'word-builder'
  | 'ten-friends'
  | 'memory-match'
  | 'rhyme-syllables'
  | 'robot-maze'
  | 'compound-words'
  | 'clock-coins'
  | 'letter-tracing';

export interface GameDefinition {
  id: GameId;
  title: string;
  subtitle: string;
  zone: 'forest' | 'town' | 'space' | 'meadow';
  zoneLabel: string;
  emoji: string;
  color: string;
  implemented: boolean;
  levelDescriptions: Record<Difficulty, string>;
}

export const GAMES: GameDefinition[] = [
  {
    id: 'letter-hunt',
    title: 'Stafa- & hljóðaveiði',
    subtitle: 'Hlustaðu og finndu rétta stafinn',
    zone: 'forest',
    zoneLabel: 'Risaeðluskógur',
    emoji: '🎈',
    color: '#3B7A57',
    implemented: true,
    levelDescriptions: {
      1: '4 valmöguleikar, algengir hástafir',
      2: '6 valmöguleikar, allt stafrófið (32 stafir)',
      3: '8 valmöguleikar, ruglingsstafir (b/d, þ/ð) og lágstafir',
    },
  },
  {
    id: 'word-builder',
    title: 'Orðasmiðurinn',
    subtitle: 'Settu stafina saman í orð',
    zone: 'forest',
    zoneLabel: 'Risaeðluskógur',
    emoji: '🔤',
    color: '#D96B52',
    implemented: true,
    levelDescriptions: {
      1: '3 stafa orð, vísbending í hljóðakössum',
      2: '4 stafa orð + aukastafir',
      3: '5–6 stafa orð + aukastafir',
    },
  },
  {
    id: 'ten-friends',
    title: '10-vinir & Kubbareikningur',
    subtitle: 'Reiknaðu með litríkum kubbum',
    zone: 'town',
    zoneLabel: 'Kubbaborg',
    emoji: '🧱',
    color: '#4A90B8',
    implemented: true,
    levelDescriptions: {
      1: '10-vinir (A + ? = 10) í tíuramma',
      2: 'Samlagning og frádráttur 1–10 með kubbum',
      3: 'Tugir og einingar (1–20) með 10-stikum',
    },
  },
  {
    id: 'memory-match',
    title: 'Samstæðuspil',
    subtitle: 'Finndu pörin sem passa saman',
    zone: 'meadow',
    zoneLabel: 'Dýragarður & Bær',
    emoji: '🃏',
    color: '#E8A838',
    implemented: true,
    levelDescriptions: {
      1: '6 spil (3 pör)',
      2: '8 spil (4 pör)',
      3: '12 spil (6 pör)',
    },
  },
  {
    id: 'rhyme-syllables',
    title: 'Rím-lestin & atkvæði',
    subtitle: 'Finndu rím og klappaðu atkvæði',
    zone: 'space',
    zoneLabel: 'Geimstöð',
    emoji: '🥁',
    color: '#7E5A9B',
    implemented: true,
    levelDescriptions: {
      1: 'Einfalt rím og 1–2 atkvæði',
      2: '2–3 atkvæði og rímorð',
      3: '3–4 atkvæði og orðapör',
    },
  },
  {
    id: 'robot-maze',
    title: 'Róbot-forritun',
    subtitle: 'Stýrðu vélmenninu að fjársjóði',
    zone: 'space',
    zoneLabel: 'Geimstöð',
    emoji: '🤖',
    color: '#4A90B8',
    implemented: true,
    levelDescriptions: {
      1: 'Bein leið á 4×4 borði',
      2: 'Hindranir á 5×5 borði',
      3: 'Lyklakista og hindranir á 6×6 borði',
    },
  },
  {
    id: 'compound-words',
    title: 'Samsett orð',
    subtitle: 'Búðu til ný orð í töfrapottinum',
    zone: 'space',
    zoneLabel: 'Geimstöð',
    emoji: '🪄',
    color: '#D96B52',
    implemented: true,
    levelDescriptions: {
      1: '2 myndir renna saman í þekkt orð',
      2: 'Velja réttan seinni hluta',
      3: 'Lesa og tengja samsett orð',
    },
  },
  {
    id: 'clock-coins',
    title: 'Klukkan & krónur',
    subtitle: 'Lærðu á klukkuna og borgaðu í búð',
    zone: 'meadow',
    zoneLabel: 'Dýragarður & Bær',
    emoji: '🕰️',
    color: '#3B7A57',
    implemented: true,
    levelDescriptions: {
      1: 'Heilir tímar og 1–10 kr.',
      2: 'Hálfir tímar og 1, 5, 10, 50 kr.',
      3: 'Korter og verð upp að 100 kr.',
    },
  },
  {
    id: 'letter-tracing',
    title: 'Stafaskrift',
    subtitle: 'Teiknaðu stafi með fingri eða penna',
    zone: 'forest',
    zoneLabel: 'Risaeðluskógur',
    emoji: '✏️',
    color: '#E8A838',
    implemented: true,
    levelDescriptions: {
      1: 'Stórir hástafir með leiðbeiningarörvum',
      2: 'Lágstafir og tölustafir 0–9',
      3: 'Skrifa eftir minni með léttri aðstoð',
    },
  },
];

export interface IcelandicLetter {
  upper: string;
  lower: string;
  audioKey: string;
  soundHint: string;
  exampleWord: string;
  exampleEmoji: string;
  isSpecial: boolean;
  confusables: string[];
}

export const ICELANDIC_ALPHABET: IcelandicLetter[] = [
  { upper: 'A', lower: 'a', audioKey: 'letter_a', soundHint: 'a eins og í api', exampleWord: 'api', exampleEmoji: '🐒', isSpecial: false, confusables: ['Á', 'O', 'Æ'] },
  { upper: 'Á', lower: 'á', audioKey: 'letter_aa', soundHint: 'á eins og í áttavita', exampleWord: 'á', exampleEmoji: '🌊', isSpecial: true, confusables: ['A', 'Ó', 'Ú'] },
  { upper: 'B', lower: 'b', audioKey: 'letter_b', soundHint: 'b eins og í bíll', exampleWord: 'bíll', exampleEmoji: '🚗', isSpecial: false, confusables: ['D', 'P', 'R'] },
  { upper: 'D', lower: 'd', audioKey: 'letter_d', soundHint: 'd eins og í dreki', exampleWord: 'dreki', exampleEmoji: '🐉', isSpecial: false, confusables: ['B', 'Ð', 'T'] },
  { upper: 'Ð', lower: 'ð', audioKey: 'letter_edh', soundHint: 'eð eins og í blað', exampleWord: 'blað', exampleEmoji: '🍃', isSpecial: true, confusables: ['D', 'Þ', 'B'] },
  { upper: 'E', lower: 'e', audioKey: 'letter_e', soundHint: 'e eins og í epli', exampleWord: 'epli', exampleEmoji: '🍎', isSpecial: false, confusables: ['É', 'F', 'Æ'] },
  { upper: 'É', lower: 'é', audioKey: 'letter_ee', soundHint: 'é eins og í ég', exampleWord: 'ég', exampleEmoji: '🙋', isSpecial: true, confusables: ['E', 'Í', 'Ý'] },
  { upper: 'F', lower: 'f', audioKey: 'letter_f', soundHint: 'f eins og í fiskur', exampleWord: 'fiskur', exampleEmoji: '🐟', isSpecial: false, confusables: ['E', 'P', 'V'] },
  { upper: 'G', lower: 'g', audioKey: 'letter_g', soundHint: 'g eins og í glas', exampleWord: 'glas', exampleEmoji: '🥛', isSpecial: false, confusables: ['K', 'C', 'O'] },
  { upper: 'H', lower: 'h', audioKey: 'letter_h', soundHint: 'h eins og í hús', exampleWord: 'hús', exampleEmoji: '🏠', isSpecial: false, confusables: ['N', 'M', 'K'] },
  { upper: 'I', lower: 'i', audioKey: 'letter_i', soundHint: 'i eins og í iglu', exampleWord: 'iglu', exampleEmoji: 'IG', isSpecial: false, confusables: ['Í', 'Y', 'L'] },
  { upper: 'Í', lower: 'í', audioKey: 'letter_ii', soundHint: 'í eins og í ís', exampleWord: 'ís', exampleEmoji: '🍦', isSpecial: true, confusables: ['I', 'Ý', 'É'] },
  { upper: 'J', lower: 'j', audioKey: 'letter_j', soundHint: 'j eins og í jarðarber', exampleWord: 'jarðarber', exampleEmoji: '🍓', isSpecial: false, confusables: ['I', 'L', 'T'] },
  { upper: 'K', lower: 'k', audioKey: 'letter_k', soundHint: 'k eins og í köttur', exampleWord: 'köttur', exampleEmoji: '🐱', isSpecial: false, confusables: ['G', 'X', 'H'] },
  { upper: 'L', lower: 'l', audioKey: 'letter_l', soundHint: 'l eins og í ljón', exampleWord: 'ljón', exampleEmoji: '🦁', isSpecial: false, confusables: ['I', 'J', 'T'] },
  { upper: 'M', lower: 'm', audioKey: 'letter_m', soundHint: 'm eins og í mús', exampleWord: 'mús', exampleEmoji: '🐭', isSpecial: false, confusables: ['N', 'H', 'V'] },
  { upper: 'N', lower: 'n', audioKey: 'letter_n', soundHint: 'n eins og í nef', exampleWord: 'nef', exampleEmoji: '👃', isSpecial: false, confusables: ['M', 'H', 'U'] },
  { upper: 'O', lower: 'o', audioKey: 'letter_o', soundHint: 'o eins og í ormur', exampleWord: 'ormur', exampleEmoji: '🪱', isSpecial: false, confusables: ['Ó', 'Ö', 'A'] },
  { upper: 'Ó', lower: 'ó', audioKey: 'letter_oo', soundHint: 'ó eins og í ósk', exampleWord: 'ósk', exampleEmoji: '⭐', isSpecial: true, confusables: ['O', 'Ö', 'Á'] },
  { upper: 'P', lower: 'p', audioKey: 'letter_p', soundHint: 'p eins og í pera', exampleWord: 'pera', exampleEmoji: '🍐', isSpecial: false, confusables: ['B', 'D', 'R'] },
  { upper: 'R', lower: 'r', audioKey: 'letter_r', soundHint: 'r eins og í rós', exampleWord: 'rós', exampleEmoji: '🌹', isSpecial: false, confusables: ['B', 'P', 'K'] },
  { upper: 'S', lower: 's', audioKey: 'letter_s', soundHint: 's eins og í sól', exampleWord: 'sól', exampleEmoji: '☀️', isSpecial: false, confusables: ['Z', 'N', 'Þ'] },
  { upper: 'T', lower: 't', audioKey: 'letter_t', soundHint: 't eins og í tungl', exampleWord: 'tungl', exampleEmoji: '🌙', isSpecial: false, confusables: ['D', 'L', 'J'] },
  { upper: 'U', lower: 'u', audioKey: 'letter_u', soundHint: 'u eins og í ugla', exampleWord: 'ugla', exampleEmoji: '🦉', isSpecial: false, confusables: ['Ú', 'V', 'N'] },
  { upper: 'Ú', lower: 'ú', audioKey: 'letter_uu', soundHint: 'ú eins og í úr', exampleWord: 'úr', exampleEmoji: '⌚', isSpecial: true, confusables: ['U', 'Ó', 'Á'] },
  { upper: 'V', lower: 'v', audioKey: 'letter_v', soundHint: 'v eins og í vagn', exampleWord: 'vagn', exampleEmoji: '🛒', isSpecial: false, confusables: ['U', 'F', 'M'] },
  { upper: 'X', lower: 'x', audioKey: 'letter_x', soundHint: 'ex eins og í kex', exampleWord: 'kex', exampleEmoji: '🍪', isSpecial: false, confusables: ['K', 'S', 'Y'] },
  { upper: 'Y', lower: 'y', audioKey: 'letter_y', soundHint: 'ypsilon eins og í yfir', exampleWord: 'yfir', exampleEmoji: '⬆️', isSpecial: false, confusables: ['Ý', 'I', 'Í'] },
  { upper: 'Ý', lower: 'ý', audioKey: 'letter_yy', soundHint: 'ý eins og í ýta', exampleWord: 'ýta', exampleEmoji: '👐', isSpecial: true, confusables: ['Y', 'Í', 'É'] },
  { upper: 'Þ', lower: 'þ', audioKey: 'letter_thorn', soundHint: 'þorn eins og í þruma', exampleWord: 'þruma', exampleEmoji: '⚡', isSpecial: true, confusables: ['Ð', 'P', 'B'] },
  { upper: 'Æ', lower: 'æ', audioKey: 'letter_ae', soundHint: 'æ eins og í ævintýri', exampleWord: 'ævintýri', exampleEmoji: '🏰', isSpecial: true, confusables: ['A', 'E', 'Ö'] },
  { upper: 'Ö', lower: 'ö', audioKey: 'letter_oe', soundHint: 'ö eins og í önd', exampleWord: 'önd', exampleEmoji: '🦆', isSpecial: true, confusables: ['O', 'Ó', 'Æ'] },
];

export interface WordItem {
  word: string;
  audioKey: string;
  emoji: string;
  level: Difficulty;
  hint: string;
}

export const WORDS: WordItem[] = [
  // Stig 1 (3 letters)
  { word: 'SÓL', audioKey: 'word_sol', emoji: '☀️', level: 1, hint: 'Skín á himninum' },
  { word: 'HÚS', audioKey: 'word_hus', emoji: '🏠', level: 1, hint: 'Þar sem við búum' },
  { word: 'MÚS', audioKey: 'word_mus', emoji: '🐭', level: 1, hint: 'Lítið dýr sem elskar ost' },
  { word: 'RÓS', audioKey: 'word_ros', emoji: '🌹', level: 1, hint: 'Fallegt rautt blóm' },
  { word: 'API', audioKey: 'word_api', emoji: '🐒', level: 1, hint: 'Klífur í trjám og borðar banana' },
  { word: 'KÝR', audioKey: 'word_kyr', emoji: '🐄', level: 1, hint: 'Segir muuu og gefur mjólk' },
  { word: 'NEF', audioKey: 'word_nef', emoji: '👃', level: 1, hint: 'Til að finna lykt' },
  { word: 'BÓK', audioKey: 'word_bok', emoji: '📖', level: 1, hint: 'Við lesum sögur í henni' },
  { word: 'DÝR', audioKey: 'word_dyr', emoji: '🐾', level: 1, hint: 'Köttur, hundur og refur eru...' },
  { word: 'EGG', audioKey: 'word_egg', emoji: '🥚', level: 1, hint: 'Hænan verpir því' },
  { word: 'LÍM', audioKey: 'word_lim', emoji: '🧴', level: 1, hint: 'Notað til að festa pappír' },
  { word: 'NET', audioKey: 'word_net', emoji: '🥅', level: 1, hint: 'Markið er með svona' },
  { word: 'ÖND', audioKey: 'word_ond', emoji: '🦆', level: 1, hint: 'Syndir á tjörninni og segir kvakk' },

  // Stig 2 (4 letters)
  { word: 'BÍLL', audioKey: 'word_bill', emoji: '🚗', level: 2, hint: 'Keyrir á fjórum dekkjum' },
  { word: 'KISA', audioKey: 'word_kisa', emoji: '🐱', level: 2, hint: 'Mjálmar og malar' },
  { word: 'LJÓN', audioKey: 'word_ljon', emoji: '🦁', level: 2, hint: 'Konungur dýranna' },
  { word: 'KAKA', audioKey: 'word_kaka', emoji: '🎂', level: 2, hint: 'Sæt og góð í afmæli' },
  { word: 'EPLI', audioKey: 'word_epli', emoji: '🍎', level: 2, hint: 'Stökkur og góður ávöxtur' },
  { word: 'PERA', audioKey: 'word_pera', emoji: '🍐', level: 2, hint: 'Grænn eða gulur ávöxtur' },
  { word: 'FUGL', audioKey: 'word_fugl', emoji: '🐦', level: 2, hint: 'Flýgur um loftið með vængjum' },
  { word: 'BORÐ', audioKey: 'word_bord', emoji: '🪵', level: 2, hint: 'Við borðum við það' },
  { word: 'HJÓL', audioKey: 'word_hjol', emoji: '🚲', level: 2, hint: 'Á tveimur dekkjum með pedölum' },
  { word: 'SKÓR', audioKey: 'word_skor', emoji: '👟', level: 2, hint: 'Förum í þá á fæturna' },
  { word: 'TÖNN', audioKey: 'word_tonn', emoji: '🦷', level: 2, hint: 'Burstum hana á kvöldin' },
  { word: 'BLÓM', audioKey: 'word_blom', emoji: '🌸', level: 2, hint: 'Vex úti í garði á sumrin' },
  { word: 'BRÉF', audioKey: 'word_bref', emoji: '✉️', level: 2, hint: 'Sendum það í pósti' },
  { word: 'GLAS', audioKey: 'word_glas', emoji: '🥛', level: 2, hint: 'Drekkum vatn eða mjólk úr því' },
  { word: 'LAMB', audioKey: 'word_lamb', emoji: '🐑', level: 2, hint: 'Lítið barn kindarinnar' },
  { word: 'MÁNI', audioKey: 'word_mani', emoji: '🌕', level: 2, hint: 'Lýsir á næturhimninum' },
  { word: 'VAGN', audioKey: 'word_vagn', emoji: '🛒', level: 2, hint: 'Keyrum vörur í honum í búðinni' },

  // Stig 3 (5–6 letters)
  { word: 'BÁTUR', audioKey: 'word_batur', emoji: '⛵', level: 3, hint: 'Siglir á sjónum' },
  { word: 'BOLTI', audioKey: 'word_bolti', emoji: '⚽', level: 3, hint: 'Við spörkum honum í fótbolta' },
  { word: 'BJÖRN', audioKey: 'word_bjorn', emoji: '🐻', level: 3, hint: 'Stórt loðið skógardýr' },
  { word: 'SNJÓR', audioKey: 'word_snjor', emoji: '❄️', level: 3, hint: 'Hvítur og kaldur á veturna' },
  { word: 'TUNGL', audioKey: 'word_tungl', emoji: '🌙', level: 3, hint: 'Sést á kvöldin á himninum' },
  { word: 'STÓLL', audioKey: 'word_stoll', emoji: '🪑', level: 3, hint: 'Við sitjum á honum' },
  { word: 'KÖTTUR', audioKey: 'word_kottur', emoji: '🐈', level: 3, hint: 'Veiðir mýs og malar' },
  { word: 'HUNDUR', audioKey: 'word_hundur', emoji: '🐶', level: 3, hint: 'Geltir og dillar skottinu' },
  { word: 'FISKUR', audioKey: 'word_fiskur', emoji: '🐟', level: 3, hint: 'Syndir í sjónum' },
  { word: 'HESTUR', audioKey: 'word_hestur', emoji: '🐴', level: 3, hint: 'Hleypur hratt á fjórum fótum' },
  { word: 'HVALUR', audioKey: 'word_hvalur', emoji: '🐋', level: 3, hint: 'Stærsta dýrið í sjónum' },
  { word: 'KERTI', audioKey: 'word_kerti', emoji: '🕯️', level: 3, hint: 'Logar á afmæliskökunni' },
  { word: 'DREKI', audioKey: 'word_dreki', emoji: '🐉', level: 3, hint: 'Ævintýradýr sem spúir eldi' },
];

export const PRAISE_PHRASES = [
  { text: 'Vel gert!', audioKey: 'praise_1' },
  { text: 'Frábært!', audioKey: 'praise_2' },
  { text: 'Snilld!', audioKey: 'praise_3' },
  { text: 'Þú náðir því!', audioKey: 'praise_4' },
  { text: 'Glæsilegt!', audioKey: 'praise_5' },
];

export const RETRY_PHRASES = [
  { text: 'Prófaðu aftur!', audioKey: 'retry_1' },
  { text: 'Næstum því!', audioKey: 'retry_2' },
];

export interface StickerDefinition {
  id: string;
  name: string;
  emoji: string;
  category: 'dinos' | 'space' | 'vehicles' | 'animals' | 'nature';
  starsRequired: number;
}

export const STICKERS: StickerDefinition[] = [
  { id: 'trex', name: 'Græni T-Rex', emoji: '🦖', category: 'dinos', starsRequired: 0 },
  { id: 'rocket', name: 'Geimflaug', emoji: '🚀', category: 'space', starsRequired: 0 },
  { id: 'tractor', name: 'Grænn traktor', emoji: '🚜', category: 'vehicles', starsRequired: 0 },
  { id: 'sauropod', name: 'Langháls risaeðla', emoji: '🦕', category: 'dinos', starsRequired: 3 },
  { id: 'planet', name: 'Pláneta', emoji: '🪐', category: 'space', starsRequired: 6 },
  { id: 'fire-truck', name: 'Slökkvibíll', emoji: '🚒', category: 'vehicles', starsRequired: 9 },
  { id: 'robot', name: 'Vélmenni', emoji: '🤖', category: 'space', starsRequired: 12 },
  { id: 'lion', name: 'Ljón', emoji: '🦁', category: 'animals', starsRequired: 15 },
  { id: 'rainbow', name: 'Regnbogi', emoji: '🌈', category: 'nature', starsRequired: 18 },
  { id: 'train', name: 'Eimreið', emoji: '🚂', category: 'vehicles', starsRequired: 21 },
  { id: 'dragon', name: 'Dreki', emoji: '🐉', category: 'dinos', starsRequired: 24 },
  { id: 'whale', name: 'Hvalur', emoji: '🐳', category: 'animals', starsRequired: 27 },
  { id: 'castle', name: 'Kastali', emoji: '🏰', category: 'nature', starsRequired: 30 },
  { id: 'helicopter', name: 'Þyrla', emoji: '🚁', category: 'vehicles', starsRequired: 33 },
  { id: 'fox', name: 'Refur', emoji: '🦊', category: 'animals', starsRequired: 36 },
  { id: 'ufo', name: 'Fljúgandi diskur', emoji: '🛸', category: 'space', starsRequired: 39 },
  { id: 'pine', name: 'Skógartré', emoji: '🌲', category: 'nature', starsRequired: 42 },
  { id: 'crown', name: 'Gullkóróna', emoji: '👑', category: 'nature', starsRequired: 45 },
  { id: 'astronaut', name: 'Geimfari', emoji: '👨‍🚀', category: 'space', starsRequired: 48 },
  { id: 'polar-bear', name: 'Ísbjörn', emoji: '🐻‍❄️', category: 'animals', starsRequired: 51 },
  { id: 'butterfly', name: 'Fiðrildi', emoji: '🦋', category: 'animals', starsRequired: 54 },
  { id: 'sailboat', name: 'Seglbátur', emoji: '⛵', category: 'vehicles', starsRequired: 57 },
  { id: 'volcano', name: 'Eldfjall', emoji: '🌋', category: 'nature', starsRequired: 60 },
  { id: 'comet', name: 'Halastjarna', emoji: '☄️', category: 'space', starsRequired: 63 },
  { id: 'elephant', name: 'Fíll', emoji: '🐘', category: 'animals', starsRequired: 66 },
  { id: 'bus', name: 'Strætó', emoji: '🚌', category: 'vehicles', starsRequired: 69 },
  { id: 'unicorn', name: 'Einhyrningur', emoji: '🦄', category: 'dinos', starsRequired: 72 },
  { id: 'ice-cream', name: 'Ís', emoji: '🍦', category: 'nature', starsRequired: 75 },
  { id: 'sunflower', name: 'Sólblóm', emoji: '🌻', category: 'nature', starsRequired: 78 },
  { id: 'dolphin', name: 'Höfrungur', emoji: '🐬', category: 'animals', starsRequired: 81 },
  { id: 'airplane', name: 'Flugvél', emoji: '✈️', category: 'vehicles', starsRequired: 84 },
  { id: 'snowman', name: 'Snjókall', emoji: '⛄', category: 'nature', starsRequired: 87 },
  { id: 'trophy', name: 'Bikar', emoji: '🏆', category: 'nature', starsRequired: 90 },
];

export interface RhymeWord {
  word: string;
  emoji: string;
  audioKey: string;
}

export interface RhymePair {
  id: string;
  a: RhymeWord;
  b: RhymeWord;
  level: Difficulty;
}

export const RHYME_PAIRS: RhymePair[] = [
  // Stig 1
  {
    id: 'hus-mus',
    a: { word: 'HÚS', emoji: '🏠', audioKey: 'word_hus' },
    b: { word: 'MÚS', emoji: '🐭', audioKey: 'word_mus' },
    level: 1,
  },
  {
    id: 'bill-fill',
    a: { word: 'BÍLL', emoji: '🚗', audioKey: 'word_bill' },
    b: { word: 'FÍLL', emoji: '🐘', audioKey: 'word_fill' },
    level: 1,
  },
  {
    id: 'sol-hjol',
    a: { word: 'SÓL', emoji: '☀️', audioKey: 'word_sol' },
    b: { word: 'HJÓL', emoji: '🚲', audioKey: 'word_hjol' },
    level: 1,
  },
  {
    id: 'kyr-dyr',
    a: { word: 'KÝR', emoji: '🐄', audioKey: 'word_kyr' },
    b: { word: 'DÝR', emoji: '🐾', audioKey: 'word_dyr' },
    level: 1,
  },
  {
    id: 'ros-ljos',
    a: { word: 'RÓS', emoji: '🌹', audioKey: 'word_ros' },
    b: { word: 'LJÓS', emoji: '💡', audioKey: 'word_ljos' },
    level: 1,
  },
  // Stig 2
  {
    id: 'tre-kne',
    a: { word: 'TRÉ', emoji: '🌳', audioKey: 'word_tre' },
    b: { word: 'KNÉ', emoji: '🦵', audioKey: 'word_kne' },
    level: 2,
  },
  {
    id: 'snjor-skor',
    a: { word: 'SNJÓR', emoji: '❄️', audioKey: 'word_snjor' },
    b: { word: 'SKÓR', emoji: '👟', audioKey: 'word_skor' },
    level: 2,
  },
  {
    id: 'kaka-baka',
    a: { word: 'KAKA', emoji: '🎂', audioKey: 'word_kaka' },
    b: { word: 'BAKA', emoji: '🧑‍🍳', audioKey: 'word_baka' },
    level: 2,
  },
  {
    id: 'egg-skegg',
    a: { word: 'EGG', emoji: '🥚', audioKey: 'word_egg' },
    b: { word: 'SKEGG', emoji: '🧔', audioKey: 'word_skegg' },
    level: 2,
  },
  // Stig 3
  {
    id: 'kottur-hottur',
    a: { word: 'KÖTTUR', emoji: '🐱', audioKey: 'word_kottur' },
    b: { word: 'HÖTTUR', emoji: '🎩', audioKey: 'word_hottur' },
    level: 3,
  },
  {
    id: 'hestur-gestur',
    a: { word: 'HESTUR', emoji: '🐴', audioKey: 'word_hestur' },
    b: { word: 'GESTUR', emoji: '🙋', audioKey: 'word_gestur' },
    level: 3,
  },
  {
    id: 'sky-by',
    a: { word: 'SKÝ', emoji: '☁️', audioKey: 'word_sky' },
    b: { word: 'BÝ', emoji: '🐝', audioKey: 'word_by' },
    level: 3,
  },
];

export interface SyllableWord {
  word: string;
  syllables: string[];
  emoji: string;
  audioKey: string;
  level: Difficulty;
}

export const SYLLABLE_WORDS: SyllableWord[] = [
  // Stig 1 (1-2 syllables)
  { word: 'SÓL', syllables: ['SÓL'], emoji: '☀️', audioKey: 'word_sol', level: 1 },
  { word: 'HÚS', syllables: ['HÚS'], emoji: '🏠', audioKey: 'word_hus', level: 1 },
  { word: 'BÍLL', syllables: ['BÍLL'], emoji: '🚗', audioKey: 'word_bill', level: 1 },
  { word: 'MÚS', syllables: ['MÚS'], emoji: '🐭', audioKey: 'word_mus', level: 1 },
  { word: 'KAKA', syllables: ['KA', 'KA'], emoji: '🎂', audioKey: 'word_kaka', level: 1 },
  { word: 'EPLI', syllables: ['EP', 'LI'], emoji: '🍎', audioKey: 'word_epli', level: 1 },
  { word: 'BOLTI', syllables: ['BOL', 'TI'], emoji: '⚽', audioKey: 'word_bolti', level: 1 },
  { word: 'KÖTTUR', syllables: ['KÖT', 'TUR'], emoji: '🐱', audioKey: 'word_kottur', level: 1 },
  { word: 'ÍSBJÖRN', syllables: ['ÍS', 'BJÖRN'], emoji: '🐻‍❄️', audioKey: 'word_isbjorn', level: 1 },
  // Stig 2 (2-3 syllables)
  { word: 'HUNDUR', syllables: ['HUN', 'DUR'], emoji: '🐶', audioKey: 'word_hundur', level: 2 },
  { word: 'FISKUR', syllables: ['FIS', 'KUR'], emoji: '🐟', audioKey: 'word_fiskur', level: 2 },
  { word: 'BÁTUR', syllables: ['BÁ', 'TUR'], emoji: '⛵', audioKey: 'word_batur', level: 2 },
  { word: 'BANANI', syllables: ['BA', 'NA', 'NI'], emoji: '🍌', audioKey: 'word_banani', level: 2 },
  { word: 'JARÐARBER', syllables: ['JAR', 'ÐAR', 'BER'], emoji: '🍓', audioKey: 'word_jardarber', level: 2 },
  { word: 'SLÖKKVIBÍLL', syllables: ['SLÖKK', 'VI', 'BÍLL'], emoji: '🚒', audioKey: 'word_slokkvibill', level: 2 },
  { word: 'REGNBOGI', syllables: ['REGN', 'BO', 'GI'], emoji: '🌈', audioKey: 'word_regnbogi', level: 2 },
  { word: 'FIÐRILDI', syllables: ['FIÐ', 'RIL', 'DI'], emoji: '🦋', audioKey: 'word_fidrildi', level: 2 },
  // Stig 3 (3-4 syllables)
  { word: 'RISAEÐLA', syllables: ['RI', 'SA', 'EÐ', 'LA'], emoji: '🦖', audioKey: 'word_risaedla', level: 3 },
  { word: 'ÆVINTÝRI', syllables: ['Æ', 'VIN', 'TÝ', 'RI'], emoji: '🏰', audioKey: 'word_aevintyri', level: 3 },
  { word: 'SÚKKULAÐI', syllables: ['SÚK', 'KU', 'LA', 'ÐI'], emoji: '🍫', audioKey: 'word_sukkuladi', level: 3 },
  { word: 'APELSÍNA', syllables: ['A', 'PEL', 'SÍ', 'NA'], emoji: '🍊', audioKey: 'word_apelsina', level: 3 },
  { word: 'KARTÖFLUR', syllables: ['KAR', 'TÖF', 'LUR'], emoji: '🥔', audioKey: 'word_kartoflur', level: 3 },
  { word: 'GÍRAFFI', syllables: ['GÍ', 'RAF', 'FI'], emoji: '🦒', audioKey: 'word_giraffi', level: 3 },
  { word: 'KRÓKÓDÍLL', syllables: ['KRÓ', 'KÓ', 'DÍLL'], emoji: '🐊', audioKey: 'word_krokodill', level: 3 },
];

export const NUMBER_WORDS: Record<number, { text: string; audioKey: string }> = {
  0: { text: 'Núll', audioKey: 'num_0' },
  1: { text: 'Einn', audioKey: 'num_1' },
  2: { text: 'Tveir', audioKey: 'num_2' },
  3: { text: 'Þrír', audioKey: 'num_3' },
  4: { text: 'Fjórir', audioKey: 'num_4' },
  5: { text: 'Fimm', audioKey: 'num_5' },
  6: { text: 'Sex', audioKey: 'num_6' },
  7: { text: 'Sjö', audioKey: 'num_7' },
  8: { text: 'Átta', audioKey: 'num_8' },
  9: { text: 'Níu', audioKey: 'num_9' },
  10: { text: 'Tíu', audioKey: 'num_10' },
};

export interface CompoundPart {
  word: string;
  emoji: string;
  audioKey: string;
}

export interface CompoundWordItem {
  id: string;
  part1: CompoundPart;
  part2: CompoundPart;
  result: CompoundPart;
  level: Difficulty;
}

export const COMPOUND_WORDS: CompoundWordItem[] = [
  // Stig 1
  {
    id: 'solgleraugu',
    part1: { word: 'SÓL', emoji: '☀️', audioKey: 'word_sol' },
    part2: { word: 'GLERAUGU', emoji: '👓', audioKey: 'word_gleraugu' },
    result: { word: 'SÓLGLERAUGU', emoji: '🕶️', audioKey: 'word_solgleraugu' },
    level: 1,
  },
  {
    id: 'snjokall',
    part1: { word: 'SNJÓR', emoji: '❄️', audioKey: 'word_snjor' },
    part2: { word: 'KALL', emoji: '🧑', audioKey: 'word_kall' },
    result: { word: 'SNJÓKALL', emoji: '⛄', audioKey: 'word_snjokall' },
    level: 1,
  },
  {
    id: 'isbjorn',
    part1: { word: 'ÍS', emoji: '🧊', audioKey: 'word_is' },
    part2: { word: 'BJÖRN', emoji: '🐻', audioKey: 'word_bjorn' },
    result: { word: 'ÍSBJÖRN', emoji: '🐻‍❄️', audioKey: 'word_isbjorn' },
    level: 1,
  },
  {
    id: 'eldfjall',
    part1: { word: 'ELDUR', emoji: '🔥', audioKey: 'word_eldur' },
    part2: { word: 'FJALL', emoji: '⛰️', audioKey: 'word_fjall' },
    result: { word: 'ELDFJALL', emoji: '🌋', audioKey: 'word_eldfjall' },
    level: 1,
  },
  {
    id: 'regnbogi',
    part1: { word: 'REGN', emoji: '🌧️', audioKey: 'word_regn' },
    part2: { word: 'BOGI', emoji: '🏹', audioKey: 'word_bogi' },
    result: { word: 'REGNBOGI', emoji: '🌈', audioKey: 'word_regnbogi' },
    level: 1,
  },
  // Stig 2
  {
    id: 'solblom',
    part1: { word: 'SÓL', emoji: '☀️', audioKey: 'word_sol' },
    part2: { word: 'BLÓM', emoji: '🌸', audioKey: 'word_blom' },
    result: { word: 'SÓLBLÓM', emoji: '🌻', audioKey: 'word_solblom' },
    level: 2,
  },
  {
    id: 'husbill',
    part1: { word: 'HÚS', emoji: '🏠', audioKey: 'word_hus' },
    part2: { word: 'BÍLL', emoji: '🚗', audioKey: 'word_bill' },
    result: { word: 'HÚSBÍLL', emoji: '🚐', audioKey: 'word_husbill' },
    level: 2,
  },
  {
    id: 'geimskip',
    part1: { word: 'GEIMUR', emoji: '🌌', audioKey: 'word_geimur' },
    part2: { word: 'SKIP', emoji: '🚢', audioKey: 'word_skip' },
    result: { word: 'GEIMSKIP', emoji: '🚀', audioKey: 'word_geimskip' },
    level: 2,
  },
  {
    id: 'tannbursti',
    part1: { word: 'TÖNN', emoji: '🦷', audioKey: 'word_tonn' },
    part2: { word: 'BURSTI', emoji: '🧹', audioKey: 'word_bursti' },
    result: { word: 'TANNBURSTI', emoji: '🪥', audioKey: 'word_tannbursti' },
    level: 2,
  },
  {
    id: 'flugvel',
    part1: { word: 'FLUG', emoji: '🕊️', audioKey: 'word_flug' },
    part2: { word: 'VÉL', emoji: '⚙️', audioKey: 'word_vel' },
    result: { word: 'FLUGVÉL', emoji: '✈️', audioKey: 'word_flugvel' },
    level: 2,
  },
  // Stig 3
  {
    id: 'jardarber',
    part1: { word: 'JÖRÐ', emoji: '🌍', audioKey: 'word_jord' },
    part2: { word: 'BER', emoji: '🫐', audioKey: 'word_ber' },
    result: { word: 'JARÐARBER', emoji: '🍓', audioKey: 'word_jardarber' },
    level: 3,
  },
  {
    id: 'vatnsmelona',
    part1: { word: 'VATN', emoji: '💧', audioKey: 'word_vatn' },
    part2: { word: 'MELÓNA', emoji: '🍈', audioKey: 'word_melona' },
    result: { word: 'VATNSMELÓNA', emoji: '🍉', audioKey: 'word_vatnsmelona' },
    level: 3,
  },
  {
    id: 'risaedla',
    part1: { word: 'RISI', emoji: '👹', audioKey: 'word_risi' },
    part2: { word: 'EÐLA', emoji: '🦎', audioKey: 'word_edla' },
    result: { word: 'RISAEÐLA', emoji: '🦖', audioKey: 'word_risaedla' },
    level: 3,
  },
  {
    id: 'seglbatur',
    part1: { word: 'SEGL', emoji: '🏳️', audioKey: 'word_segl' },
    part2: { word: 'BÁTUR', emoji: '🚤', audioKey: 'word_batur' },
    result: { word: 'SEGLBÁTUR', emoji: '⛵', audioKey: 'word_seglbatur' },
    level: 3,
  },
  {
    id: 'postkassi',
    part1: { word: 'PÓSTUR', emoji: '✉️', audioKey: 'word_postur' },
    part2: { word: 'KASSI', emoji: '📦', audioKey: 'word_kassi' },
    result: { word: 'PÓSTKASSI', emoji: '📮', audioKey: 'word_postkassi' },
    level: 3,
  },
];

export interface WeekdayItem {
  id: string;
  name: string;
  short: string;
  audioKey: string;
  color: string;
  emoji: string;
}

export const WEEKDAYS: WeekdayItem[] = [
  { id: 'manudagur', name: 'Mánudagur', short: 'Mán', audioKey: 'day_manudagur', color: '#4A90B8', emoji: '🌙' },
  { id: 'thridjudagur', name: 'Þriðjudagur', short: 'Þri', audioKey: 'day_thridjudagur', color: '#3B7A57', emoji: '🌱' },
  { id: 'midvikudagur', name: 'Miðvikudagur', short: 'Mið', audioKey: 'day_midvikudagur', color: '#E8A838', emoji: '⭐' },
  { id: 'fimmtudagur', name: 'Fimmtudagur', short: 'Fim', audioKey: 'day_fimmtudagur', color: '#D96B52', emoji: '⚡' },
  { id: 'fostudagur', name: 'Föstudagur', short: 'Fös', audioKey: 'day_fostudagur', color: '#7E5A9B', emoji: '🎉' },
  { id: 'laugardagur', name: 'Laugardagur', short: 'Lau', audioKey: 'day_laugardagur', color: '#3B7A57', emoji: '🎈' },
  { id: 'sunnudagur', name: 'Sunnudagur', short: 'Sun', audioKey: 'day_sunnudagur', color: '#E8A838', emoji: '☀️' },
];

export interface IcelandicCoin {
  value: 1 | 5 | 10 | 50 | 100;
  label: string;
  audioKey: string;
  motif: string;
  motifName: string;
  bgColor: string;
  borderColor: string;
  sizePx: number;
}

export const ICELANDIC_COINS: IcelandicCoin[] = [
  { value: 1, label: '1 kr.', audioKey: 'coin_1', motif: '🐟', motifName: 'Þorskur', bgColor: '#D6A477', borderColor: '#9E6B40', sizePx: 64 },
  { value: 5, label: '5 kr.', audioKey: 'coin_5', motif: '🐬', motifName: 'Höfrungar', bgColor: '#CFA075', borderColor: '#96663C', sizePx: 68 },
  { value: 10, label: '10 kr.', audioKey: 'coin_10', motif: '🐠', motifName: 'Loðna', bgColor: '#C98B5B', borderColor: '#8B562D', sizePx: 72 },
  { value: 50, label: '50 kr.', audioKey: 'coin_50', motif: '🦀', motifName: 'Krabbi', bgColor: '#ECC463', borderColor: '#B57B14', sizePx: 76 },
  { value: 100, label: '100 kr.', audioKey: 'coin_100', motif: '🐡', motifName: 'Hrognkelsi', bgColor: '#E3B34C', borderColor: '#A16C0C', sizePx: 80 },
];

export interface ShopItem {
  id: string;
  name: string;
  emoji: string;
  price: number;
  audioKey: string;
  level: Difficulty;
}

export const SHOP_ITEMS: ShopItem[] = [
  // Stig 1 (1-10 kr.)
  { id: 'shop-epli', name: 'Epli', emoji: '🍎', price: 3, audioKey: 'word_epli', level: 1 },
  { id: 'shop-banani', name: 'Banani', emoji: '🍌', price: 5, audioKey: 'word_banani', level: 1 },
  { id: 'shop-is', name: 'Ís', emoji: '🍦', price: 6, audioKey: 'word_is', level: 1 },
  { id: 'shop-kaka', name: 'Kaka', emoji: '🎂', price: 8, audioKey: 'word_kaka', level: 1 },
  { id: 'shop-bolti', name: 'Bolti', emoji: '⚽', price: 10, audioKey: 'word_bolti', level: 1 },
  // Stig 2 (15-65 kr.)
  { id: 'shop-bok', name: 'Bók', emoji: '📖', price: 15, audioKey: 'word_bok', level: 2 },
  { id: 'shop-kisa', name: 'Kisa', emoji: '🐱', price: 25, audioKey: 'word_kisa', level: 2 },
  { id: 'shop-snjokall', name: 'Snjókall', emoji: '⛄', price: 35, audioKey: 'word_snjokall', level: 2 },
  { id: 'shop-batur', name: 'Bátur', emoji: '⛵', price: 50, audioKey: 'word_batur', level: 2 },
  { id: 'shop-hjol', name: 'Hjól', emoji: '🚲', price: 65, audioKey: 'word_hjol', level: 2 },
  // Stig 3 (55-145 kr.)
  { id: 'shop-solgleraugu', name: 'Sólgleraugu', emoji: '🕶️', price: 55, audioKey: 'word_solgleraugu', level: 3 },
  { id: 'shop-kerti', name: 'Kerti', emoji: '🕯️', price: 75, audioKey: 'word_kerti', level: 3 },
  { id: 'shop-dreki', name: 'Dreki', emoji: '🐉', price: 100, audioKey: 'word_dreki', level: 3 },
  { id: 'shop-flugvel', name: 'Flugvél', emoji: '✈️', price: 125, audioKey: 'word_flugvel', level: 3 },
  { id: 'shop-geimskip', name: 'Geimskip', emoji: '🚀', price: 145, audioKey: 'word_geimskip', level: 3 },
];

export const CONFUSABLE_PRESET_LETTERS = ['B', 'D', 'P', 'Ð', 'Þ', 'N', 'M'];
export const SPECIAL_ICELANDIC_LETTERS = ['Á', 'Ð', 'É', 'Í', 'Ó', 'Ú', 'Ý', 'Þ', 'Æ', 'Ö'];
