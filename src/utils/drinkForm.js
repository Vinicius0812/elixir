const AMOUNT_PATTERN = /^\d+(?:[.,]\d{1,3})?$/;

let ingredientSequence = 0;

export const EMPTY_DRINK_FORM = {
  name: '',
  description: '',
  imageUrl: '',
  categoryId: '',
  isAlcoholic: true,
  instructions: '',
  status: 'DRAFT',
  ingredients: [],
};

export function createIngredient(values = {}) {
  ingredientSequence += 1;
  return {
    key: values.key ?? `ingredient-${Date.now()}-${ingredientSequence}`,
    name: values.name ?? '',
    amount: values.amount ?? '',
    unit: values.unit ?? '',
    role: values.role ?? 'ESSENTIAL',
  };
}

export function createDrinkForm(drink) {
  if (!drink) {
    return {
      ...EMPTY_DRINK_FORM,
      ingredients: [createIngredient()],
    };
  }

  return {
    name: drink.name ?? '',
    description: drink.description ?? '',
    imageUrl: drink.imageUrl ?? '',
    categoryId: drink.category?.id ?? '',
    isAlcoholic: Boolean(drink.isAlcoholic),
    instructions: drink.instructions ?? '',
    status: drink.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
    ingredients:
      drink.ingredients?.length > 0
        ? drink.ingredients.map((ingredient, index) =>
            createIngredient({
              key: ingredient.id ?? `existing-${index}`,
              name: ingredient.name,
              amount: ingredient.amount ?? '',
              unit: ingredient.unit ?? '',
              role: ingredient.role ?? 'ESSENTIAL',
            }),
          )
        : [createIngredient()],
  };
}

function normalizeIngredientName(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR');
}

function isValidImageUrl(value) {
  if (!value.trim()) {
    return true;
  }

  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateDrinkStep(form, step) {
  if (step === 0) {
    if (form.name.trim().length < 2) {
      return 'Informe um nome com pelo menos 2 caracteres.';
    }
    if (form.description.trim().length > 500) {
      return 'A descrição deve ter no máximo 500 caracteres.';
    }
    if (!isValidImageUrl(form.imageUrl)) {
      return 'Informe uma URL de imagem válida, iniciada por http:// ou https://.';
    }
    if (!form.categoryId) {
      return 'Selecione uma categoria para o drink.';
    }
  }

  if (step === 1) {
    if (form.instructions.trim().length < 10) {
      return 'Descreva o modo de preparo com pelo menos 10 caracteres.';
    }

    const ingredients = form.ingredients.filter((ingredient) =>
      ingredient.name.trim(),
    );
    if (ingredients.length === 0) {
      return 'Adicione pelo menos um ingrediente.';
    }
    if (ingredients.length !== form.ingredients.length) {
      return 'Preencha ou remova os ingredientes sem nome.';
    }
    if (
      ingredients.some(
        (ingredient) =>
          ingredient.amount.trim() && !AMOUNT_PATTERN.test(ingredient.amount.trim()),
      )
    ) {
      return 'Use somente números na quantidade, com até 3 casas decimais.';
    }

    const normalizedNames = ingredients.map((ingredient) =>
      normalizeIngredientName(ingredient.name),
    );
    if (new Set(normalizedNames).size !== normalizedNames.length) {
      return 'Cada ingrediente deve aparecer apenas uma vez.';
    }
  }

  return '';
}

export function buildDrinkPayload(form) {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    imageUrl: form.imageUrl.trim() || null,
    categoryId: form.categoryId,
    isAlcoholic: form.isAlcoholic,
    instructions: form.instructions.trim(),
    status: form.status,
    ingredients: form.ingredients.map((ingredient, index) => ({
      name: ingredient.name.trim(),
      ...(ingredient.amount.trim()
        ? { amount: ingredient.amount.trim().replace(',', '.') }
        : {}),
      ...(ingredient.unit.trim() ? { unit: ingredient.unit.trim() } : {}),
      role: ingredient.role,
      sortOrder: index,
    })),
  };
}
