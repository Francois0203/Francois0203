// The notification email for a new contact message. Tables and inline styles, so every mail app shows it right.

const SITE = 'https://francois-portfolio.web.app';
const LOGO = `${SITE}/logo.png`;
const PAPER = '#f3eee8';
const CARD = '#fffbf6';
const WELL = '#f3eee8';
const RULE = '#e6ded4';
const DUSK = '#0b3a3a';
const INK = '#041b1b';
const INK_2 = '#124747';
const INK_3 = '#5f5343';
const EMBER = '#da6601';
const EMBER_INK = '#873d01';
const GORES = ['#b63a67', '#fbefe2', '#da6601'];
const FONT = "Onest,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const DISPLAY = "'Young Serif',Georgia,'Times New Roman',serif";

// Mail apps that follow the device theme get a night version; the rest keep the inline day colours.
const NIGHT = `
  @media (prefers-color-scheme: dark) {
    .paper { background: #072424 !important; }
    .card { background: #052e2e !important; }
    .well { background: #0b3a3a !important; border-color: #124747 !important; }
    .ink { color: #faf6f1 !important; }
    .ink-2 { color: #d2c7b8 !important; }
    .ink-3 { color: #b7a896 !important; }
    .link { color: #ffb68d !important; }
    .foot { background: #072424 !important; border-color: #124747 !important; }
  }`;

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const initials = (name = '') => name.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?';

// The balloon's three colours as a thin band under the header.
const band = GORES.map(c => `<td height="5" style="height:5px;line-height:5px;font-size:0;background:${c};">&nbsp;</td>`).join('');

const buildHtml = ({ name, email, message, when, flags = [] }) => {
  const safeName = esc(name);
  const safeEmail = esc(email);
  const safeMessage = esc(message).replace(/\r?\n/g, '<br>');
  const words = String(message).trim().split(/\s+/).filter(Boolean).length;
  const replyHref = email ? `mailto:${safeEmail}?subject=${encodeURIComponent('Re: your message on my portfolio')}` : '';

  const warning = flags.length ? `
        <tr><td style="padding:22px 32px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdeece;border:1px solid #e7c479;border-radius:12px;">
            <tr><td style="padding:12px 16px;font-family:${FONT};font-size:13px;line-height:1.5;color:#503b01;">
              <strong style="color:#342501;">This looks like spam.</strong> It was kept in case it is real.<br>
              <span style="color:#503b01;">Why: ${esc(flags.join(', '))}</span>
            </td></tr>
          </table>
        </td></tr>` : '';

  const replyButton = email ? `
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
            <tr><td align="center" bgcolor="${EMBER}" style="border-radius:999px;background:${EMBER};">
              <a href="${replyHref}" style="display:inline-block;padding:13px 28px;font-family:${FONT};font-size:15px;font-weight:700;color:${INK};text-decoration:none;border-radius:999px;">Reply to ${safeName.split(' ')[0]}</a>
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
</head>
<body class="paper" style="margin:0;padding:0;background:${PAPER};">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;color:${PAPER};">${safeName}: ${esc(String(message).slice(0, 110))}</span>
  <table role="presentation" class="paper" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
    <tr><td align="center" style="padding:28px 12px;">
      <table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:${CARD};border-radius:22px;overflow:hidden;">

        <tr><td bgcolor="${DUSK}" style="background:${DUSK};padding:24px 32px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="52" valign="middle">
                <img src="${LOGO}" width="52" height="52" alt="" style="display:block;width:52px;height:52px;border:0;border-radius:12px;">
              </td>
              <td valign="middle" style="padding-left:16px;">
                <div style="font-family:${DISPLAY};font-size:24px;line-height:1.2;color:#faf6f1;">You have a new message</div>
                <div style="margin-top:4px;font-family:${FONT};font-size:13px;color:#a3d4d3;">From the contact form on your portfolio</div>
              </td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:0;font-size:0;line-height:0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${band}</tr></table></td></tr>
${warning}
        <tr><td style="padding:26px 32px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="46" valign="middle">
                <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                  <td width="46" height="46" align="center" valign="middle" bgcolor="#ffebe0" style="width:46px;height:46px;border-radius:50%;background:#ffebe0;font-family:${FONT};font-size:15px;font-weight:700;color:${EMBER_INK};">${esc(initials(name))}</td>
                </tr></table>
              </td>
              <td valign="middle" style="font-family:${FONT};padding-left:14px;">
                <div class="ink" style="font-size:17px;font-weight:700;color:${INK};">${safeName}</div>
                <div style="margin-top:2px;font-size:14px;">${email ? `<a class="link" href="mailto:${safeEmail}" style="color:${EMBER_INK};text-decoration:none;">${safeEmail}</a>` : `<span class="ink-3" style="color:${INK_3};">no email given</span>`}</div>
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

        <tr><td class="foot ink-3" style="background:${WELL};border-top:1px solid ${RULE};padding:16px 32px;font-family:${FONT};font-size:12px;line-height:1.5;color:${INK_3};">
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
