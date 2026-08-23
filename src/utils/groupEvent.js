const pad = (value) => String(value).padStart(2, '0');

export function maskEventDate(value) {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function maskEventTime(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export function parseEventDateTime(dateValue, timeValue, now = new Date()) {
  const hasDate = Boolean(dateValue.trim());
  const hasTime = Boolean(timeValue.trim());

  if (!hasDate && !hasTime) {
    return { eventAt: undefined };
  }

  if (!hasDate || !hasTime) {
    return {
      error: 'Preencha data e horário juntos ou deixe ambos em branco.',
    };
  }

  const dateMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dateValue);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeValue);
  if (!dateMatch || !timeMatch) {
    return { error: 'Informe a data e o horário completos.' };
  }

  const [, dayText, monthText, yearText] = dateMatch;
  const [, hourText, minuteText] = timeMatch;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const eventAt = new Date(year, month - 1, day, hour, minute, 0, 0);

  const hasValidComponents =
    eventAt.getFullYear() === year &&
    eventAt.getMonth() === month - 1 &&
    eventAt.getDate() === day &&
    eventAt.getHours() === hour &&
    eventAt.getMinutes() === minute;

  if (!hasValidComponents) {
    return { error: 'Informe uma data e um horário válidos.' };
  }
  if (eventAt.getTime() <= now.getTime()) {
    return { error: 'A data do evento deve estar no futuro.' };
  }

  return { eventAt: eventAt.toISOString() };
}

export function formatEventDateTime(value) {
  if (!value) {
    return 'Data a definir';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Data a definir';
  }

  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} às ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
