/**
 * POST /api/contact
 * Serverless funkce pro odeslání poptávky z formuláře.
 *
 * Vyžaduje ENV proměnné (Vercel → Settings → Environment Variables):
 *   TURNSTILE_SECRET_KEY  – tajný klíč Cloudflare Turnstile
 *   RESEND_API_KEY        – API klíč Resend (transakční e-mail)
 *   MAIL_TO               – kam chodí poptávky, např. info@elerevize.cz
 *   MAIL_FROM             – odesílatel na ověřené doméně, např. "Elerevize web <web@elerevize.cz>"
 */

const ALLOWED_TLDS = ['cz', 'sk', 'com', 'eu'];
const RE_MAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

const esc = (s) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// zabrání vložení hlaviček přes pole formuláře
const clean = (s, max) => String(s || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  // ── honeypot ──────────────────────────────────────────────
  if (clean(body.website, 100)) {
    // tichý úspěch, ať bot nepozná, že neprošel
    return res.status(200).json({ ok: true });
  }

  const name = clean(body.name, 80);
  const phone = clean(body.phone, 30);
  const email = clean(body.email, 120).toLowerCase();
  const message = String(body.message || '').trim().slice(0, 2000);
  const token = clean(body.token, 4000);

  // ── validace ──────────────────────────────────────────────
  if (name.length < 3) return res.status(400).json({ ok: false, error: 'Vyplňte prosím celé jméno.' });
  if (phone.replace(/\D/g, '').length < 9)
    return res.status(400).json({ ok: false, error: 'Telefonní číslo vypadá neúplně.' });
  if (!RE_MAIL.test(email)) return res.status(400).json({ ok: false, error: 'E-mail nemá platný formát.' });

  const tld = email.split('.').pop();
  if (!ALLOWED_TLDS.includes(tld)) {
    return res.status(400).json({
      ok: false,
      error: `Doména .${tld} není podporovaná. Použijte adresu končící na .cz, .sk, .com nebo .eu.`,
    });
  }

  // ── Turnstile ─────────────────────────────────────────────
  if (!token) return res.status(400).json({ ok: false, error: 'Potvrďte prosím, že nejste robot.' });

  try {
    const ip =
      req.headers['cf-connecting-ip'] ||
      (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
      '';

    const form = new URLSearchParams();
    form.append('secret', process.env.TURNSTILE_SECRET_KEY || '');
    form.append('response', token);
    if (ip) form.append('remoteip', ip);

    const vr = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    const vj = await vr.json();
    if (!vj.success) {
      return res.status(400).json({ ok: false, error: 'Ověření proti robotům selhalo. Zkuste to prosím znovu.' });
    }
  } catch {
    return res.status(502).json({ ok: false, error: 'Ověření proti robotům je dočasně nedostupné.' });
  }

  // ── odeslání e-mailu ──────────────────────────────────────
  const now = new Date().toLocaleString('cs-CZ', { timeZone: 'Europe/Prague' });

  const html = `<!doctype html><html lang="cs"><body style="margin:0;background:#0e1013;padding:28px;font-family:'Segoe UI',Arial,sans-serif;color:#e7eaef">
  <div style="max-width:600px;margin:0 auto;background:#171b21;border:1px solid rgba(255,255,255,.09);border-radius:14px;overflow:hidden">
    <div style="padding:20px 26px;border-bottom:1px solid rgba(255,255,255,.09);background:rgba(88,150,207,.1)">
      <div style="font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#5896cf;font-weight:700">Nová poptávka z webu</div>
      <div style="font-size:13px;color:#98a1ae;margin-top:4px">elerevize.cz · ${esc(now)}</div>
    </div>
    <table style="width:100%;border-collapse:collapse">
      <tr><td style="padding:14px 26px;border-bottom:1px solid rgba(255,255,255,.07);color:#6b7482;font-size:12px;letter-spacing:.1em;text-transform:uppercase;width:120px">Jméno</td>
          <td style="padding:14px 26px;border-bottom:1px solid rgba(255,255,255,.07);font-size:16px;font-weight:600">${esc(name)}</td></tr>
      <tr><td style="padding:14px 26px;border-bottom:1px solid rgba(255,255,255,.07);color:#6b7482;font-size:12px;letter-spacing:.1em;text-transform:uppercase">Telefon</td>
          <td style="padding:14px 26px;border-bottom:1px solid rgba(255,255,255,.07);font-size:16px;font-weight:600"><a href="tel:${esc(phone.replace(/\s/g, ''))}" style="color:#7db8ee;text-decoration:none">${esc(phone)}</a></td></tr>
      <tr><td style="padding:14px 26px;border-bottom:1px solid rgba(255,255,255,.07);color:#6b7482;font-size:12px;letter-spacing:.1em;text-transform:uppercase">E-mail</td>
          <td style="padding:14px 26px;border-bottom:1px solid rgba(255,255,255,.07);font-size:16px;font-weight:600"><a href="mailto:${esc(email)}" style="color:#7db8ee;text-decoration:none">${esc(email)}</a></td></tr>
      <tr><td style="padding:14px 26px;color:#6b7482;font-size:12px;letter-spacing:.1em;text-transform:uppercase;vertical-align:top">Zpráva</td>
          <td style="padding:14px 26px;font-size:15px;line-height:1.6;color:#c9cfd8">${esc(message).replace(/\n/g, '<br>') || '<em style="color:#6b7482">— bez zprávy —</em>'}</td></tr>
    </table>
  </div>
  <div style="max-width:600px;margin:14px auto 0;font-size:12px;color:#6b7482;text-align:center">Odpovědí na tento e-mail píšete přímo zákazníkovi.</div>
</body></html>`;

  const text =
    `Nová poptávka z webu elerevize.cz (${now})\n\n` +
    `Jméno:   ${name}\n` +
    `Telefon: ${phone}\n` +
    `E-mail:  ${email}\n\n` +
    `Zpráva:\n${message || '— bez zprávy —'}\n`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [process.env.MAIL_TO],
        reply_to: email,
        subject: `Poptávka z webu — ${name}`,
        html,
        text,
      }),
    });

    if (!r.ok) {
      const detail = await r.text();
      console.error('Resend error', r.status, detail);
      return res.status(502).json({
        ok: false,
        error: 'E-mail se nepodařilo odeslat. Zkuste to prosím znovu, nebo zavolejte.',
      });
    }
  } catch (e) {
    console.error('Mail send failed', e);
    return res.status(502).json({
      ok: false,
      error: 'E-mail se nepodařilo odeslat. Zkuste to prosím znovu, nebo zavolejte.',
    });
  }

  return res.status(200).json({ ok: true });
}
