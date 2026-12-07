import { Buffer } from 'buffer/';
import { Document, Page, View, Text, Image, Link, Font, StyleSheet, Svg, Path, pdf } from '@react-pdf/renderer';
import plex400 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff?url';
import plex500 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff?url';
import plex600 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff?url';
import plex700 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-700-normal.woff?url';
import { periodOf, isCurrent, newestFirst, area, credentialsOf } from '../content/records';
import { SITE_URL } from '../content/seo';
import { VIEW_BOX, SHAPES } from '../components/Logo';

// The CV as a real A4 PDF, built in the browser. Loaded only when someone asks for it.

// react-pdf checks Buffer.isBuffer when loading images, which browsers do not have.
globalThis.Buffer ??= Buffer;

// The site's typeface. react-pdf needs one static file per weight, not the variable font the pages use.
Font.register({
  family: 'IBM Plex Sans',
  fonts: [
    { src: plex400, fontWeight: 400 },
    { src: plex500, fontWeight: 500 },
    { src: plex600, fontWeight: 600 },
    { src: plex700, fontWeight: 700 },
  ],
});
// Whole words only, a hyphenated name or link reads badly on a CV.
Font.registerHyphenationCallback(word => [word]);

// A PDF cannot read CSS variables, so the site's day colours (styles/tokens.css) are restated here.
const INK = '#06130d';
const INK_2 = '#2e3f37';
const INK_3 = '#44584f';
const FOREST = '#0e1c16';
const FOREST_TEXT = '#d5e4dc';
const PAPER = '#fffbf6';
const SIDE = '#f2ede4';
const RULE = '#e5dfd5';
const EDGE = '#d0cabe';
const MOSS = '#4c7a3b';
const MOSS_INK = '#355f24';
const MOSS_LIGHT = '#b7d5ad';
const MOSS_BRIGHT = '#90b883';
const CLAY = '#a55124';
const CLAY_INK = '#853807';
const CLAY_SOFT = '#fee9df';
const CLAY_LIGHT = '#e09673';

const SIDE_W = 60;
const PAD = 12;
const mm = (n) => `${n}mm`;
// The logo sits in the header, sized in points: react-pdf does not draw an Svg sized in mm, or one inside the fixed footer.
const MARK = 40;
// The logo's dark trunk would vanish on the dark band, so its parts are recoloured there.
const ON_FOREST = { wood: PAPER, leaf: MOSS_BRIGHT };

const s = StyleSheet.create({
  page: { paddingBottom: '12mm', fontFamily: 'IBM Plex Sans', fontSize: 7.8, lineHeight: 1.32, color: INK },
  sideFill: { position: 'absolute', top: 0, bottom: 0, right: 0, width: mm(SIDE_W), backgroundColor: SIDE },

  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: FOREST, paddingTop: '7mm', paddingBottom: '5.5mm', paddingLeft: mm(PAD), paddingRight: mm(PAD) },
  headerText: { flex: 1, paddingRight: '6mm' },
  name: { fontSize: 25, fontWeight: 600, lineHeight: 1.08, color: PAPER },
  title: { marginTop: '1.4mm', fontSize: 11.5, fontWeight: 500, color: MOSS_LIGHT },
  reach: { flexDirection: 'row', flexWrap: 'wrap', marginTop: '3.4mm' },
  reachItem: { flexDirection: 'row', alignItems: 'center', marginRight: '4.5mm', marginTop: '1mm' },
  reachDot: { width: '1.3mm', height: '1.3mm', borderRadius: '0.65mm', marginRight: '1.5mm', backgroundColor: CLAY_LIGHT },
  reachText: { fontSize: 8, color: FOREST_TEXT, textDecoration: 'none' },
  photo: { width: '25mm', height: '25mm', borderRadius: '4mm', objectFit: 'cover' },
  hairline: { height: '1mm', backgroundColor: MOSS },

  body: { flexDirection: 'row' },
  main: { flex: 1, paddingLeft: mm(PAD), paddingRight: mm(6) },
  side: { width: mm(SIDE_W), paddingLeft: mm(5.5), paddingRight: mm(PAD - 3) },

  section: { marginTop: '3.8mm' },
  heading: { flexDirection: 'row', alignItems: 'center', marginBottom: '2mm' },
  headingMark: { width: '2.3mm', height: '2.3mm', borderRadius: '1.15mm', marginRight: '2mm', backgroundColor: MOSS },
  headingText: { fontSize: 10, fontWeight: 700, color: INK, marginRight: '2.5mm' },
  headingRule: { flex: 1, height: 0.75, backgroundColor: RULE },
  sideRule: { flex: 1, height: 0.75, backgroundColor: EDGE },

  summary: { fontSize: 8.1, lineHeight: 1.4, color: INK_2 },

  entry: { flexDirection: 'row' },
  rail: { width: '5mm', alignItems: 'center' },
  railLine: { width: 1, backgroundColor: RULE },
  railTop: { height: '1.2mm' },
  railGap: { height: '3.7mm' },
  railRest: { flexGrow: 1 },
  node: { width: '2.6mm', height: '2.6mm', borderRadius: '1.3mm', backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: MOSS },
  nodeNow: { backgroundColor: MOSS },
  entryBody: { flex: 1, paddingLeft: '1.6mm' },
  entryGap: { paddingTop: '2.5mm' },
  entryHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  role: { flex: 1, fontSize: 9.6, fontWeight: 600, lineHeight: 1.25, marginRight: '3mm', color: INK },
  when: { fontSize: 7.2, fontWeight: 600, lineHeight: 1, borderRadius: '1.2mm', paddingVertical: '0.9mm', paddingHorizontal: '1.8mm', color: CLAY_INK, backgroundColor: CLAY_SOFT },
  org: { marginTop: '0.3mm', fontSize: 8.3, fontWeight: 500, color: MOSS_INK },
  text: { marginTop: '0.8mm', color: INK_2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', marginTop: '1.4mm' },
  tag: { fontSize: 6.8, lineHeight: 1, borderRadius: '1mm', paddingVertical: '0.8mm', paddingHorizontal: '1.5mm', marginRight: '1.1mm', marginBottom: '1mm', color: INK_2, backgroundColor: SIDE },

  sideSection: { marginTop: '4.2mm' },
  groupName: { fontSize: 7.9, fontWeight: 600, color: INK, marginBottom: '1.2mm' },
  groupGap: { marginTop: '2.2mm' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginRight: '-1mm' },
  chip: { fontSize: 6.9, lineHeight: 1, color: INK_2, backgroundColor: '#ffffff', borderWidth: 0.7, borderColor: EDGE, borderRadius: '1mm', paddingVertical: '0.8mm', paddingHorizontal: '1.5mm', marginRight: '1mm', marginBottom: '1mm' },
  cert: { borderLeftWidth: 2, borderColor: CLAY, paddingLeft: '2.2mm', paddingVertical: '0.6mm' },
  certEarned: { borderColor: MOSS },
  itemTitle: { fontSize: 8.2, fontWeight: 600, lineHeight: 1.3, color: INK },
  itemText: { fontSize: 7.4, color: INK_3, marginTop: '0.3mm' },
  pairGap: { marginTop: '2mm' },
  url: { fontSize: 7.6, color: INK_2, textDecoration: 'none' },
  linkGap: { marginTop: '0.9mm' },
  plain: { fontSize: 8, color: INK_2 },

  // Pinned with `top`: a `bottom` offset lands off the page from page 2 on.
  footer: { position: 'absolute', top: '288.5mm', left: mm(PAD), right: mm(PAD), flexDirection: 'row', alignItems: 'center', fontSize: 6.8, color: INK_3 },
  mark: { marginRight: '4.5mm' },
});

// "https://www.github.com/name/" becomes "github.com/name", broken after a slash when too long.
const URL_FITS = 34;
const shortUrl = (url = '') => {
  const short = url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
  const cut = short.length > URL_FITS ? short.lastIndexOf('/', URL_FITS) : -1;
  return cut > 0 ? `${short.slice(0, cut + 1)}\n${short.slice(cut + 1)}` : short;
};

// "January 2025 - April 2026" becomes "Jan 2025 - Apr 2026".
const shortDates = (text = '') => String(text ?? '').replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/g, '$1');

// Anything marked showOnCv: false stays on the website but off the CV.
const onCv = (r) => r?.showOnCv !== false;

const Heading = ({ title, side }) => (
  <View style={s.heading} minPresenceAhead={30}>
    <View style={s.headingMark} />
    <Text style={s.headingText}>{title}</Text>
    <View style={side ? s.sideRule : s.headingRule} />
  </View>
);

// One stop on the timeline: a dot and its line on the left, the details on the right.
// Spacing is on the top only: react-pdf counts a bottom margin when it decides whether a block still fits.
const Entry = ({ first, last, current, title, when, org, text, tags }) => (
  <View style={s.entry} wrap={false}>
    <View style={s.rail}>
      <View style={[s.railLine, first ? s.railTop : s.railGap, first && { backgroundColor: 'transparent' }]} />
      <View style={[s.node, current && s.nodeNow]} />
      <View style={[s.railLine, s.railRest, last && { backgroundColor: 'transparent' }]} />
    </View>
    <View style={[s.entryBody, !first && s.entryGap]}>
      <View style={s.entryHead}>
        <Text style={s.role}>{title}</Text>
        {when && <Text style={s.when}>{when}</Text>}
      </View>
      {org && <Text style={s.org}>{org}</Text>}
      {text && <Text style={s.text}>{text}</Text>}
      {tags?.length > 0 && (
        <View style={s.tags}>
          {tags.map(tag => <Text key={tag} style={s.tag}>{tag}</Text>)}
        </View>
      )}
    </View>
  </View>
);

const CvDocument = ({ name, photo, personal, contact, social: allSocial, experience: allExperience, education: allEducation, certifications, skills, interests: allInterests, languages: allLanguages, summary, t, badges }) => {
  const experience = newestFirst(allExperience.filter(onCv));
  const education = newestFirst(allEducation.filter(onCv));
  const social = allSocial.filter(onCv).filter(x => x.url);
  const groups = skills.filter(onCv).filter(g => g.items.length);
  const interests = personal.cvInterests === false ? [] : allInterests;
  const languages = personal.cvLanguages === false ? [] : allLanguages;
  const portrait = personal.cvPhoto === false ? null : photo;
  const certs = credentialsOf(certifications.filter(onCv)).filter(c => c.status !== 'planned');

  // No phone number and no street: the file is public.
  const reach = [
    contact.email && [contact.email, `mailto:${contact.email}`],
    [shortUrl(SITE_URL), SITE_URL],
    area(contact.location) && [area(contact.location)],
  ].filter(Boolean);

  const updated = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(new Date());

  return (
    <Document title={`${name} CV`} author={name} subject={personal.title ?? 'CV'}>
      <Page size="A4" style={s.page}>
        <View style={s.sideFill} fixed />

        <View style={s.header}>
          <Svg style={s.mark} width={MARK} height={MARK} viewBox={VIEW_BOX}>
            {SHAPES.map((shape, i) => <Path key={i} d={shape.d} fill={ON_FOREST[shape.part] ?? shape.fill} />)}
          </Svg>
          <View style={s.headerText}>
            <Text style={s.name}>{name}</Text>
            {personal.title && <Text style={s.title}>{personal.title}</Text>}
            <View style={s.reach}>
              {reach.map(([value, href]) => (
                <View key={value} style={s.reachItem}>
                  <View style={s.reachDot} />
                  {href ? <Link src={href} style={s.reachText}>{value}</Link> : <Text style={s.reachText}>{value}</Text>}
                </View>
              ))}
            </View>
          </View>
          {portrait && <Image style={s.photo} src={portrait} />}
        </View>
        <View style={s.hairline} />

        <View style={s.body}>
          <View style={s.main}>
            {summary && (
              <View style={s.section}>
                <Heading title={t.profileHeading} />
                <Text style={s.summary}>{summary}</Text>
              </View>
            )}

            {experience.length > 0 && (
              <View style={s.section}>
                <Heading title={t.experienceHeading} />
                <View>
                  {experience.map((e, i) => (
                    <Entry
                      key={e.id ?? i}
                      first={i === 0}
                      last={i === experience.length - 1}
                      current={isCurrent(e)}
                      title={e.role}
                      when={shortDates(periodOf(e, t.presentLabel))}
                      org={[e.company, area(e.location)].filter(Boolean).join(', ')}
                      text={e.description}
                      tags={e.tags}
                    />
                  ))}
                </View>
              </View>
            )}

            {education.length > 0 && (
              <View style={s.section}>
                <Heading title={t.educationHeading} />
                <View>
                  {education.map((e, i) => (
                    <Entry
                      key={e.id ?? i}
                      first={i === 0}
                      last={i === education.length - 1}
                      current={isCurrent(e)}
                      title={[e.degree, e.field].filter(Boolean).join(', ') || e.institution}
                      when={shortDates(periodOf(e, t.presentLabel))}
                      org={e.institution}
                      text={e.description}
                    />
                  ))}
                </View>
              </View>
            )}
          </View>

          <View style={s.side}>
            {groups.length > 0 && (
              <View style={s.sideSection}>
                <Heading title={t.skillsHeading} side />
                {groups.map((g, i) => (
                  <View key={g.name || i} style={i > 0 && s.groupGap} wrap={false}>
                    {g.name && <Text style={s.groupName}>{g.name}</Text>}
                    <View style={s.chips}>
                      {g.items.map(item => <Text key={item} style={s.chip}>{item}</Text>)}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {certs.length > 0 && (
              <View style={s.sideSection}>
                <Heading title={t.certificationsHeading} side />
                {certs.map((c, i) => (
                  <View key={c.id ?? i} style={[s.cert, c.status === 'earned' && s.certEarned, i > 0 && s.pairGap]} wrap={false}>
                    <Text style={s.itemTitle}>{c.name}</Text>
                    <Text style={s.itemText}>
                      {c.status === 'earned'
                        ? [c.issuer, shortDates(c.date)].filter(Boolean).join(', ')
                        : [t.cvInProgress, c.status === 'booked' && c.date && `${badges.statusBooked} ${c.date}`].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {social.length > 0 && (
              <View style={s.sideSection}>
                <Heading title={t.cvProfilesHeading} side />
                {social.map((x, i) => (
                  <Link key={x.key ?? i} src={x.url} style={[s.url, i > 0 && s.linkGap]}>{shortUrl(x.url)}</Link>
                ))}
              </View>
            )}

            {languages.length > 0 && (
              <View style={s.sideSection}>
                <Heading title={t.cvLanguagesHeading} side />
                <Text style={s.plain}>{languages.join(', ')}</Text>
              </View>
            )}

            {interests.length > 0 && (
              <View style={s.sideSection}>
                <Heading title={t.cvInterestsHeading} side />
                <Text style={s.plain}>{interests.join(', ')}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={s.footer} fixed>
          {/* Through render, like the page count: plain text here goes missing once there is a second page. */}
          <Text style={{ flex: 1 }} render={() => `${name}, ${t.cvUpdated.toLowerCase()} ${updated}`} />
          <Text style={{ flex: 1, textAlign: 'right' }} render={({ pageNumber, totalPages }) => (totalPages > 1 ? `${t.cvPage} ${pageNumber} ${t.cvOf} ${totalPages}` : '')} />
        </View>
      </Page>
    </Document>
  );
};

const PHOTO_SIDE = 400;

// react-pdf reads only JPEG and PNG, and the stored photo is WebP, so it is redrawn as a small JPEG first.
// Works for a web address and for a data URL. A photo that cannot be read is left off instead of failing the CV.
const inline = async (url) => {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const bitmap = await createImageBitmap(await res.blob());
    const k = Math.min(1, PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * k);
    canvas.height = Math.round(bitmap.height * k);
    const ctx = canvas.getContext('2d');
    // JPEG has no see-through pixels, so they become white paper instead of black.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null;
  }
};

export const renderCv = async (props) => {
  const photo = await inline(props.photo);
  return pdf(<CvDocument {...props} photo={photo} />).toBlob();
};
