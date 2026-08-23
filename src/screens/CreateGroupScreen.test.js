import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { useAuth } from '../contexts/AuthContext';
import { createGroup } from '../services/pantryApi';
import CreateGroupScreen from './CreateGroupScreen';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../services/pantryApi', () => ({ createGroup: jest.fn() }));

describe('CreateGroupScreen', () => {
  const navigation = { replace: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({ accessToken: 'access-token' });
    createGroup.mockResolvedValue({
      id: 'group-1',
      name: 'Aniversário da Ana',
      inviteCode: 'A1B2C3D4',
      memberCount: 1,
    });
  });

  it('creates a group with the event planning fields', async () => {
    const screen = render(<CreateGroupScreen navigation={navigation} />);

    fireEvent.changeText(screen.getByLabelText('Nome do grupo'), 'Aniversário da Ana');
    expect(screen.queryByLabelText('Data do evento')).toBeNull();
    fireEvent.press(screen.getByLabelText('Mais detalhes'));
    fireEvent.changeText(screen.getByLabelText('Data do evento'), '31122099');
    fireEvent.changeText(screen.getByLabelText('Horário do evento'), '2030');
    fireEvent.changeText(screen.getByLabelText('Local do evento'), 'Salão principal');
    fireEvent.changeText(
      screen.getByLabelText('Número estimado de convidados'),
      '24',
    );
    fireEvent.changeText(
      screen.getByLabelText('Observações do evento'),
      'Levar gelo e frutas.',
    );
    fireEvent.press(screen.getByText('Criar grupo e gerar convite'));

    await waitFor(() => {
      expect(createGroup).toHaveBeenCalledWith('access-token', {
        name: 'Aniversário da Ana',
        eventAt: expect.stringMatching(/^2099-12-31T/),
        location: 'Salão principal',
        expectedGuests: 24,
        description: 'Levar gelo e frutas.',
      });
    });
    expect(navigation.replace).toHaveBeenCalledWith('GroupRecommendations', {
      group: expect.objectContaining({ id: 'group-1' }),
    });
  });

  it('creates a group with only the required name', async () => {
    const screen = render(<CreateGroupScreen navigation={navigation} />);

    fireEvent.changeText(screen.getByLabelText('Nome do grupo'), 'Noite dos amigos');
    fireEvent.press(screen.getByText('Criar grupo e gerar convite'));

    await waitFor(() => {
      expect(createGroup).toHaveBeenCalledWith('access-token', {
        name: 'Noite dos amigos',
      });
    });
  });

  it('shows validation feedback before sending an invalid event', () => {
    const screen = render(<CreateGroupScreen navigation={navigation} />);

    fireEvent.changeText(screen.getByLabelText('Nome do grupo'), 'Festa');
    fireEvent.press(screen.getByLabelText('Mais detalhes'));
    fireEvent.changeText(screen.getByLabelText('Data do evento'), '01012020');
    fireEvent.changeText(screen.getByLabelText('Horário do evento'), '1200');
    fireEvent.press(screen.getByText('Criar grupo e gerar convite'));

    expect(screen.getByText('A data do evento deve estar no futuro.')).toBeTruthy();
    expect(createGroup).not.toHaveBeenCalled();
  });
});
