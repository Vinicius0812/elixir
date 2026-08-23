const CATEGORY_DEFINITIONS = [
  {
    key: 'spirits',
    title: 'Destilados',
    icon: 'wine-outline',
    keywords: [
      'gin',
      'vodka',
      'rum',
      'cachaca',
      'tequila',
      'whisky',
      'whiskey',
      'bourbon',
      'conhaque',
      'brandy',
      'saque',
      'pisco',
    ],
  },
  {
    key: 'liqueurs',
    title: 'Licores e aperitivos',
    icon: 'sparkles-outline',
    keywords: [
      'licor',
      'triple sec',
      'curacao',
      'campari',
      'aperol',
      'vermute',
      'vermouth',
      'amaretto',
      'cointreau',
      'bitter',
      'vinho',
      'espumante',
      'champagne',
    ],
  },
  {
    key: 'mixers',
    title: 'Sucos e misturas',
    icon: 'water-outline',
    keywords: [
      'suco',
      'refrigerante',
      'agua com gas',
      'agua tonica',
      'tonica',
      'soda',
      'ginger ale',
      'ginger beer',
      'xarope',
      'grenadine',
      'leite',
      'creme',
      'cafe',
      'cha',
      'energetico',
    ],
  },
  {
    key: 'fruit',
    title: 'Frutas e cítricos',
    icon: 'leaf-outline',
    keywords: [
      'limao',
      'laranja',
      'abacaxi',
      'morango',
      'cereja',
      'maca',
      'maracuja',
      'coco',
      'melancia',
      'melao',
      'uva',
      'kiwi',
      'framboesa',
      'amora',
      'pessego',
      'manga',
      'banana',
      'grapefruit',
      'toranja',
      'fruta',
    ],
  },
  {
    key: 'garnishes',
    title: 'Ervas e complementos',
    icon: 'flower-outline',
    keywords: [
      'hortela',
      'alecrim',
      'manjericao',
      'canela',
      'gengibre',
      'acucar',
      'mel',
      'sal',
      'pimenta',
      'clara',
      'ovo',
      'gelo',
      'azeitona',
    ],
  },
];

const OTHER_CATEGORY = {
  key: 'other',
  title: 'Outros ingredientes',
  icon: 'grid-outline',
};

const normalize = (value = '') =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR');

export function getIngredientCategory(name) {
  const normalizedName = normalize(name);

  return (
    CATEGORY_DEFINITIONS.find((category) =>
      category.keywords.some((keyword) => normalizedName.includes(keyword)),
    ) ?? OTHER_CATEGORY
  );
}

export function groupIngredientsByCategory(ingredients) {
  const buckets = new Map(
    [...CATEGORY_DEFINITIONS, OTHER_CATEGORY].map((category) => [
      category.key,
      { ...category, data: [] },
    ]),
  );

  ingredients.forEach((ingredient) => {
    const category = getIngredientCategory(ingredient.name);
    buckets.get(category.key).data.push(ingredient);
  });

  return [...buckets.values()].filter((category) => category.data.length > 0);
}

