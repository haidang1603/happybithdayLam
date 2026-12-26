const MAX_MESSAGE_CHARS = 280;
const MAX_SIGNATURE_CHARS = 32;
const MAX_BASE64_PNG_CHARS = 3_400_000;
const PNG_DATA_URL_PREFIX = 'data:image/png;base64,';
const BASE64_PATTERN = /^[A-Za-z0-9+/=]+$/;
const DEFAULT_FROM = 'Vũ Trụ Sinh Nhật <onboarding@resend.dev>';
const DEFAULT_FILENAME = 'Buu-Thiep-Hoi-Am-My-Lam.png';

interface ReplyRequestBody {
  message?: unknown;
  signature?: unknown;
  moodEmoji?: unknown;
  moodLabel?: unknown;
  replyContext?: unknown;
  dateLabel?: unknown;
  filename?: unknown;
  postcardDataUrl?: unknown;
}

function jsonResponse(payload: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function normalizeMessage(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_MESSAGE_CHARS);
}

function cleanText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed || fallback;
}

function sanitizePngFilename(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_FILENAME;
  const safe = value.trim().replace(/[^A-Za-z0-9._-]/g, '-');
  if (!safe || safe.length > 96) return DEFAULT_FILENAME;
  return safe.toLowerCase().endsWith('.png') ? safe : `${safe}.png`;
}

function extractBase64Png(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith(PNG_DATA_URL_PREFIX)) {
    return null;
  }
  const base64 = value.slice(PNG_DATA_URL_PREFIX.length).replace(/\s+/g, '');
  if (!base64 || base64.length > MAX_BASE64_PNG_CHARS || !BASE64_PATTERN.test(base64)) {
    return null;
  }
  return base64;
}

function buildEmailHtml(params: {
  message: string;
  signature: string;
  moodEmoji: string;
  moodLabel: string;
  replyContext: string;
  dateLabel: string;
  hasAttachment: boolean;
}): string {
  const safeMessage = escapeHtml(params.message).replace(/\n/g, '<br />');
  const safeSignature = escapeHtml(params.signature);
  const safeMood = escapeHtml(`${params.moodEmoji} ${params.moodLabel}`.trim());
  const safeContext = escapeHtml(params.replyContext);
  const safeDate = escapeHtml(params.dateLabel);

  return `<!doctype html>
<html lang="vi">
  <body style="margin:0;padding:24px;background:#0b0d1f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f5f5f7;">
    <div style="max-width:560px;margin:0 auto;border-radius:20px;overflow:hidden;border:1px solid rgba(245,196,81,0.35);background:linear-gradient(145deg,#1b1538 0%,#120e26 100%);">
      <div style="padding:24px 28px;border-bottom:1px solid rgba(255,255,255,0.1);">
        <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#f5c451;">✦ REPLY TO EARTH · BƯU THIẾP HỒI ÂM</p>
        <h1 style="margin:0;font-size:20px;line-height:1.3;color:#ffffff;">Lam vừa gửi lời hồi âm mới!</h1>
        <p style="margin:8px 0 0;font-size:13px;color:rgba(235,235,245,0.75);">Hồi âm: <strong style="color:#fde68a;">${safeContext}</strong>${safeDate ? ` · ${safeDate}` : ''}</p>
      </div>
      <div style="padding:24px 28px;">
        <div style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(245,196,81,0.15);border:1px solid rgba(245,196,81,0.35);font-size:12px;color:#fef3c7;margin-bottom:16px;">${safeMood}</div>
        <div style="padding:18px 20px;border-radius:14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);font-size:15px;line-height:1.65;color:#fff8e6;">
          ${safeMessage}
        </div>
        <p style="margin:18px 0 0;text-align:right;font-size:15px;font-weight:700;color:#fde68a;">— ${safeSignature}</p>
        ${
          params.hasAttachment
            ? '<p style="margin:20px 0 0;padding-top:14px;border-top:1px dashed rgba(255,255,255,0.16);font-size:12px;color:rgba(235,235,245,0.72);">📎 Ảnh Bưu thiếp kỷ niệm (PNG độ phân giải cao) đã được đính kèm trong email này.</p>'
            : ''
        }
      </div>
    </div>
  </body>
</html>`;
}

function getEnv(name: string): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.[name]?.trim();
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = getEnv('RESEND_API_KEY');
  const toEmail = getEnv('REPLY_TO_EMAIL');
  const fromEmail = getEnv('REPLY_FROM_EMAIL') || DEFAULT_FROM;

  if (!apiKey || !toEmail) {
    return jsonResponse(
      {
        ok: false,
        code: 'NOT_CONFIGURED',
        error: 'Hộp thư nhận hồi âm chưa được cấu hình trên máy chủ.',
      },
      503
    );
  }

  let body: ReplyRequestBody;
  try {
    body = (await request.json()) as ReplyRequestBody;
  } catch {
    return jsonResponse({ ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const message = typeof body?.message === 'string' ? normalizeMessage(body.message) : '';
  if (!message) {
    return jsonResponse({ ok: false, error: 'Nội dung hồi âm không được để trống.' }, 400);
  }

  const signature = cleanText(body.signature, 'Mỹ Lam 🌸', MAX_SIGNATURE_CHARS);
  const moodEmoji = cleanText(body.moodEmoji, '✨', 12);
  const moodLabel = cleanText(body.moodLabel, 'Hạnh phúc', 40);
  const replyContext = cleanText(body.replyContext, 'Thư Sinh Nhật 02/12', 80);
  const dateLabel = cleanText(body.dateLabel, '', 24);
  const filename = sanitizePngFilename(body.filename);
  const base64Png = extractBase64Png(body.postcardDataUrl);

  const html = buildEmailHtml({
    message,
    signature,
    moodEmoji,
    moodLabel,
    replyContext,
    dateLabel,
    hasAttachment: base64Png !== null,
  });

  const text = [
    `Lam vừa gửi lời hồi âm từ Vũ Trụ Sinh Nhật!`,
    `Hồi âm: ${replyContext}${dateLabel ? ` · ${dateLabel}` : ''}`,
    `Cảm xúc: ${moodEmoji} ${moodLabel}`,
    '',
    message,
    '',
    `— ${signature}`,
    base64Png ? '\n(Ảnh Bưu thiếp kỷ niệm PNG được đính kèm bên dưới)' : '',
  ].join('\n');

  const resendPayload: Record<string, unknown> = {
    from: fromEmail,
    to: [toEmail],
    subject: `💌 Bưu thiếp hồi âm từ ${signature} — ${replyContext}`,
    html,
    text,
  };

  if (base64Png) {
    resendPayload.attachments = [
      {
        filename,
        content: base64Png,
      },
    ];
  }

  try {
    const upstream = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(resendPayload),
    });

    if (!upstream.ok) {
      const errorText = await upstream.text().catch(() => '');
      console.error('[api/send-reply] Resend API error:', upstream.status, errorText);
      return jsonResponse(
        {
          ok: false,
          code: 'UPSTREAM_ERROR',
          error: 'Không thể gửi email vào lúc này. Vui lòng thử lại sau hoặc lưu ảnh bưu thiếp.',
        },
        502
      );
    }

    const result = (await upstream.json().catch(() => ({}))) as { id?: string };
    return jsonResponse({ ok: true, id: result.id ?? null }, 200);
  } catch (err) {
    console.error('[api/send-reply] Unexpected error:', err);
    return jsonResponse(
      {
        ok: false,
        code: 'NETWORK_ERROR',
        error: 'Kết nối máy chủ gửi email bị gián đoạn.',
      },
      502
    );
  }
}
