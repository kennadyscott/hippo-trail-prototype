// ELA sample lessons for the prototype. The ELA plan (10 climbs, 191 skills) is on paper only; these four lessons show what a lesson
// would look like at a low level and at upper levels. Words, sentences, passages, hints and questions are drafts for review.
// Levels are what students see; the grade behind a level is shown only in the prototype bar.

export type Passage = {title: string; paras: string[][]}   // paragraphs, each a list of sentences; sentences are counted from 0 across the passage

/** `then`: the next problem goes with this one (same passage), so extra practice after a miss waits until both are done. */
type Base = {coach?: string; hint?: string; passage?: Passage; mark?: number[]; then?: boolean}
export type Problem = Base & (
  | {type: 'choice'; prompt: string; choices: string[]; answer: number; sound?: string; say?: string; small?: boolean; traps?: (string | null)[]}
  | {type: 'pick'; prompt: string; show: string; options: {sound: string}[]; answer: number}
  | {type: 'build'; word: string}
  | {type: 'chain'; from: string; word: string}
  | {type: 'read'; word: string; foils: string[]}
  | {type: 'sentence'; before: string; after: string; word: string; choices: string[]}
  | {type: 'join'; a: string; b: string; ok: string[]}
  | {type: 'parts'; meaning: string; answer: string[]; pool: string[]}
  | {type: 'root'; word: string[]; answer: number}
  | {type: 'evidence'; prompt: string; answer: number[]}
  | {type: 'two'; prompt: string; choices: string[]; answers: number[]}
)

export type Frame = {caption: string; sound?: string; say?: string; demo?: 'taps' | 'slide' | 'both'; view: {
  letter?: string; video?: boolean; word?: string; mark?: number; heartWord?: string; heart?: number; sentence?: string
  strips?: string[]; joined?: [string, string, string, string]; lower?: boolean
  tiles?: string[]; equals?: string; means?: string
  passage?: Passage; lit?: number[]; question?: string; choices?: string[]; cross?: Record<number, string>; right?: number
}}

export type ElaLesson = {
  code: string; climb: string; level: number; grade: string; name: string; short: string; tool: string
  steps: {
    warmup: {note: string; items: Problem[]}
    showMe: Frame[]
    together: {problems: Problem[]; spares: Problem[]}
    yourself: {problems: Problem[]; spares: Problem[]}
    mastery: {passMark: number; items: Problem[]; numbered?: string[]; passage?: Passage}
  }
}

/** The ten ELA climbs in the plan. `grades` is the hidden grade span behind the levels. */
export const ELA_CLIMBS: {code: string; zone: string; name: string; levels: number; grades: string; skills: number}[] = [
  {code: 'LS', zone: 'Word reading', name: 'Letters and sounds', levels: 1, grades: 'K', skills: 9},
  {code: 'HS', zone: 'Word reading', name: 'Hearing sounds', levels: 2, grades: 'K to 1', skills: 13},
  {code: 'PH', zone: 'Word reading', name: 'Phonics and spelling', levels: 4, grades: 'K to 3', skills: 41},
  {code: 'WP', zone: 'Word reading', name: 'Word parts', levels: 5, grades: '1 to 5', skills: 22},
  {code: 'SB', zone: 'Sentences', name: 'Building sentences', levels: 6, grades: 'K to 5', skills: 11},
  {code: 'WS', zone: 'Sentences', name: 'Words in sentences', levels: 6, grades: 'K to 5', skills: 19},
  {code: 'CP', zone: 'Sentences', name: 'Capitals and punctuation', levels: 6, grades: 'K to 5', skills: 14},
  {code: 'SP', zone: 'Reading', name: 'Stories, poems and plays', levels: 4, grades: '2 to 5', skills: 24},
  {code: 'RL', zone: 'Reading', name: 'Reading to learn', levels: 4, grades: '2 to 5', skills: 20},
  {code: 'RC', zone: 'Reading', name: 'Reading closely', levels: 4, grades: '2 to 5', skills: 18},
]

/** Word parts on the tiles: what kind each is and what it means. */
export const PARTS: Record<string, {kind: 'prefix' | 'root' | 'suffix'; means: string}> = {
  port: {kind: 'root', means: 'carry'}, rupt: {kind: 'root', means: 'break'}, aud: {kind: 'root', means: 'hear'},
  trans: {kind: 'prefix', means: 'across'}, inter: {kind: 'prefix', means: 'between'}, ex: {kind: 'prefix', means: 'out'}, im: {kind: 'prefix', means: 'in'},
  dis: {kind: 'prefix', means: 'apart'}, e: {kind: 'prefix', means: 'out'},
  able: {kind: 'suffix', means: 'can be'}, ible: {kind: 'suffix', means: 'can be'}, ion: {kind: 'suffix', means: 'act of'}, ation: {kind: 'suffix', means: 'act of'}, er: {kind: 'suffix', means: 'one who'},
}

/* ---------- passages for the comprehension lesson (drafts) ---------- */
const P_MAYA: Passage = {title: 'At the Bus Stop', paras: [['Maya zipped her jacket up to her chin and pulled her hat down over her ears.', 'Her breath made little clouds in the air.', 'She stamped her feet while she waited for the bus.']]}
const P_DEVON: Passage = {title: 'Next Up', paras: [['Devon checked the clock for the third time.', 'He tapped his pencil on the desk and looked at the door.', 'His science project sat beside him, the paint still shiny.', 'When the teacher finally called his name, he took a deep breath.']]}
const P_GARDEN: Passage = {title: 'The Garden', paras: [['The garden beds were dry and cracked.', 'The tomato plants drooped, and their leaves had turned yellow at the edges.', 'Mr. Ortiz shook his head and went to find the hose.']]}
const P_LENA: Passage = {title: 'The Last Table', paras: [['Lena carried her lunch tray into the cafeteria.', 'Her friends waved and pointed to an empty seat at their table.', 'At the last table, a new boy sat alone, reading the back of his milk carton.'],
  ['Lena remembered her own first week at this school, when the cafeteria had seemed as big as a stadium.', 'She smiled at her friends, walked past them, and set her tray down across from the boy.']]}
const P_OMAR: Passage = {title: 'The Volcano', paras: [['Omar poured the vinegar into his model volcano.', 'Nothing happened.', 'He checked his notes and found that he had used only half of the baking soda the directions called for.'],
  ['It was almost ten o’clock, and his eyes burned.', 'He could hear his sister’s video game through the wall.', 'Omar scooped out the wet mess, dried the cone with a towel, and started over.']]}
const P_FOX: Passage = {title: 'Built for the Desert', paras: [['The fennec fox lives in the Sahara, where the afternoon sand can be hot enough to burn bare skin.', 'It spends the day in a cool burrow under the ground.', 'After the sun sets, it comes out to hunt.'],
  ['A fennec fox’s ears can be six inches long, which is huge for an animal the size of a small cat.', 'Blood moving through the thin skin of the ears gives off heat into the air.', 'The ears also pick up the tiny sounds of insects moving under the sand.']]}
const P_BELL: Passage = {title: 'The Tests', paras: [['Ms. Bell set the stack of tests on her desk and looked out at the class.', '“I graded these last night,” she said.', 'The corners of her mouth turned up, and she reached into her bag for a box of stickers.']]}
const P_ROSA: Passage = {title: 'Soup', paras: [['Rosa’s grandmother stood at the stove with her eyes closed, stirring the pot.', '“More salt?” Rosa asked, holding up the recipe card.', 'Her grandmother laughed and waved the card away.', 'She tasted the soup, tossed in a pinch of something from an unmarked jar, and nodded.']]}
const P_BEES: Passage = {title: 'The Waggle Dance', paras: [['When a honeybee finds a field of flowers, it flies back to the hive and begins to dance.', 'It runs in a short straight line, waggling its body, then circles back and does it again.', 'The direction of the line points the way to the flowers.'],
  ['The longer the bee waggles, the farther away the flowers are.', 'Other bees crowd close to follow the dance.', 'Soon they leave the hive and fly straight to the same field.']]}
const P_KITE: Passage = {title: 'The Kite', paras: [['Jun let out more string, and the kite climbed.', 'Then the wind dropped, and the kite dipped toward the trees.', 'Jun ran backward across the field, pulling hard, his eyes never leaving the sky.', 'When the kite steadied, he laughed out loud.']]}
const P_THEO: Passage = {title: 'The Trumpet in the Closet', paras: [
  ['For two years, the trumpet case had sat on the top shelf of Theo’s closet.', 'He had quit band the week after the fall concert, the one where his solo had come out as a squeak in front of the whole school.'],
  ['On Saturday, his little cousin Bea found the case and dragged it into the hall.', '“Play something,” she begged.', 'Theo started to say no.', 'Then he saw that she had already set up a row of stuffed animals as an audience.'],
  ['The first notes wobbled.', 'Bea clapped anyway.', 'Theo tried the song again, slower this time, and his fingers began to remember.', 'When his mother came to call them for lunch, the two of them were marching up and down the hall.'],
  ['That night, Theo did not put the trumpet back on the top shelf.', 'He left it on his desk, next to his backpack.']]}

export const ELA_LESSONS: ElaLesson[] = [
  {code: 'PH1.3', climb: 'PH', level: 1, grade: 'K', name: 'Short a words', short: 'Short a words', tool: 'Sound boxes and the blending slider', steps: {
    warmup: {note: 'Questions on the skill before this one: consonant sounds.', items: [
      {type: 'choice', prompt: 'Listen. Which letter makes this sound?', sound: 'm', choices: ['s', 'm', 't'], answer: 1, hint: 'Listen again. Your lips close for this sound.'},
      {type: 'choice', prompt: 'Listen. Which letter makes this sound?', sound: 't', choices: ['t', 'p', 'n'], answer: 0, hint: 'Listen again. Your tongue taps behind your teeth.'},
      {type: 'pick', prompt: 'Which sound does this letter make?', show: 'p', options: [{sound: 'n'}, {sound: 'd'}, {sound: 'p'}], answer: 2, hint: 'Listen to each one again. This sound pops off your lips.'}]},
    showMe: [
      {caption: 'This is the letter a. In short words it often says its short sound. Tap the letter to hear it.', view: {letter: 'a', video: true}, sound: 'a'},
      {caption: 'Let’s read a word. Tap each letter to hear its sound.', view: {word: 'mat'}, demo: 'taps'},
      {caption: 'Now drag the dot under the letters to blend the sounds together: mat.', view: {word: 'mat'}, demo: 'slide'},
      {caption: 'Change the first sound to s. The middle is still short a. Tap each letter, then blend. Now it says sat.', view: {word: 'sat', mark: 0}, demo: 'both'},
      {caption: 'Some words have a part to learn by heart. In “the”, t and h work together. The e is the heart part.', view: {heartWord: 'the', heart: 2}},
      {caption: 'Now we can read a sentence: The cat sat.', view: {sentence: 'The cat sat.'}}],
    together: {problems: [
      {type: 'build', word: 'cat', coach: 'Say cat slowly. Put in the letter for the first sound, then the middle, then the last. Then tap each letter and drag the dot to blend.'},
      {type: 'chain', from: 'cat', word: 'cap', coach: 'Say cat, then cap. Only one sound changed. Tap the × on that box to take the letter out, then put in the new letter. Blend to check.'},
      {type: 'read', word: 'man', foils: ['men', 'map'], coach: 'Tap each letter to hear its sound. Then drag the dot to blend them.'},
      {type: 'sentence', before: 'The', after: 'sat on a mat.', word: 'cat', choices: ['cot', 'cat', 'cut'], coach: 'Look at the middle letter of each word. You need the short a sound.', hint: 'Read your sentence. Does it make sense? Look at the middle letter.'}],
      spares: [{type: 'build', word: 'map', coach: 'Say map slowly. First sound, middle sound, last sound. Then blend it.'}, {type: 'read', word: 'pan', foils: ['pin', 'pat'], coach: 'Tap each letter to hear its sound. Then drag the dot to blend them.'}]},
    yourself: {problems: [
      {type: 'build', word: 'nap'},
      {type: 'chain', from: 'nap', word: 'tap'},
      {type: 'read', word: 'sad', foils: ['sat', 'sod']},
      {type: 'sentence', before: 'Pam has a', after: '.', word: 'hat', choices: ['hit', 'hot', 'hat'], hint: 'Read your sentence. Does it make sense? Look at the middle letter.'}],
      spares: [{type: 'build', word: 'pan'}, {type: 'read', word: 'mad', foils: ['mat', 'mud']}]},
    mastery: {passMark: 80, items: [
      {type: 'choice', prompt: 'Listen. Tap the word you hear.', say: 'tap', choices: ['top', 'tap', 'tip'], answer: 1},
      {type: 'choice', prompt: 'Which word has the short a sound?', choices: ['pan', 'pin', 'pen'], answer: 0},
      {type: 'build', word: 'sat'},
      {type: 'choice', prompt: 'Listen. Tap the word you hear.', say: 'ham', choices: ['him', 'hum', 'ham'], answer: 2},
      {type: 'sentence', before: 'A cat', after: 'on the mat.', word: 'sat', choices: ['sat', 'sit', 'set']}]}}},

  {code: 'SB4.1', climb: 'SB', level: 4, grade: '3', name: 'Join two sentences (compound sentences)', short: 'Join two sentences', tool: 'Sentence strips and the joiner', steps: {
    warmup: {note: 'Questions on the skill before this one: joining two subjects or two actions.', items: [
      {type: 'choice', small: true, prompt: 'Mia ran home. Leo ran home. Which sentence joins them?', choices: ['Mia ran Leo home.', 'Mia and Leo ran home.', 'Mia, Leo and ran home.'], answer: 1, hint: 'Two people did the same thing. Join the two names with and.'},
      {type: 'choice', small: true, prompt: 'The dog barked. The dog jumped. Which sentence joins them?', choices: ['The dog barked and jumped.', 'The dog barked jumped.', 'The dog and barked jumped.'], answer: 0, hint: 'One dog did two things. Join the two actions with and.'},
      {type: 'choice', small: true, prompt: 'We can walk. We can ride. Which sentence joins them?', choices: ['We can walk ride or.', 'We can walk but ride.', 'We can walk or ride.'], answer: 2, hint: 'It is a choice between two actions. Use or.'}]},
    showMe: [
      {caption: 'Here are two short sentences. Each one is a whole idea.', view: {strips: ['The dog barked.', 'The cat hid.']}},
      {caption: 'To join them, put a comma where the first sentence ends.', view: {joined: ['The dog barked', ',', '', 'the cat hid.']}},
      {caption: 'Then add a joining word. “And” adds one idea to another.', view: {joined: ['The dog barked', ',', 'and', 'the cat hid.']}},
      {caption: 'The capital letter in the middle goes away, unless the word is a name or I.', view: {joined: ['The dog barked', ',', 'and', 'the cat hid.'], lower: true}},
      {caption: '“But” shows that the second idea goes against the first.', view: {joined: ['I wanted to play', ',', 'but', 'it was raining.']}},
      {caption: '“So” tells what happened because of the first idea.', view: {joined: ['It was raining', ',', 'so', 'we stayed inside.']}}],
    together: {problems: [
      {type: 'join', a: 'The dog barked.', b: 'The cat hid.', ok: ['and', 'so'], coach: 'First pick the joining word. Then tap the spot where the comma goes.'},
      {type: 'join', a: 'Ana wanted to swim.', b: 'The pool was closed.', ok: ['but'], coach: 'Does the second idea add to the first, go against it, or happen because of it?'},
      {type: 'join', a: 'It started to rain.', b: 'We went inside.', ok: ['so', 'and'], coach: 'The comma goes at the end of the first sentence, before the joining word.'},
      {type: 'choice', small: true, prompt: 'Which sentence is written correctly?', choices: ['Max ran fast but, he missed the bus.', 'Max ran fast, But he missed the bus.', 'Max ran fast, but he missed the bus.'], answer: 2, hint: 'The comma comes before the joining word, and the joining word has no capital letter.', coach: 'Check two things: where the comma is, and the capital letters.'}],
      spares: [{type: 'join', a: 'The lights went out.', b: 'We lit a candle.', ok: ['so', 'and'], coach: 'Pick the joining word, then place the comma.'}]},
    yourself: {problems: [
      {type: 'join', a: 'I studied hard.', b: 'I passed the test.', ok: ['so', 'and']},
      {type: 'join', a: 'Leo was tired.', b: 'He kept running.', ok: ['but']},
      {type: 'join', a: 'Dad cooked dinner.', b: 'Mom set the table.', ok: ['and']},
      {type: 'choice', small: true, prompt: 'Which sentence is written correctly?', choices: ['The bell rang, and we lined up.', 'The bell rang and, we lined up.', 'The bell rang, And we lined up.'], answer: 0, hint: 'The comma comes before the joining word, and the joining word has no capital letter.'}],
      spares: [{type: 'join', a: 'Nia missed the bus.', b: 'She walked to school.', ok: ['so']}]},
    mastery: {passMark: 80, numbered: ['Jada planted a seed.', 'She watered it every day.', 'The seed did not grow.', 'Jada moved the pot to the window.', 'A small green leaf came up and, Jada smiled.'], items: [
      {type: 'choice', small: true, prompt: 'What is the best way to combine sentences 1 and 2?', choices: ['Jada planted a seed and, she watered it every day.', 'Jada planted a seed, and she watered it every day.', 'Jada planted a seed, She watered it every day.'], answer: 1},
      {type: 'choice', prompt: 'Which word best joins sentences 2 and 3? “She watered it every day, ___ the seed did not grow.”', choices: ['so', 'and', 'but'], answer: 2},
      {type: 'choice', small: true, prompt: 'What is the best way to combine sentences 3 and 4?', choices: ['The seed did not grow, so Jada moved the pot to the window.', 'The seed did not grow, Jada moved the pot to the window.', 'The seed did not grow so Jada, moved the pot to the window.'], answer: 0},
      {type: 'choice', small: true, prompt: 'What change should be made in sentence 5?', choices: ['Change and to but.', 'Move the comma so it comes before and.', 'Make no change.'], answer: 1},
      {type: 'join', a: 'The plant grew tall.', b: 'Jada gave it a bigger pot.', ok: ['so', 'and']}]}}},

  {code: 'WP5.3', climb: 'WP', level: 5, grade: '5', name: 'Latin roots: port, rupt, aud', short: 'Latin roots', tool: 'Word-part tiles', steps: {
    warmup: {note: 'Questions on the skill before this one: the roots geo, photo and graph.', items: [
      {type: 'choice', small: true, prompt: 'The root geo means earth. What does a geologist study?', choices: ['Rocks and the earth', 'Stars and planets', 'Animals and plants'], answer: 0, hint: 'Find the root geo in the word. It means earth.'},
      {type: 'choice', prompt: 'Which word has a root that means light?', choices: ['geography', 'autograph', 'photograph'], answer: 2, hint: 'The root photo means light. Look for it in each word.'},
      {type: 'choice', small: true, prompt: 'The root graph means write. Which word means a name written by the person’s own hand?', choices: ['autograph', 'geography', 'photograph'], answer: 0, hint: 'Auto means self. Graph means write.'}]},
    showMe: [
      {caption: 'Many long words are built from smaller parts. The main part is called the root. This root is port. It comes from Latin, and it means carry.', view: {tiles: ['port']}},
      {caption: 'Put trans in front. Trans means across. Transport means to carry across.', view: {tiles: ['trans', 'port'], equals: 'transport', means: 'to carry across'}},
      {caption: 'Now put able at the end. Something portable can be carried.', view: {tiles: ['port', 'able'], equals: 'portable', means: 'can be carried'}},
      {caption: 'The root rupt means break. To interrupt is to break in between.', view: {tiles: ['inter', 'rupt'], equals: 'interrupt', means: 'to break in between'}},
      {caption: 'The root aud means hear. Something audible can be heard.', view: {tiles: ['aud', 'ible'], equals: 'audible', means: 'can be heard'}},
      {caption: 'When you meet a new word, look for a root you know. It is a clue to what the word means.', view: {tiles: ['e', 'rupt'], equals: 'erupt', means: 'to break out'}}],
    together: {problems: [
      {type: 'parts', meaning: 'to carry across', answer: ['trans', 'port'], pool: ['able', 'port', 'rupt', 'trans', 'inter'], coach: 'Find the root that means carry. Then find the part that means across. Tap them in the order you say them.'},
      {type: 'parts', meaning: 'can be heard', answer: ['aud', 'ible'], pool: ['port', 'ible', 'aud', 'dis', 'rupt'], coach: 'Which root means hear? The ending tells you it can be done.'},
      {type: 'root', word: ['inter', 'rupt', 'ion'], answer: 1, coach: 'The root is the main part. The parts in front of it and behind it are added on.'},
      {type: 'choice', small: true, prompt: 'The speaker’s voice was barely audible in the back row. What does audible mean?', choices: ['easy to see', 'able to be heard', 'very loud'], answer: 1, coach: 'Find the root in audible. What does it mean?',
        traps: ['That is about seeing. Find the root in audible and think about what it means.', null, 'Read the sentence again. The word “barely” is a clue.']}],
      spares: [{type: 'parts', meaning: 'to carry out of a country', answer: ['ex', 'port'], pool: ['rupt', 'ex', 'port', 'able', 'aud'], coach: 'Find the root that means carry. Then find the part that means out.'}]},
    yourself: {problems: [
      {type: 'parts', meaning: 'to break in between', answer: ['inter', 'rupt'], pool: ['trans', 'rupt', 'port', 'inter', 'ible']},
      {type: 'parts', meaning: 'can be carried', answer: ['port', 'able'], pool: ['able', 'aud', 'port', 'ex', 'rupt']},
      {type: 'root', word: ['trans', 'port', 'ation'], answer: 1},
      {type: 'choice', small: true, prompt: 'The pipe had a rupture, and water sprayed everywhere. What happened to the pipe?', choices: ['It broke open.', 'It was carried away.', 'It made a loud sound.'], answer: 0, hint: 'Find the root in rupture. What does that root mean?'}],
      spares: [{type: 'parts', meaning: 'to carry into a country', answer: ['im', 'port'], pool: ['port', 'im', 'rupt', 'ible', 'dis']}]},
    mastery: {passMark: 80, items: [
      {type: 'choice', prompt: 'Which word means to carry goods out of a country?', choices: ['export', 'erupt', 'audio'], answer: 0},
      {type: 'choice', small: true, prompt: 'The class sat in the auditorium. What is an auditorium mostly for?', choices: ['Hearing a speaker or a show', 'Carrying heavy things', 'Breaking things apart'], answer: 0},
      {type: 'parts', meaning: 'to break apart', answer: ['dis', 'rupt'], pool: ['port', 'dis', 'aud', 'rupt', 'able']},
      {type: 'choice', small: true, prompt: 'A sudden storm disrupted the game. What did the storm do?', choices: ['It carried the game to a new place.', 'It broke up the game.', 'It made the game easier to hear.'], answer: 1},
      {type: 'choice', prompt: 'Which word has a root that means hear?', choices: ['portable', 'audience', 'rupture'], answer: 1}]}}},

  {code: 'RC4.1', climb: 'RC', level: 4, grade: '5', name: 'Inference with evidence', short: 'Inference with evidence', tool: 'Highlighter and cross-out', steps: {
    warmup: {note: 'The same kind of question on easier text, one level down.', items: [
      {type: 'choice', small: true, passage: P_MAYA, prompt: 'What can the reader tell about the weather?', choices: ['It is very cold.', 'It is raining hard.', 'It is a hot afternoon.'], answer: 0, hint: 'Look at what Maya does with her jacket and her hat.'},
      {type: 'choice', small: true, passage: P_DEVON, prompt: 'How does Devon most likely feel?', choices: ['bored', 'nervous', 'angry'], answer: 1, hint: 'Think about why a person keeps checking the clock and then takes a deep breath.'},
      {type: 'choice', small: true, passage: P_GARDEN, prompt: 'What can the reader tell about the garden?', choices: ['It has not been watered for a while.', 'It was planted this morning.', 'It gets too much shade.'], answer: 0, hint: 'Look at how the beds and the plants are described, and at what Mr. Ortiz goes to find.'}]},
    showMe: [
      {caption: 'An author does not tell you everything. Sometimes you work it out from clues in the text. That is called an inference. Read this story first.', view: {passage: P_LENA}},
      {caption: 'Read the question. It asks why Lena does something. The story never says why, so we need clues.', view: {passage: P_LENA, question: 'Why does Lena sit with the new boy?', choices: ['There is no room at her friends’ table.', 'She knows how it feels to be new.', 'A teacher asked her to sit there.']}},
      {caption: 'Here is a clue. Lena remembers her own first week at this school.', view: {passage: P_LENA, lit: [3], question: 'Why does Lena sit with the new boy?', choices: ['There is no room at her friends’ table.', 'She knows how it feels to be new.', 'A teacher asked her to sit there.']}},
      {caption: 'Here is another clue. The boy is new, and he is sitting alone.', view: {passage: P_LENA, lit: [2, 3], question: 'Why does Lena sit with the new boy?', choices: ['There is no room at her friends’ table.', 'She knows how it feels to be new.', 'A teacher asked her to sit there.']}},
      {caption: 'Now check each answer against the text. No teacher is in this story, so cross that answer out.', view: {passage: P_LENA, lit: [2, 3], question: 'Why does Lena sit with the new boy?', choices: ['There is no room at her friends’ table.', 'She knows how it feels to be new.', 'A teacher asked her to sit there.'], cross: {2: 'Not in the text'}}},
      {caption: 'Her friends pointed to an empty seat, so there was room. This answer says the opposite of the text. Cross it out.', view: {passage: P_LENA, lit: [1, 2, 3], question: 'Why does Lena sit with the new boy?', choices: ['There is no room at her friends’ table.', 'She knows how it feels to be new.', 'A teacher asked her to sit there.'], cross: {0: 'Opposite of the text', 2: 'Not in the text'}}},
      {caption: 'The answer that is left fits both clues. Lena remembers being new, so she knows how the boy feels.', view: {passage: P_LENA, lit: [2, 3], question: 'Why does Lena sit with the new boy?', choices: ['There is no room at her friends’ table.', 'She knows how it feels to be new.', 'A teacher asked her to sit there.'], cross: {0: 'Opposite of the text', 2: 'Not in the text'}, right: 1}}],
    together: {problems: [
      {then: true, type: 'evidence', passage: P_OMAR, prompt: 'Tap the sentence that BEST shows Omar keeps going even when he is tired.', answer: [5], coach: 'Find the clue first. Tap a sentence to highlight it, then press Check.', hint: 'Look in paragraph 2. Find what Omar does, not what is around him.'},
      {type: 'choice', small: true, passage: P_OMAR, mark: [5], prompt: 'What can the reader tell about Omar?', choices: ['He is determined to make his project work.', 'He wishes he could play video games instead.', 'He does not care about the science fair.'], answer: 0, coach: 'Use the sentence you highlighted. What does it show about Omar?',
        traps: [null, 'The video game is a detail in the story. Nothing in the text says Omar wants to play.', 'That is the opposite of what Omar does. Look at the highlighted sentence.']},
      {then: true, type: 'choice', small: true, passage: P_FOX, prompt: 'Why does the fennec fox most likely hunt at night?', choices: ['The desert is cooler after the sun sets.', 'It cannot see in the daytime.', 'Insects only come out at night.'], answer: 0, coach: 'The text does not say why. Look for clues about the daytime in paragraph 1.',
        traps: [null, 'The text says nothing about the fox’s eyes. Stay with what the text tells you. Look at paragraph 1.', 'The text does not say when insects come out. Look at paragraph 1.']},
      {type: 'two', passage: P_FOX, prompt: 'Choose the TWO details that BEST support the idea that the fox’s ears do more than one job.', choices: ['The ears can be six inches long.', 'Blood moving through the ears gives off heat.', 'The ears pick up the sounds of insects under the sand.', 'The fox is the size of a small cat.'], answers: [1, 2], coach: 'A job is something the ears do. Which details tell what the ears do?', hint: 'One of your choices tells how the ears or the fox look, not what the ears do. Look at paragraph 2 again.'}],
      spares: [{type: 'choice', small: true, passage: P_BELL, prompt: 'What can the reader tell about the tests?', choices: ['The class did well.', 'The tests were lost.', 'Ms. Bell has not graded them yet.'], answer: 0, coach: 'Look at what Ms. Bell does at the end.', hint: 'Look at Ms. Bell’s face and at what she takes out of her bag.'}]},
    yourself: {problems: [
      {then: true, type: 'evidence', passage: P_ROSA, prompt: 'Tap the sentence that BEST shows Rosa’s grandmother does not need the recipe.', answer: [2, 3], hint: 'Look for what the grandmother does when Rosa holds up the card.'},
      {type: 'choice', small: true, passage: P_ROSA, prompt: 'What can the reader tell about Rosa’s grandmother?', choices: ['She has made this soup many times.', 'She is just learning to cook.', 'She does not want Rosa in the kitchen.'], answer: 0, hint: 'Think about how she cooks: eyes closed, no card, an unmarked jar.'},
      {then: true, type: 'choice', small: true, passage: P_BEES, prompt: 'What is the dance most likely for?', choices: ['It tells other bees where to find food.', 'It warns other bees about danger.', 'It keeps the hive warm.'], answer: 0, hint: 'Look at what the other bees do after they follow the dance.'},
      {type: 'evidence', passage: P_BEES, prompt: 'Tap the sentence that BEST shows the other bees understand the dance.', answer: [5], hint: 'Look in paragraph 2. Find what the other bees do next.'}],
      spares: [{type: 'choice', small: true, passage: P_KITE, prompt: 'How does Jun most likely feel when the kite dips toward the trees?', choices: ['worried', 'bored', 'proud'], answer: 0, hint: 'Look at what Jun does with his body and his eyes.'}]},
    mastery: {passMark: 80, passage: P_THEO, items: [
      {type: 'choice', small: true, prompt: 'Why did Theo most likely quit band?', choices: ['He was embarrassed by his mistake at the concert.', 'He did not have time to practice.', 'His family asked him to stop.'], answer: 0},
      {type: 'evidence', prompt: 'Tap the sentence that BEST shows Theo is unsure about playing again.', answer: [4]},
      {type: 'choice', small: true, prompt: 'What can the reader tell about Bea?', choices: ['She enjoys hearing Theo play, even when it is not perfect.', 'She plays the trumpet better than Theo does.', 'She wants to keep the trumpet for herself.'], answer: 0},
      {type: 'two', prompt: 'Choose the TWO details that BEST support the idea that Theo may go back to playing the trumpet.', choices: ['His solo came out as a squeak.', 'He did not put the trumpet back on the top shelf.', 'Bea set up a row of stuffed animals.', 'He left the trumpet on his desk, next to his backpack.'], answers: [1, 3]},
      {type: 'choice', small: true, prompt: 'What will Theo most likely do next?', choices: ['Give the trumpet to Bea', 'Hide the trumpet in the closet again', 'Play the trumpet again soon'], answer: 2}]}}},
]
export const elaLesson = (code: string) => ELA_LESSONS.find(l => l.code === code) ?? ELA_LESSONS[0]
export const elaClimb = (code: string) => ELA_CLIMBS.find(c => c.code === code)!
