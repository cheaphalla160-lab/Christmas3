export type VocabId =
  | 'christmas_candle'
  | 'christmas_cake'
  | 'christmas_cookies'
  | 'christmas_bell'
  | 'christmas_tree'
  | 'santa_claus';

export interface VocabItem {
  id: VocabId;
  word: string;
  zh: string;
  ipa: string;
  syllables: string;
  example: string;
  exampleZh: string;
  imageUrl: string;
  targetCount: number;
  accentHex: string;
  fallbackSymbol: string;
}

export const TARGET_PER_ITEM = 3;

export const VOCAB_ITEMS: readonly VocabItem[] = [
  {
    id: 'christmas_candle',
    word: 'Christmas candle',
    zh: '圣诞蜡烛',
    ipa: '/ˈkrɪsməs ˈkændəl/',
    syllables: 'Christ·mas can·dle',
    example: 'We light a warm Christmas candle on the table.',
    exampleZh: '我们在桌上点起一支温暖的圣诞蜡烛。',
    imageUrl: '/src/assets/images/christmas_candle_1798012733331.jpg',
    targetCount: TARGET_PER_ITEM,
    accentHex: '#C83232',
    fallbackSymbol: '🕯',
  },
  {
    id: 'christmas_cake',
    word: 'Christmas cake',
    zh: '圣诞蛋糕',
    ipa: '/ˈkrɪsməs keɪk/',
    syllables: 'Christ·mas cake',
    example: 'Mom baked a sweet Christmas cake with berries.',
    exampleZh: '妈妈烤了一个带有浆果的甜圣诞蛋糕。',
    imageUrl: '/src/assets/images/christmas_cake_1798012733912.jpg',
    targetCount: TARGET_PER_ITEM,
    accentHex: '#B6465F',
    fallbackSymbol: '🎂',
  },
  {
    id: 'christmas_cookies',
    word: 'Christmas cookies',
    zh: '圣诞饼干',
    ipa: '/ˈkrɪsməs ˈkʊkiz/',
    syllables: 'Christ·mas cook·ies',
    example: 'The children decorated star-shaped Christmas cookies.',
    exampleZh: '孩子们装饰了星星形状的圣诞饼干。',
    imageUrl: '/src/assets/images/christmas_cookies_1798012734473.jpg',
    targetCount: TARGET_PER_ITEM,
    accentHex: '#B86E22',
    fallbackSymbol: '🍪',
  },
  {
    id: 'christmas_bell',
    word: 'Christmas bell',
    zh: '圣诞铃铛',
    ipa: '/ˈkrɪsməs bɛl/',
    syllables: 'Christ·mas bell',
    example: 'Listen to the shiny golden Christmas bell ring!',
    exampleZh: '听那闪亮的金色圣诞铃铛响起来了！',
    imageUrl: '/src/assets/images/christmas_bell_1798012734036.jpg',
    targetCount: TARGET_PER_ITEM,
    accentHex: '#C98A16',
    fallbackSymbol: '🔔',
  },
  {
    id: 'christmas_tree',
    word: 'Christmas tree',
    zh: '圣诞树',
    ipa: '/ˈkrɪsməs triː/',
    syllables: 'Christ·mas tree',
    example: 'There is a bright star on top of the Christmas tree.',
    exampleZh: '圣诞树顶上有一颗闪亮的星星。',
    imageUrl: '/src/assets/images/christmas_tree_1798012735090.jpg',
    targetCount: TARGET_PER_ITEM,
    accentHex: '#1E6B4B',
    fallbackSymbol: '🎄',
  },
  {
    id: 'santa_claus',
    word: 'Santa Claus',
    zh: '圣诞老人',
    ipa: '/ˈsæntə klɔːz/',
    syllables: 'San·ta Claus',
    example: 'Santa Claus waves cheerfully with a bag of gifts.',
    exampleZh: '圣诞老人带着一袋礼物开心地挥手。',
    imageUrl: '/src/assets/images/santa_claus_1798012733760.jpg',
    targetCount: TARGET_PER_ITEM,
    accentHex: '#C22B2B',
    fallbackSymbol: '🎅',
  },
] as const;

export const TOTAL_TARGET = VOCAB_ITEMS.length * TARGET_PER_ITEM; // 18

export const VOCAB_MAP: Record<VocabId, VocabItem> = VOCAB_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<VocabId, VocabItem>
);

export type Difficulty = 'relaxed' | 'normal' | 'fast';
export type GameMode = 'catch_all' | 'listen_catch';

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  zhLabel: string;
  fallSpeedPxPerSec: [number, number];
  spawnIntervalMs: number;
  maxOnScreen: number;
  multiplier: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  relaxed: {
    id: 'relaxed',
    label: 'Relaxed',
    zhLabel: '轻松',
    fallSpeedPxPerSec: [52, 74],
    spawnIntervalMs: 1180,
    maxOnScreen: 7,
    multiplier: 1.0,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    zhLabel: '标准',
    fallSpeedPxPerSec: [76, 108],
    spawnIntervalMs: 920,
    maxOnScreen: 8,
    multiplier: 1.25,
  },
  fast: {
    id: 'fast',
    label: 'Fast',
    zhLabel: '挑战',
    fallSpeedPxPerSec: [108, 148],
    spawnIntervalMs: 700,
    maxOnScreen: 9,
    multiplier: 1.5,
  },
};

export function createEmptyCounts(): Record<VocabId, number> {
  return {
    christmas_candle: 0,
    christmas_cake: 0,
    christmas_cookies: 0,
    christmas_bell: 0,
    christmas_tree: 0,
    santa_claus: 0,
  };
}
