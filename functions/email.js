// The notification email for a new contact message. Tables and inline styles, so every mail app shows it right.

const SITE = 'https://francois-portfolio.web.app';
const LOGO = `${SITE}/icon-192.png`;
// The site's day colours (tokens.css): stone grounds, forest inks, moss accent, lichen for warnings.
const PAPER = '#f2ede4';
const CARD = '#fffbf6';
const WELL = '#f2ede4';
const FOOT = '#faf5ec';
const RULE = '#e5dfd5';
const NIGHT_GROUND = '#0e1c16';
const INK = '#06130d';
const INK_2 = '#2e3f37';
const INK_3 = '#5d7168';
const MOSS = '#4c7a3b';
const MOSS_INK = '#355f24';
const MOSS_WASH = '#e6f2e1';
const ON_MOSS = '#fffbf6';
const FONT = "'IBM Plex Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

// Mail apps that follow the device theme get the night colours; the rest keep the inline day colours.
const NIGHT = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600&display=swap');
  @media (prefers-color-scheme: dark) {
    .paper { background: #06130d !important; }
    .card { background: #172720 !important; }
    .well { background: #0e1c16 !important; border-color: #2e3f37 !important; }
    .ink { color: #faf5ec !important; }
    .ink-2 { color: #d0cabe !important; }
    .ink-3 { color: #b1aa9d !important; }
    .link { color: #b7d5ad !important; }
    .badge { background: #214513 !important; color: #d2e7cc !important; }
    .button { background: #90b883 !important; }
    .button a { color: #06130d !important; }
    .warn { background: #392c00 !important; border-color: #645001 !important; }
    .warn td, .warn strong, .warn span { color: #eadfbe !important; }
    .foot { background: #172720 !important; border-color: #2e3f37 !important; }
  }`;

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const initials = (name = '') => name.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?';

const buildHtml = ({ name, email, message, when, flags = [] }) => {
  const safeName = esc(name);
  const safeEmail = esc(email);
  const safeMessage = esc(message).replace(/\r?\n/g, '<br>');
  const words = String(message).trim().split(/\s+/).filter(Boolean).length;
  const replyHref = email ? `mailto:${safeEmail}?subject=${encodeURIComponent('Re: your message on my portfolio')}` : '';

  const warning = flags.length ? `
        <tr><td style="padding:22px 32px 0;">
          <table role="presentation" class="warn" width="100%" cellpadding="0" cellspacing="0" style="background:#f5eed9;border:1px solid #daca98;border-radius:12px;">
            <tr><td style="padding:12px 16px;font-family:${FONT};font-size:13px;line-height:1.5;color:#483900;">
              <strong style="color:#2c2200;">This looks like spam.</strong> It was kept in case it is real.<br>
              <span style="color:#483900;">Why: ${esc(flags.join(', '))}</span>
            </td></tr>
          </table>
        </td></tr>` : '';

  const replyButton = email ? `
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
            <tr><td class="button" align="center" bgcolor="${MOSS}" style="border-radius:14px;background:${MOSS};">
              <a href="${replyHref}" style="display:inline-block;padding:13px 28px;font-family:${FONT};font-size:15px;font-weight:600;color:${ON_MOSS};text-decoration:none;border-radius:14px;">Reply to ${safeName.split(' ')[0]}</a>
            </td></tr>
          </table>` : `
          <div class="ink-3" style="font-family:${FONT};font-size:13px;color:${INK_3};text-align:center;">No email address was given, so this one cannot be answered.</div>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>New message from ${safeName}</title>
<style>${NIGHT}
</style>
<!--[if mso]><style>td, div, a, span, strong { font-family: 'Segoe UI', Arial, sans-serif !important; }</style><![endif]-->
</head>
<body class="paper" style="margin:0;padding:0;background:${PAPER};">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;color:${PAPER};">${safeName}: ${esc(String(message).slice(0, 110))}</span>
  <table role="presentation" class="paper" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
    <tr><td align="center" style="padding:28px 12px;">
      <table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:${CARD};border-radius:22px;overflow:hidden;">

        <tr><td bgcolor="${NIGHT_GROUND}" style="background:${NIGHT_GROUND};padding:24px 32px;border-bottom:3px solid ${MOSS};">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="52" valign="middle">
                <img src="${LOGO}" width="52" height="52" alt="" style="display:block;width:52px;height:52px;border:0;">
              </td>
              <td valign="middle" style="padding-left:16px;">
                <div style="font-family:${FONT};font-size:22px;font-weight:600;line-height:1.2;letter-spacing:-0.01em;color:#faf5ec;">You have a new message</div>
                <div style="margin-top:4px;font-family:${FONT};font-size:13px;color:#b7d5ad;">From the contact form on your portfolio</div>
              </td>
            </tr>
          </table>
        </td></tr>
${warning}
        <tr><td style="padding:26px 32px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="46" valign="middle">
                <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                  <td class="badge" width="46" height="46" align="center" valign="middle" bgcolor="${MOSS_WASH}" style="width:46px;height:46px;border-radius:50%;background:${MOSS_WASH};font-family:${FONT};font-size:15px;font-weight:600;color:${MOSS_INK};">${esc(initials(name))}</td>
                </tr></table>
              </td>
              <td valign="middle" style="font-family:${FONT};padding-left:14px;">
                <div class="ink" style="font-size:17px;font-weight:600;color:${INK};">${safeName}</div>
                <div style="margin-top:2px;font-size:14px;">${email ? `<a class="link" href="mailto:${safeEmail}" style="color:${MOSS_INK};text-decoration:none;">${safeEmail}</a>` : `<span class="ink-3" style="color:${INK_3};">no email given</span>`}</div>
              </td>
            </tr>
          </table>
        </td></tr>

        <tr><td style="padding:20px 32px 0;">
          <table role="presentation" class="well" width="100%" cellpadding="0" cellspacing="0" style="background:${WELL};border-radius:14px;border:1px solid ${RULE};">
            <tr><td class="ink" style="padding:18px 20px;font-family:${FONT};font-size:15px;line-height:1.7;color:${INK};">${safeMessage}</td></tr>
          </table>
        </td></tr>

        <tr><td class="ink-3" style="padding:12px 32px 0;font-family:${FONT};font-size:12px;color:${INK_3};">
          ${esc(when)} &nbsp;&middot;&nbsp; ${words} ${words === 1 ? 'word' : 'words'}
        </td></tr>

        <tr><td style="padding:28px 32px 8px;">${replyButton}
        </td></tr>
        <tr><td class="ink-3" align="center" style="padding:6px 32px 28px;font-family:${FONT};font-size:13px;color:${INK_3};">
          or <a class="ink-2" href="${SITE}/admin" style="color:${INK_2};font-weight:600;">open your inbox in admin</a>
        </td></tr>

        <tr><td class="foot ink-3" style="background:${FOOT};border-top:1px solid ${RULE};padding:16px 32px;font-family:${FONT};font-size:12px;line-height:1.5;color:${INK_3};">
          Sent automatically when someone uses the contact form on <a class="ink-3" href="${SITE}" style="color:${INK_3};">your portfolio</a>. Replying goes straight to ${email ? safeEmail : 'the sender'}.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

const buildText = ({ name, email, message, when, flags = [] }) =>
  `You have a new message on your portfolio\n\n` +
  (flags.length ? `This looks like spam (${flags.join(', ')}). It was kept in case it is real.\n\n` : '') +
  `From:     ${name}\n` +
  `Email:    ${email || 'not provided'}\n` +
  `Received: ${when}\n\n` +
  `${message}\n\n` +
  (email ? `Reply to this email to answer ${name}.\n` : '') +
  `Inbox: ${SITE}/admin`;

module.exports = { buildHtml, buildText, esc };
