import { describe, it, expect, afterEach, vi } from 'vitest';
import { POST } from '../../api/send-reply';

function makeRequest(body: unknown): Request {
  return new Request('https://example.com/api/send-reply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/send-reply', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('returns 503 NOT_CONFIGURED when env vars are missing', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('REPLY_TO_EMAIL', '');

    const res = await POST(makeRequest({ message: 'Cảm ơn Đăng!' }));
    const data = (await res.json()) as { ok: boolean; code: string };

    expect(res.status).toBe(503);
    expect(data.ok).toBe(false);
    expect(data.code).toBe('NOT_CONFIGURED');
  });

  it('returns 400 when message is empty or whitespace-only', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test_key');
    vi.stubEnv('REPLY_TO_EMAIL', 'dang@example.com');

    const res = await POST(makeRequest({ message: '   \n\t  ' }));
    expect(res.status).toBe(400);
  });

  it('escapes HTML, attaches stripped PNG base64, calls Resend, and returns 200', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test_key');
    vi.stubEnv('REPLY_TO_EMAIL', 'dang@example.com');
    vi.stubEnv('REPLY_FROM_EMAIL', '');

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: 'email_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const res = await POST(
      makeRequest({
        message: 'Cảm ơn <Đăng> & chúc mừng!',
        signature: 'Lam "Mini"',
        moodEmoji: '🥹',
        moodLabel: 'Cảm động',
        replyContext: 'Thư Sinh Nhật 02/12',
        dateLabel: '27/12/2026',
        filename: 'Buu-Thiep-Hoi-Am-My-Lam-27-12-2026.png',
        postcardDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      })
    );

    const data = (await res.json()) as { ok: boolean; id: string };
    expect(res.status).toBe(200);
    expect(data).toEqual({ ok: true, id: 'email_123' });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    const sent = JSON.parse(String(init?.body)) as {
      to: string[];
      html: string;
      attachments: Array<{ filename: string; content: string }>;
    };
    expect(sent.to).toEqual(['dang@example.com']);
    expect(sent.html).toContain('Cảm ơn &lt;Đăng&gt; &amp; chúc mừng!');
    expect(sent.html).toContain('Lam &quot;Mini&quot;');
    expect(sent.html).not.toContain('<Đăng>');
    expect(sent.attachments).toEqual([
      {
        filename: 'Buu-Thiep-Hoi-Am-My-Lam-27-12-2026.png',
        content: 'iVBORw0KGgo=',
      },
    ]);
  });

  it('returns 502 when Resend responds with an error', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test_key');
    vi.stubEnv('REPLY_TO_EMAIL', 'dang@example.com');

    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('rate limited', { status: 429 })
    );

    const res = await POST(makeRequest({ message: 'Xin chào Trái Đất!' }));
    const data = (await res.json()) as { ok: boolean; code: string };

    expect(res.status).toBe(502);
    expect(data.ok).toBe(false);
    expect(data.code).toBe('UPSTREAM_ERROR');
  });
});
