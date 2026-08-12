import { DRINKS } from '../data/drinkData';
import { requestJson } from './httpClient';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim();
const normalizeApiUrl = (value) => value?.replace(/\/+$/, '');

const formatMeasure = (ingredient) => {
  if (!ingredient.amount && !ingredient.unit) {
    return '';
  }

  return `${ingredient.amount ?? ''} ${ingredient.unit ?? ''}`.trim();
};

export const mapApiDrinkToAppDrink = (drink) => {
  const baseDrink = {
    idDrink: drink.id,
    strDrink: drink.name,
    strDrinkThumb: drink.imageUrl ?? null,
    strInstructions: drink.instructions,
    strCategory: drink.category?.name ?? '',
    strAlcoholic: drink.isAlcoholic ? 'Alcoholic' : 'Non alcoholic',
  };

  const ingredientFields = {};

  drink.ingredients?.forEach((ingredient, index) => {
    const slot = index + 1;
    ingredientFields[`strIngredient${slot}`] = ingredient.name;
    ingredientFields[`strMeasure${slot}`] = formatMeasure(ingredient);
    ingredientFields[`ingredientId${slot}`] = ingredient.id;
    ingredientFields[`ingredientRole${slot}`] = ingredient.role;
  });

  return {
    ...baseDrink,
    ...ingredientFields,
  };
};

function localPage(page, limit, statusMessage) {
  const start = (page - 1) * limit;
  return {
    drinks: DRINKS.slice(start, start + limit),
    source: 'mock',
    statusMessage,
    meta: {
      page,
      limit,
      total: DRINKS.length,
      totalPages: Math.ceil(DRINKS.length / limit),
    },
  };
}

export async function loadDrinksCatalogPage({ page = 1, limit = 10 } = {}) {
  if (!API_BASE_URL) {
    return localPage(
      page,
      limit,
      'Usando catálogo local. Defina EXPO_PUBLIC_API_URL para integrar com a API.',
    );
  }

  try {
    const payload = await requestJson(
      `${normalizeApiUrl(API_BASE_URL)}/drinks?page=${page}&limit=${limit}`,
      { timeoutMs: 4000 },
    );
    const items = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.items)
        ? payload.items
        : [];
    const remoteDrinks = items.map(mapApiDrinkToAppDrink);

    if (remoteDrinks.length === 0 && page === 1) {
      return localPage(
        page,
        limit,
        'A API respondeu sem drinks publicados. O app voltou para o catálogo local.',
      );
    }

    return {
      drinks: remoteDrinks,
      source: 'api',
      statusMessage: 'Catálogo carregado pela API.',
      meta: payload?.meta ?? {
        page,
        limit,
        total: remoteDrinks.length,
        totalPages: page,
      },
    };
  } catch (_error) {
    return localPage(
      page,
      limit,
      'Não foi possível alcançar a API. O app continuou com o catálogo local.',
    );
  }
}

export function loadDrinksCatalog() {
  return loadDrinksCatalogPage({ page: 1, limit: 50 });
}
