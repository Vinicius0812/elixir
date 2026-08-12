import { mapApiDrinkToAppDrink } from './drinksApi';
import { requestJson } from './httpClient';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim()?.replace(/\/+$/, '');
const RECOMMENDATION_THRESHOLD_PERCENT = 60;
const RECOMMENDATION_LIMIT = 20;
const NEAR_MATCH_LIMIT = 3;

export const ASSUMED_BASIC_INGREDIENTS = ['Água', 'Gelo', 'Açúcar'];

const assumedBasicNames = new Set(
  ASSUMED_BASIC_INGREDIENTS.map((name) => normalizeIngredientName(name)),
);

export function normalizeIngredientName(value = '') {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ');
}

export function isAssumedBasicIngredient(name) {
  return assumedBasicNames.has(normalizeIngredientName(name));
}

export function getDrinkIngredients(drink) {
  const ingredients = [];

  for (let slot = 1; slot <= 40; slot += 1) {
    const name = drink?.[`strIngredient${slot}`]?.trim();

    if (name) {
      ingredients.push({
        id: `local:${normalizeIngredientName(name)}`,
        name,
        normalizedName: normalizeIngredientName(name),
      });
    }
  }

  return ingredients;
}

export function buildLocalIngredientCatalog(drinks) {
  const ingredientsByName = new Map();

  drinks.forEach((drink) => {
    getDrinkIngredients(drink).forEach((ingredient) => {
      if (
        !isAssumedBasicIngredient(ingredient.name) &&
        !ingredientsByName.has(ingredient.normalizedName)
      ) {
        ingredientsByName.set(ingredient.normalizedName, ingredient);
      }
    });
  });

  return [...ingredientsByName.values()].sort((left, right) =>
    left.name.localeCompare(right.name, 'pt-BR'),
  );
}

function compareRecommendations(left, right) {
  if (right.match.coveragePercent !== left.match.coveragePercent) {
    return right.match.coveragePercent - left.match.coveragePercent;
  }

  if (right.match.matchedCount !== left.match.matchedCount) {
    return right.match.matchedCount - left.match.matchedCount;
  }

  if (
    left.match.missingIngredients.length !==
    right.match.missingIngredients.length
  ) {
    return (
      left.match.missingIngredients.length -
      right.match.missingIngredients.length
    );
  }

  return left.drink.strDrink.localeCompare(right.drink.strDrink, 'pt-BR');
}

export function rankLocalRecommendations(drinks, selectedIngredients) {
  const selectedNames = new Set(
    selectedIngredients.map((ingredient) =>
      normalizeIngredientName(ingredient.name),
    ),
  );

  const ranked = drinks
    .map((drink) => {
      const ingredients = getDrinkIngredients(drink);
      const matchedIngredients = [];
      const missingIngredients = [];

      ingredients.forEach((ingredient) => {
        const assumedBasic = isAssumedBasicIngredient(ingredient.name);

        if (assumedBasic || selectedNames.has(ingredient.normalizedName)) {
          matchedIngredients.push({
            id: ingredient.id,
            name: ingredient.name,
            assumedBasic,
          });
        } else {
          missingIngredients.push({
            id: ingredient.id,
            name: ingredient.name,
          });
        }
      });

      const consideredCount = ingredients.length;
      const matchedCount = matchedIngredients.length;
      const coveragePercent = consideredCount
        ? Math.round((matchedCount / consideredCount) * 100)
        : 0;

      return {
        drink,
        match: {
          coveragePercent,
          matchedCount,
          consideredCount,
          isComplete: consideredCount > 0 && missingIngredients.length === 0,
          matchedIngredients,
          missingIngredients,
        },
      };
    })
    .filter((item) => item.match.consideredCount > 0)
    .sort(compareRecommendations);

  return {
    items: ranked
      .filter(
        (item) =>
          item.match.coveragePercent >= RECOMMENDATION_THRESHOLD_PERCENT,
      )
      .slice(0, RECOMMENDATION_LIMIT),
    nearMatches: ranked
      .filter(
        (item) =>
          item.match.coveragePercent < RECOMMENDATION_THRESHOLD_PERCENT,
      )
      .slice(0, NEAR_MATCH_LIMIT),
    meta: {
      selectedCount: selectedIngredients.length,
      ignoredIngredientIds: [],
      thresholdPercent: RECOMMENDATION_THRESHOLD_PERCENT,
      assumedBasicIngredients: ASSUMED_BASIC_INGREDIENTS,
      rankingVersion: 1,
    },
  };
}

const mapApiRecommendation = (recommendation) => ({
  ...recommendation,
  drink: mapApiDrinkToAppDrink(recommendation.drink),
});

export async function loadIngredientOptions(drinks) {
  if (API_BASE_URL) {
    try {
      const payload = await requestJson(`${API_BASE_URL}/ingredients`, {
        timeoutMs: 4000,
      });
      const items = Array.isArray(payload?.items) ? payload.items : [];
      const ingredients = items
        .filter((ingredient) => !isAssumedBasicIngredient(ingredient.name))
        .map((ingredient) => {
          const aliases = Array.isArray(ingredient.aliases)
            ? ingredient.aliases.map((alias) => alias.name)
            : [];

          return {
            id: ingredient.id,
            name: ingredient.name,
            aliases,
            normalizedName: [ingredient.name, ...aliases]
              .map(normalizeIngredientName)
              .join('|'),
          };
        });

      if (ingredients.length > 0) {
        return {
          items: ingredients,
          source: 'api',
          statusMessage: '',
        };
      }
    } catch {
      // O catálogo local mantém a experiência disponível quando a API falha.
    }
  }

  return {
    items: buildLocalIngredientCatalog(drinks),
    source: 'local',
    statusMessage:
      'Modo offline: as sugestões usam o catálogo disponível no aparelho.',
  };
}

export async function loadDrinkRecommendations({
  drinks,
  ingredientSource,
  selectedIngredients,
}) {
  if (API_BASE_URL && ingredientSource === 'api') {
    try {
      const payload = await requestJson(`${API_BASE_URL}/recommendations`, {
        method: 'POST',
        timeoutMs: 6000,
        body: JSON.stringify({
          ingredientIds: selectedIngredients.map((ingredient) => ingredient.id),
        }),
      });

      return {
        ...payload,
        items: Array.isArray(payload?.items)
          ? payload.items.map(mapApiRecommendation)
          : [],
        nearMatches: Array.isArray(payload?.nearMatches)
          ? payload.nearMatches.map(mapApiRecommendation)
          : [],
        source: 'api',
        statusMessage: '',
      };
    } catch {
      // A mesma regra é aplicada localmente como fallback resiliente.
    }
  }

  return {
    ...rankLocalRecommendations(drinks, selectedIngredients),
    source: 'local',
    statusMessage:
      'Modo offline: as sugestões usam o catálogo disponível no aparelho.',
  };
}
