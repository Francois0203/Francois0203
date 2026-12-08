// The notification email for a new contact message. Tables, inline styles and bgcolor attributes carry the whole
// look, because Gmail and Outlook drop or ignore most of a <style> block. The <style> block only adds extras:
// the web font, night colours where the mail app follows the device theme, and tighter edges on a phone.

const SITE = 'https://francois-portfolio.web.app';
const LOGO = `${SITE}/icon-192.png`;
const WIDTH = 600;

// The site's day colours (tokens.css): stone grounds, forest inks, moss accent, marigold pop, lichen for warnings.
const PAPER = '#f2ede4';
const CARD = '#fffbf6';
const WELL = '#faf5ec';
const RULE = '#e5dfd5';
const FOREST = '#0e1c16';
const INK = '#06130d';
const INK_2 = '#2e3f37';
const INK_3 = '#5d7168';
const MOSS = '#4c7a3b';
const MOSS_INK = '#355f24';
const MOSS_WASH = '#e6f2e1';
const MOSS_PALE = '#b7d5ad';
const ON_MOSS = '#fffbf6';
const ON_FOREST = '#faf5ec';
// The marigold pop, in its night shade because it only ever sits on the dark header.
const POP = '#fdbd69';
const FONT = "'IBM Plex Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

// Night colours, written once and used twice: for mail apps that follow the device theme (Apple Mail), and for
// Outlook's own dark mode, which marks the page with data-ogsc (text) and data-ogsb (grounds) instead.
const night = (text = '', ground = '') => `
    ${ground} .paper { background: #06130d !important; }
    ${ground} .card { background: #172720 !important; border-color: #2e3f37 !important; }
    ${ground} .well { background: #0e1c16 !important; border-color: #2e3f37 !important; }
    ${ground} .rule { border-color: #2e3f37 !important; }
    ${ground} .badge { background: #214513 !important; }
    ${ground} .button { background: #90b883 !important; }
    ${ground} .button a { background: #90b883 !important; border-color: #90b883 !important; }
    ${ground} .warn { background: #392c00 !important; border-color: #645001 !important; }
    ${text} .ink { color: #faf5ec !important; }
    ${text} .ink-2 { color: #d0cabe !important; }
    ${text} .ink-3 { color: #b1aa9d !important; }
    ${text} .link { color: #b7d5ad !important; }
    ${text} .badge { color: #d2e7cc !important; }
    ${text} .button a { color: #06130d !important; }
    ${text} .warn-ink { color: #eadfbe !important; }`;

const EXTRAS = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap');
  @media (max-width: 480px) {
    .edge { padding-left: 10px !important; padding-right: 10px !important; }
    .pad { padding-left: 20px !important; padding-right: 20px !important; }
  }
  @media (prefers-color-scheme: dark) {${night()}
  }${night('[data-ogsc]', '[data-ogsb]')}`;

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The first letter of the first two words. Signs and brackets are skipped, so the badge never shows a stray mark.
const initials = (name = '') => String(name).split(/\s+/).map(w => w.match(/[\p{L}\p{N}]/u)?.[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?';

const buildHtml = ({ name, email, message, when, flags = [] }) => {
  const safeName = esc(name);
  const safeEmail = esc(email);
  const safeMessage = esc(message).replace(/\r?\n/g, '<br>');
  const first = esc(String(name).trim().split(/\s+/)[0] || 'them');
  const words = String(message).trim().split(/\s+/).filter(Boolean).length;
  const replyHref = email ? `mailto:${safeEmail}?subject=${encodeURIComponent('Re: your message on my portfolio')}` : '';
  const text = `font-family:${FONT};`;

  const warning = flags.length ? `
        <tr><td class="pad" style="padding:24px 32px 0;">
          <table role="presentation" class="warn" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5eed9" style="background:#f5eed9;border:1px solid #daca98;border-radius:12px;">
            <tr><td class="warn-ink" style="padding:14px 16px;${text}font-size:14px;line-height:21px;color:#483900;">
              <strong class="warn-ink" style="font-weight:600;color:#2c2200;">This looks like spam.</strong> It was kept in case it is real.<br>
              <span class="warn-ink" style="font-size:13px;color:#483900;">Why: ${esc(flags.join(', '))}</span>
            </td></tr>
          </table>
        </td></tr>` : '';

  // The colour is in the link's own borders as well as its cell, so Outlook, which ignores padding on a link, still shows a full button.
  const replyButton = email ? `
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr><td class="button" align="center" bgcolor="${MOSS}" style="background:${MOSS};border-radius:12px;">
              <a href="${replyHref}" style="display:inline-block;background:${MOSS};border-top:13px solid ${MOSS};border-bottom:13px solid ${MOSS};border-left:28px solid ${MOSS};border-right:28px solid ${MOSS};border-radius:12px;${text}font-size:16px;line-height:22px;font-weight:600;color:${ON_MOSS};text-decoration:none;">Reply to ${first}</a>
            </td></tr>
          </table>` : `
          <div class="ink-3" style="${text}font-size:14px;line-height:21px;color:${INK_3};">No email address was given, so this one cannot be answered.</div>`;

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>New message from ${safeName}</title>
<style>${EXTRAS}
</style>
<!--[if mso]><style>td, div, a, span, strong { font-family: 'Segoe UI', Arial, sans-serif !important; }</style><![endif]-->
</head>
<body class="paper" bgcolor="${PAPER}" style="margin:0;padding:0;background:${PAPER};-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${PAPER};">${safeName}: ${esc(String(message).slice(0, 110))}</div>
  <table role="presentation" class="paper" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAPER}" style="background:${PAPER};">
    <tr><td class="edge" align="center" style="padding:28px 16px;">
      <!--[if mso]><table role="presentation" width="${WIDTH}" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${CARD}" style="width:100%;max-width:${WIDTH}px;background:${CARD};border:1px solid ${RULE};border-radius:20px;border-collapse:separate;overflow:hidden;">

        <tr><td class="pad" bgcolor="${FOREST}" style="background:${FOREST};padding:22px 32px;border-bottom:3px solid ${POP};border-radius:19px 19px 0 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td width="44" valign="middle">
                <img src="${LOGO}" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border:0;border-radius:10px;">
              </td>
              <td valign="middle" style="padding-left:14px;">
                <div style="${text}font-size:21px;line-height:26px;font-weight:600;color:${ON_FOREST};">New message</div>
                <div style="${text}font-size:13px;line-height:19px;color:${MOSS_PALE};">From the contact form on your portfolio</div>
              </td>
            </tr>
          </table>
        </td></tr>
${warning}
        <tr><td class="pad" style="padding:26px 32px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td width="46" valign="middle">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                  <td class="badge" width="46" height="46" align="center" valign="middle" bgcolor="${MOSS_WASH}" style="width:46px;height:46px;border-radius:23px;background:${MOSS_WASH};${text}font-size:15px;line-height:46px;font-weight:600;color:${MOSS_INK};">${esc(initials(name))}</td>
                </tr></table>
              </td>
              <td valign="middle" style="padding-left:14px;">
                <div class="ink" style="${text}font-size:18px;line-height:24px;font-weight:600;color:${INK};word-break:break-word;">${safeName}</div>
                <div style="${text}font-size:14px;line-height:21px;word-break:break-all;">${email ? `<a class="link" href="mailto:${safeEmail}" style="color:${MOSS_INK};text-decoration:underline;">${safeEmail}</a>` : `<span class="ink-3" style="color:${INK_3};">No email given</span>`}</div>
              </td>
            </tr>
          </table>
        </td></tr>

        <tr><td class="pad" style="padding:20px 32px 0;">
          <table role="presentation" class="well" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${WELL}" style="background:${WELL};border:1px solid ${RULE};border-radius:12px;border-collapse:separate;">
            <tr><td class="ink" style="padding:18px 20px;${text}font-size:16px;line-height:26px;color:${INK};word-break:break-word;">${safeMessage}</td></tr>
          </table>
        </td></tr>

        <tr><td class="pad ink-3" style="padding:10px 32px 0;${text}font-size:13px;line-height:19px;color:${INK_3};">
          ${esc(when)} &nbsp;&middot;&nbsp; ${words} ${words === 1 ? 'word' : 'words'}
        </td></tr>

        <tr><td class="pad" style="padding:24px 32px 0;">${replyButton}
        </td></tr>
        <tr><td class="pad ink-3" style="padding:14px 32px 28px;${text}font-size:14px;line-height:21px;color:${INK_3};">
          Or <a class="ink-2" href="${SITE}/admin" style="color:${INK_2};font-weight:600;text-decoration:underline;">open your inbox in admin</a>.
        </td></tr>

        <tr><td class="pad rule ink-3" style="border-top:1px solid ${RULE};padding:16px 32px 18px;${text}font-size:12px;line-height:18px;color:${INK_3};">
          Sent automatically when someone uses the contact form on <a class="ink-3" href="${SITE}" style="color:${INK_3};text-decoration:underline;">your portfolio</a>. ${email ? `Replying goes straight to ${safeEmail}.` : ''}
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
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
