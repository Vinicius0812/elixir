import { requestJson } from './httpClient';

describe('requestJson', () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      json: jest.fn().mockResolvedValue({ ok: true }),
      ok: true,
      status: 200,
    });
  });

  it('lets fetch define the multipart boundary for FormData', async () => {
    const body = new FormData();
    body.append('image', 'content');

    await requestJson('https://api.example.com/upload', {
      body,
      headers: { Authorization: 'Bearer token' },
      method: 'POST',
    });

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.example.com/upload',
      expect.objectContaining({
        body,
        headers: { Authorization: 'Bearer token' },
        method: 'POST',
      }),
    );
  });

  it('keeps JSON as the default content type', async () => {
    await requestJson('https://api.example.com/drinks', {
      body: JSON.stringify({ name: 'Mojito' }),
      method: 'POST',
    });

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.example.com/drinks',
      expect.objectContaining({
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  });
});
