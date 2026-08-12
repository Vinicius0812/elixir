import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { useAuth } from '../contexts/AuthContext';
import WorkbenchScreen from './WorkbenchScreen';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('../contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

describe('WorkbenchScreen', () => {
  const navigation = { navigate: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the preparation submenus and opens the pantry', () => {
    useAuth.mockReturnValue({ user: { id: 'user-1', isGuest: false } });
    const screen = render(<WorkbenchScreen navigation={navigation} />);

    expect(screen.getByLabelText('Lista de compras')).toBeTruthy();
    expect(screen.getByLabelText('Modo grupo')).toBeTruthy();
    expect(screen.getByLabelText('Histórico de preparos')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Minha bancada'));
    expect(navigation.navigate).toHaveBeenCalledWith('Recommendations');
  });

  it('hides groups and explains local persistence for guests', () => {
    useAuth.mockReturnValue({ user: { id: 'guest', isGuest: true } });
    const screen = render(<WorkbenchScreen navigation={navigation} />);

    expect(screen.queryByLabelText('Modo grupo')).toBeNull();
    expect(
      screen.getByText(/No modo visitante, bancada, compras e histórico/),
    ).toBeTruthy();
  });
});
