import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { useAuth } from '../contexts/AuthContext';
import { fetchGroups, joinGroup } from '../services/pantryApi';
import GroupsScreen from './GroupsScreen';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@react-navigation/native', () => {
  const ReactModule = require('react');
  return {
    useFocusEffect: (callback) => ReactModule.useEffect(callback, [callback]),
  };
});
jest.mock('../contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../services/pantryApi', () => ({
  fetchGroups: jest.fn(),
  joinGroup: jest.fn(),
}));

describe('GroupsScreen', () => {
  const navigation = { navigate: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({ accessToken: 'access-token' });
    fetchGroups.mockResolvedValue({
      items: [
        {
          id: 'group-1',
          name: 'Festa da Ana',
          inviteCode: 'A1B2C3D4',
          eventAt: '2099-12-31T23:00:00.000Z',
          location: 'Salão principal',
          memberCount: 4,
        },
      ],
    });
  });

  it('opens the dedicated creation screen and existing groups', async () => {
    const screen = render(<GroupsScreen navigation={navigation} />);

    fireEvent.press(screen.getByLabelText('Criar novo grupo'));
    expect(navigation.navigate).toHaveBeenCalledWith('CreateGroup');

    await waitFor(() => expect(screen.getByText('Festa da Ana')).toBeTruthy());
    expect(screen.getByText('Salão principal')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Abrir grupo Festa da Ana'));
    expect(navigation.navigate).toHaveBeenCalledWith('GroupRecommendations', {
      group: expect.objectContaining({ id: 'group-1' }),
    });
  });

  it('joins a group using a normalized invite code', async () => {
    joinGroup.mockResolvedValue({ id: 'group-2' });
    const screen = render(<GroupsScreen navigation={navigation} />);

    fireEvent.changeText(screen.getByLabelText('Código do convite'), 'a1b2c3d4');
    fireEvent.press(screen.getByLabelText('Entrar no grupo'));

    await waitFor(() => {
      expect(joinGroup).toHaveBeenCalledWith('access-token', 'A1B2C3D4');
    });
    expect(screen.getByText('Você entrou no grupo.')).toBeTruthy();
  });
});
