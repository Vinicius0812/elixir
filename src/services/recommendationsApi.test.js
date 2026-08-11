import {
  buildLocalIngredientCatalog,
  isAssumedBasicIngredient,
  normalizeIngredientName,
  rankLocalRecommendations,
} from './recommendationsApi';

const makeDrink = (id, name, ingredients) => {
  const drink = {
    idDrink: id,
    strDrink: name,
    strInstructions: 'Misture e sirva.',
  };

  ingredients.forEach((ingredient, index) => {
    drink[`strIngredient${index + 1}`] = ingredient;
  });

  return drink;
};

describe('recommendationsApi local fallback', () => {
  it('normalizes names and recognizes exact basic ingredients', () => {
    expect(normalizeIngredientName('  AÇÚCAR   Refinado ')).toBe(
      'acucar refinado',
    );
    expect(isAssumedBasicIngredient('Água')).toBe(true);
    expect(isAssumedBasicIngredient('Água com gás')).toBe(false);
  });

  it('builds a unique catalog without assumed basics', () => {
    const drinks = [
      makeDrink('1', 'Um', ['Gin', 'Açúcar']),
      makeDrink('2', 'Dois', ['gin', 'Limão', 'Gelo']),
    ];

    expect(buildLocalIngredientCatalog(drinks).map((item) => item.name)).toEqual(
      ['Gin', 'Limão'],
    );
  });

  it('includes the 60 percent boundary and automatically matches basics', () => {
    const drinks = [
      makeDrink('1', 'Teste 60', [
        'Gin',
        'Limão',
        'Vermute',
        'Água tônica',
        'Gelo',
      ]),
    ];
    const result = rankLocalRecommendations(drinks, [
      { id: 'gin', name: 'Gin' },
      { id: 'lemon', name: 'Limão' },
    ]);

    expect(result.items[0].match).toMatchObject({
      coveragePercent: 60,
      matchedCount: 3,
      consideredCount: 5,
      isComplete: false,
    });
  });

  it('returns up to three lower coverage recipes as near matches', () => {
    const drinks = [
      makeDrink('1', 'Alpha', ['Gin', 'Limão', 'Vermute']),
      makeDrink('2', 'Beta', ['Rum', 'Coco', 'Abacaxi']),
      makeDrink('3', 'Gama', ['Vodka', 'Café', 'Licor']),
      makeDrink('4', 'Delta', ['Tequila', 'Limão', 'Licor']),
    ];
    const result = rankLocalRecommendations(drinks, [
      { id: 'gin', name: 'Gin' },
    ]);

    expect(result.items).toHaveLength(0);
    expect(result.nearMatches).toHaveLength(3);
    expect(result.nearMatches[0].drink.idDrink).toBe('1');
  });
});
