import { fireEvent, render, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  createAdminDrink,
  fetchCategories,
  uploadAdminDrinkImage,
} from '../services/adminApi';
import AdminDrinkFormScreen from './AdminDrinkFormScreen';

jest.mock('../contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../services/adminApi', () => ({
  createAdminDrink: jest.fn(),
  fetchCategories: jest.fn(),
  uploadAdminDrinkImage: jest.fn(),
  updateAdminDrink: jest.fn(),
}));
jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
}));

describe('AdminDrinkFormScreen', () => {
  const category = { id: 'category-1', name: 'Clássicos' };
  const navigation = {
    navigate: jest.fn(),
    setOptions: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      accessToken: 'token',
      refreshCatalog: jest.fn().mockResolvedValue(undefined),
    });
    fetchCategories.mockResolvedValue([category]);
    createAdminDrink.mockResolvedValue({ id: 'drink-1' });
    uploadAdminDrinkImage.mockResolvedValue({
      url: 'https://project.supabase.co/storage/v1/object/public/drink-images/drink.jpg',
    });
    ImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({
      granted: true,
    });
  });

  it('uploads a selected image and uses its public URL in the drink', async () => {
    ImagePicker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [
        {
          uri: 'file:///drink.jpg',
          fileName: 'drink.jpg',
          fileSize: 1024,
          mimeType: 'image/jpeg',
        },
      ],
    });
    const screen = render(
      <AdminDrinkFormScreen
        navigation={navigation}
        route={{ params: { categories: [category] } }}
      />,
    );

    await waitFor(() => expect(fetchCategories).toHaveBeenCalledTimes(1));
    fireEvent.changeText(
      screen.getByPlaceholderText('Ex.: Negroni de café'),
      'Drink com foto',
    );
    fireEvent.press(screen.getByText('Clássicos'));
    fireEvent.press(screen.getByText('Galeria'));
    await screen.findByText('Imagem selecionada');
    fireEvent.press(screen.getByText('Continuar'));
    fireEvent.changeText(screen.getByLabelText('Nome do ingrediente 1'), 'Gin');
    fireEvent.changeText(
      screen.getByLabelText('Modo de preparo'),
      'Misture todos os ingredientes e sirva com gelo.',
    );
    fireEvent.press(screen.getByText('Continuar'));
    fireEvent.press(screen.getByText('Cadastrar drink'));

    await waitFor(() => {
      expect(uploadAdminDrinkImage).toHaveBeenCalledWith(
        'token',
        expect.objectContaining({ uri: 'file:///drink.jpg' }),
      );
      expect(createAdminDrink).toHaveBeenCalledWith(
        'token',
        expect.objectContaining({
          imageUrl:
            'https://project.supabase.co/storage/v1/object/public/drink-images/drink.jpg',
        }),
      );
    });
  });

  it('guides the admin through the structured drink registration', async () => {
    const screen = render(
      <AdminDrinkFormScreen
        navigation={navigation}
        route={{ params: { categories: [category] } }}
      />,
    );

    await waitFor(() => {
      expect(fetchCategories).toHaveBeenCalledTimes(1);
    });

    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Negroni de café'), 'Drink teste');
    fireEvent.press(screen.getByText('Clássicos'));
    fireEvent.press(screen.getByText('Continuar'));

    fireEvent.changeText(screen.getByLabelText('Nome do ingrediente 1'), 'Gin');
    fireEvent.changeText(
      screen.getByLabelText('Modo de preparo'),
      'Misture todos os ingredientes e sirva com gelo.',
    );
    fireEvent.press(screen.getByText('Continuar'));
    fireEvent.press(screen.getByText('Cadastrar drink'));

    await waitFor(() => {
      expect(createAdminDrink).toHaveBeenCalledWith(
        'token',
        expect.objectContaining({
          name: 'Drink teste',
          categoryId: 'category-1',
          ingredients: [
            expect.objectContaining({ name: 'Gin', role: 'ESSENTIAL' }),
          ],
        }),
      );
    });
  });
});
