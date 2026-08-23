import {
  buildDrinkPayload,
  createDrinkForm,
  createIngredient,
  validateDrinkStep,
} from './drinkForm';

describe('drinkForm', () => {
  it('validates duplicated ingredients ignoring accents and casing', () => {
    const form = {
      ...createDrinkForm(),
      instructions: 'Misture todos os ingredientes com gelo.',
      ingredients: [
        createIngredient({ name: 'Limão' }),
        createIngredient({ name: 'limao' }),
      ],
    };

    expect(validateDrinkStep(form, 1)).toBe(
      'Cada ingrediente deve aparecer apenas uma vez.',
    );
  });

  it('builds the API payload from structured fields', () => {
    const form = {
      ...createDrinkForm(),
      name: '  Novo drink  ',
      description: '',
      imageUrl: '',
      categoryId: 'category-1',
      instructions: ' Misture e sirva com gelo. ',
      status: 'PUBLISHED',
      ingredients: [
        createIngredient({
          name: ' Limão ',
          amount: '50,5',
          unit: ' ml ',
          role: 'ESSENTIAL',
        }),
      ],
    };

    expect(buildDrinkPayload(form)).toEqual({
      name: 'Novo drink',
      description: null,
      imageUrl: null,
      categoryId: 'category-1',
      isAlcoholic: true,
      instructions: 'Misture e sirva com gelo.',
      status: 'PUBLISHED',
      ingredients: [
        {
          name: 'Limão',
          amount: '50.5',
          unit: 'ml',
          role: 'ESSENTIAL',
          sortOrder: 0,
        },
      ],
    });
  });
});
