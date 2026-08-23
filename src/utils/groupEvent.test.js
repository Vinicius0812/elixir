import {
  formatEventDateTime,
  maskEventDate,
  maskEventTime,
  parseEventDateTime,
} from './groupEvent';

describe('groupEvent', () => {
  it('masks date and time while the user types', () => {
    expect(maskEventDate('20122029')).toBe('20/12/2029');
    expect(maskEventTime('1930')).toBe('19:30');
  });

  it('parses a valid future local date into an ISO timestamp', () => {
    const result = parseEventDateTime(
      '20/12/2099',
      '19:30',
      new Date('2099-01-01T00:00:00.000Z'),
    );

    expect(result.error).toBeUndefined();
    expect(new Date(result.eventAt).getFullYear()).toBe(2099);
    expect(new Date(result.eventAt).getMonth()).toBe(11);
    expect(new Date(result.eventAt).getDate()).toBe(20);
  });

  it('accepts an event without scheduling details', () => {
    expect(parseEventDateTime('', '')).toEqual({ eventAt: undefined });
    expect(parseEventDateTime('20/12/2099', '')).toEqual({
      error: 'Preencha data e horário juntos ou deixe ambos em branco.',
    });
  });

  it('rejects invalid and past dates', () => {
    expect(
      parseEventDateTime('31/02/2099', '19:30', new Date('2099-01-01')),
    ).toEqual({ error: 'Informe uma data e um horário válidos.' });
    expect(
      parseEventDateTime('01/01/2020', '19:30', new Date('2025-01-01')),
    ).toEqual({ error: 'A data do evento deve estar no futuro.' });
  });

  it('formats event metadata and supports legacy groups', () => {
    expect(formatEventDateTime(null)).toBe('Data a definir');
    expect(formatEventDateTime('invalid')).toBe('Data a definir');
  });
});
