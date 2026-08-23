import {
  getIngredientCategory,
  groupIngredientsByCategory,
} from './ingredientCategories';

describe('ingredientCategories', () => {
  it.each([
    ['Cachaça', 'spirits'],
    ['Licor de café', 'liqueurs'],
    ['Água com gás', 'mixers'],
    ['Suco de limão', 'mixers'],
    ['Maracujá', 'fruit'],
    ['Hortelã', 'garnishes'],
    ['Ingrediente especial', 'other'],
  ])('classifies %s as %s', (ingredientName, categoryKey) => {
    expect(getIngredientCategory(ingredientName).key).toBe(categoryKey);
  });

  it('groups ingredients using the navigation order', () => {
    const groups = groupIngredientsByCategory([
      { id: 'lime', name: 'Limão' },
      { id: 'gin', name: 'Gin' },
      { id: 'tonic', name: 'Água tônica' },
    ]);

    expect(groups.map((group) => group.key)).toEqual([
      'spirits',
      'mixers',
      'fruit',
    ]);
    expect(groups[0].data).toEqual([{ id: 'gin', name: 'Gin' }]);
  });
});
