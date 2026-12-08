// Wording on the About page. The summary, photo, skills, interests and studies come from the record, never from here.
export const ABOUT_FIELDS = [
  { key: 'photoAlt', label: 'Photo description (the name is added)', type: 'text', default: 'Portrait of' },
  { key: 'factsHeading', label: 'Quick facts - heading', type: 'text', default: 'Quick facts' },
  { key: 'basedLabel', label: 'Quick facts - location', type: 'text', default: 'Based in' },
  { key: 'languagesLabel', label: 'Quick facts - languages', type: 'text', default: 'Languages' },
  { key: 'availabilityLabel', label: 'Quick facts - availability', type: 'text', default: 'Availability' },
  { key: 'experienceLink', label: 'Button to the Experience page', type: 'text', default: 'See my experience' },

  { key: 'skillsText', label: 'Skills - line under the heading', type: 'text', default: 'Everything I work with, grouped by what it is for.' },

  { key: 'studyHeading', label: 'Study - heading', type: 'text', default: 'What I am studying' },
  { key: 'studyMatch', label: 'Study - shown for the first degree whose description has this word', type: 'text', default: 'correlator' },
  { key: 'studyDishes', label: 'Study picture - label over the dishes', type: 'text', default: 'Telescope dishes' },
  { key: 'studyCorrelator', label: 'Study picture - label of the middle part', type: 'text', default: 'Correlator' },
  { key: 'studyBeam', label: 'Study picture - label of the result', type: 'text', default: 'One combined signal' },
  { key: 'studyAlt', label: 'Study picture - description for screen readers', type: 'text', default: 'A row of telescope dishes drawn in particles. Each sends a stream of signal down to one correlator, which joins them into a single beam. The degree is described beside it.' },
  { key: 'studyNote', label: 'Study picture - line under it', type: 'text', default: 'A correlator lines up the signals from many dishes and joins them, so the array sees like one large telescope.' },
  { key: 'studyLink', label: 'Study - link to all qualifications', type: 'text', default: 'All qualifications' },

  { key: 'supportFine', label: 'Support card - small print before the terms link', type: 'text', default: 'A voluntary gift through a separate payment provider. It buys nothing and cannot be refunded. See the' },
  { key: 'supportTerms', label: 'Support card - words of the terms link', type: 'text', default: 'terms' },
  { key: 'supportNewTab', label: 'Support link - note for screen readers', type: 'text', default: 'opens in a new tab' },

  { key: 'photosHeading', label: 'Photos - heading', type: 'text', default: 'Photos' },
  { key: 'photoOpen', label: 'Photos - words before a caption on the button that opens it', type: 'text', default: 'Open photo:' },
  { key: 'photoPlain', label: 'Photos - name for a photo without a caption', type: 'text', default: 'Photo' },
  { key: 'photoPrev', label: 'Photos - previous button', type: 'text', default: 'Previous photo' },
  { key: 'photoNext', label: 'Photos - next button', type: 'text', default: 'Next photo' },
  { key: 'photoOf', label: 'Photos - word in "2 of 4"', type: 'text', default: 'of' },

  { key: 'cvHeading', label: 'CV - heading', type: 'text', default: 'Take the CV with you' },
  { key: 'cvText', label: 'CV - text', type: 'text', default: 'It is built from the same record as this site, so it is always up to date.' },
  { key: 'treeLabel', label: 'CV - description of the small tree for screen readers', type: 'text', default: 'A small tree made of points of light.' },

  { key: 'loading', label: 'Loading - words for screen readers', type: 'text', default: 'Loading the About page' },
];
