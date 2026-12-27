import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import RecommendationsScreen from './RecommendationsScreen';
import { useAuth } from '../contexts/AuthContext';
import {
  loadDrinkRecommendations,
  loadIngredientOptions,
} from '../services/recommendationsApi';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('../contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../services/recommendationsApi', () => {
  const actual = jest.requireActual('../services/recommendationsApi');

  return {
    ...actual,
    loadDrinkRecommendations: jest.fn(),
    loadIngredientOptions: jest.fn(),
  };
});

jest.mock('../services/pantryApi', () => ({
  addShoppingListItems: jest.fn(),
  fetchPantry: jest.fn(),
  loadLocalPantry: jest.fn().mockResolvedValue([]),
  loadLocalShoppingList: jest.fn().mockResolvedValue([]),
  replacePantry: jest.fn(),
  saveLocalPantry: jest.fn().mockResolvedValue(undefined),
  saveLocalShoppingList: jest.fn().mockResolvedValue(undefined),
}));

const margarita = {
  idDrink: 'drink-1',
  strDrink: 'Margarita',
  strInstructions: 'Misture e sirva.',
  strIngredient1: 'Tequila',
  strIngredient2: 'Limão',
};

describe('RecommendationsScreen', () => {
  const navigation = { navigate: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      accessToken: null,
      drinks: [margarita],
      user: { id: 'guest', isGuest: true },
    });
    loadIngredientOptions.mockResolvedValue({
      items: [
        { id: 'gin', name: 'Gin', normalizedName: 'gin' },
        { id: 'rum', name: 'Rum', normalizedName: 'rum' },
      ],
      source: 'api',
      statusMessage: '',
    });
    loadDrinkRecommendations.mockResolvedValue({
      items: [
        {
          drink: margarita,
          match: {
            coveragePercent: 100,
            matchedCount: 2,
            consideredCount: 2,
            isComplete: true,
            matchedIngredients: [],
            missingIngredients: [],
          },
        },
      ],
      nearMatches: [],
      meta: {
        thresholdPercent: 60,
      },
      source: 'api',
      statusMessage: '',
    });
  });

  it('selects, removes and filters ingredients', async () => {
    const screen = render(<RecommendationsScreen navigation={navigation} />);
    const gin = await screen.findByRole('checkbox', { name: 'Gin' }, { timeout: 5000 });

    expect(screen.queryByText('Lista de compras')).toBeNull();
    expect(screen.queryByText('Modo grupo')).toBeNull();

    fireEvent.press(gin);
    expect(screen.getByText('1 selecionado(s)')).toBeTruthy();
    expect(screen.getByLabelText('Remover Gin')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Remover Gin'));
    expect(screen.getByText('0 selecionado(s)')).toBeTruthy();

    fireEvent.changeText(screen.getByLabelText('Buscar ingrediente'), 'rum');
    expect(screen.queryByLabelText('Gin')).toBeNull();
    expect(screen.getByLabelText('Rum')).toBeTruthy();
  }, 15000);

  it('organizes ingredients in collapsible categories', async () => {
    const screen = render(<RecommendationsScreen navigation={navigation} />);

    expect(await screen.findByText('Destilados')).toBeTruthy();
    expect(screen.getByText('2 itens')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Recolher categoria Destilados'));
    expect(screen.queryByLabelText('Gin')).toBeNull();
    expect(screen.queryByLabelText('Rum')).toBeNull();

    fireEvent.changeText(screen.getByLabelText('Buscar ingrediente'), 'rum');
    expect(screen.getByLabelText('Rum')).toBeTruthy();
  });

  it('calculates recommendations and opens a drink detail', async () => {
    const screen = render(<RecommendationsScreen navigation={navigation} />);

    fireEvent.press(await screen.findByLabelText('Gin'));
    fireEvent.press(screen.getByLabelText('Ver recomendações'));

    await waitFor(() => {
      expect(loadDrinkRecommendations).toHaveBeenCalledWith(
        expect.objectContaining({
          ingredientSource: 'api',
          selectedIngredients: [
            expect.objectContaining({ id: 'gin', name: 'Gin' }),
          ],
        }),
      );
    });

    expect(await screen.findByText('Encontramos boas combinações.')).toBeTruthy();
    fireEvent.press(
      screen.getByLabelText('Margarita, 100% dos ingredientes disponíveis'),
    );

    expect(navigation.navigate).toHaveBeenCalledWith('DrinkDetail', {
      drink: margarita,
    });
  });

  it('shows the local fallback status returned by the service', async () => {
    loadIngredientOptions.mockResolvedValue({
      items: [{ id: 'local:gin', name: 'Gin', normalizedName: 'gin' }],
      source: 'local',
      statusMessage:
        'Modo offline: as sugestões usam o catálogo disponível no aparelho.',
    });

    const screen = render(<RecommendationsScreen navigation={navigation} />);

    expect(
      await screen.findByText(
        'Modo offline: as sugestões usam o catálogo disponível no aparelho.',
      ),
    ).toBeTruthy();
  });
});
