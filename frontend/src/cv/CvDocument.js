import { Buffer } from 'buffer/';
import { Document, Page, View, Text, Image, Link, Font, StyleSheet, Svg, Path, pdf } from '@react-pdf/renderer';
import onest400 from '@fontsource/onest/files/onest-latin-400-normal.woff?url';
import onest500 from '@fontsource/onest/files/onest-latin-500-normal.woff?url';
import onest600 from '@fontsource/onest/files/onest-latin-600-normal.woff?url';
import onest700 from '@fontsource/onest/files/onest-latin-700-normal.woff?url';
import youngSerif from '@fontsource/young-serif/files/young-serif-latin-400-normal.woff?url';
import { periodOf, isCurrent, newestFirst, area, credentialsOf } from '../content/records';
import { SITE_URL } from '../content/seo';
import { VIEW_BOX, SHAPES } from '../components/Logo/mark';

// The CV as a real A4 PDF, built in the browser. Loaded only when someone asks for it.

// react-pdf checks Buffer.isBuffer when loading images, which browsers do not have.
globalThis.Buffer ??= Buffer;

Font.register({
  family: 'Onest',
  fonts: [
    { src: onest400, fontWeight: 400 },
    { src: onest500, fontWeight: 500 },
    { src: onest600, fontWeight: 600 },
    { src: onest700, fontWeight: 700 },
  ],
});
Font.register({ family: 'Young Serif', fonts: [{ src: youngSerif, fontWeight: 400 }] });
// Whole words only, a hyphenated name or link reads badly on a CV.
Font.registerHyphenationCallback(word => [word]);

// A PDF cannot read CSS variables, so the site's colours (styles/tokens.css) are restated here.
const INK = '#041b1b';
const INK_2 = '#124747';
const INK_3 = '#5f5343';
const DUSK = '#072424';
const DUSK_TEXT = '#d2c7b8';
const PAPER = '#fffbf6';
const SIDE = '#f3eee8';
const RULE = '#e6ded4';
const EDGE = '#d2c7b8';
const EMBER = '#da6601';
const EMBER_INK = '#873d01';
const EMBER_SOFT = '#ffebe0';
const EMBER_LIGHT = '#ffb68d';

const SIDE_W = 60;
const PAD = 12;
const mm = (n) => `${n}mm`;

const s = StyleSheet.create({
  page: { paddingBottom: '12mm', fontFamily: 'Onest', fontSize: 8.1, lineHeight: 1.33, color: INK },
  sideFill: { position: 'absolute', top: 0, bottom: 0, right: 0, width: mm(SIDE_W), backgroundColor: SIDE },

  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: DUSK, paddingTop: '8mm', paddingBottom: '6.5mm', paddingLeft: mm(PAD), paddingRight: mm(PAD) },
  headerText: { flex: 1, paddingRight: '6mm' },
  name: { fontFamily: 'Young Serif', fontSize: 27, lineHeight: 1.05, color: PAPER },
  title: { marginTop: '1.6mm', fontSize: 11.5, fontWeight: 500, color: EMBER_LIGHT },
  reach: { flexDirection: 'row', flexWrap: 'wrap', marginTop: '3.4mm' },
  reachItem: { flexDirection: 'row', alignItems: 'center', marginRight: '4.5mm', marginTop: '1mm' },
  reachDot: { width: '1.3mm', height: '1.3mm', borderRadius: '0.65mm', marginRight: '1.5mm', backgroundColor: EMBER },
  reachText: { fontSize: 8, color: DUSK_TEXT, textDecoration: 'none' },
  photo: { width: '25mm', height: '25mm', borderRadius: '4mm', objectFit: 'cover' },
  hairline: { height: '1mm', backgroundColor: EMBER },

  body: { flexDirection: 'row' },
  main: { flex: 1, paddingLeft: mm(PAD), paddingRight: mm(6) },
  side: { width: mm(SIDE_W), paddingLeft: mm(5.5), paddingRight: mm(PAD - 3) },

  section: { marginTop: '3.8mm' },
  heading: { flexDirection: 'row', alignItems: 'center', marginBottom: '2mm' },
  headingMark: { width: '2.3mm', height: '2.3mm', borderRadius: '0.6mm', marginRight: '2mm', backgroundColor: EMBER },
  headingText: { fontSize: 10, fontWeight: 700, color: INK, marginRight: '2.5mm' },
  headingRule: { flex: 1, height: 0.75, backgroundColor: RULE },
  sideRule: { flex: 1, height: 0.75, backgroundColor: EDGE },

  summary: { fontSize: 8.4, lineHeight: 1.42, color: INK_2 },

  entry: { flexDirection: 'row' },
  rail: { width: '5mm', alignItems: 'center' },
  railLine: { width: 1, backgroundColor: RULE },
  railTop: { height: '1.2mm' },
  railGap: { height: '3.7mm' },
  railRest: { flexGrow: 1 },
  node: { width: '2.6mm', height: '2.6mm', borderRadius: '1.3mm', backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: EMBER },
  nodeNow: { backgroundColor: EMBER },
  entryBody: { flex: 1, paddingLeft: '1.6mm' },
  entryGap: { paddingTop: '2.5mm' },
  entryHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  role: { flex: 1, fontSize: 9.6, fontWeight: 600, lineHeight: 1.25, marginRight: '3mm', color: INK },
  when: { fontSize: 7.2, fontWeight: 600, lineHeight: 1, borderRadius: '1.2mm', paddingVertical: '0.9mm', paddingHorizontal: '1.8mm', color: EMBER_INK, backgroundColor: EMBER_SOFT },
  org: { marginTop: '0.3mm', fontSize: 8.3, fontWeight: 500, color: EMBER_INK },
  text: { marginTop: '0.8mm', color: INK_2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', marginTop: '1.4mm' },
  tag: { fontSize: 6.8, lineHeight: 1, borderRadius: '1mm', paddingVertical: '0.8mm', paddingHorizontal: '1.5mm', marginRight: '1.1mm', marginBottom: '1mm', color: INK_2, backgroundColor: SIDE },

  sideSection: { marginTop: '4.2mm' },
  groupName: { fontSize: 7.9, fontWeight: 600, color: INK, marginBottom: '1.2mm' },
  groupGap: { marginTop: '2.2mm' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginRight: '-1mm' },
  chip: { fontSize: 6.9, lineHeight: 1, color: INK_2, backgroundColor: '#ffffff', borderWidth: 0.7, borderColor: EDGE, borderRadius: '1mm', paddingVertical: '0.8mm', paddingHorizontal: '1.5mm', marginRight: '1mm', marginBottom: '1mm' },
  cert: { borderLeftWidth: 2, borderColor: EMBER, paddingLeft: '2.2mm', paddingVertical: '0.6mm' },
  itemTitle: { fontSize: 8.2, fontWeight: 600, lineHeight: 1.3, color: INK },
  itemText: { fontSize: 7.4, color: INK_3, marginTop: '0.3mm' },
  pairGap: { marginTop: '2mm' },
  url: { fontSize: 7.6, color: INK_2, textDecoration: 'none' },
  linkGap: { marginTop: '0.9mm' },
  plain: { fontSize: 8, color: INK_2 },

  // Pinned with `top`: a `bottom` offset lands off the page from page 2 on.
  footer: { position: 'absolute', top: '288.5mm', left: mm(PAD), right: mm(PAD), flexDirection: 'row', alignItems: 'center', fontSize: 6.8, color: INK_3 },
  mark: { width: '4.6mm', height: '4.6mm', marginRight: '1.6mm' },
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
                  <View key={c.id ?? i} style={[s.cert, i > 0 && s.pairGap]} wrap={false}>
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
          <Svg style={s.mark} viewBox={VIEW_BOX}>{SHAPES.map((shape, i) => <Path key={i} d={shape.d} fill={shape.fill} />)}</Svg>
          <Text style={{ flex: 1 }}>{name}, {t.cvUpdated.toLowerCase()} {updated}</Text>
          <Text style={{ flex: 1, textAlign: 'right' }} render={({ pageNumber, totalPages }) => (totalPages > 1 ? `${t.cvPage} ${pageNumber} ${t.cvOf} ${totalPages}` : '')} />
        </View>
      </Page>
    </Document>
  );
};

// The photo is inlined first, so a blocked image drops it instead of failing the CV.
const inline = async (url) => {
  if (!url || url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

export const renderCv = async (props) => {
  const photo = await inline(props.photo);
  return pdf(<CvDocument {...props} photo={photo} />).toBlob();
};
