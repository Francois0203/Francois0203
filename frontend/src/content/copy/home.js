// Wording on the home page. Facts (name, title, summary, employer, town) come from the record, never from here.
export const HOME_FIELDS = [
  { key: 'nowAt', label: 'Hero - words before the current employer', type: 'text', default: 'Now at' },
  { key: 'basedIn', label: 'Hero - words before the town', type: 'text', default: 'Based in' },
  { key: 'viewExperience', label: 'Hero - first button', type: 'text', default: 'View experience' },
  { key: 'contact', label: 'Hero - second button', type: 'text', default: 'Get in touch' },
  { key: 'heroLabel', label: 'Hero - description of the contour map for screen readers', type: 'text', default: 'A living contour map of hills and lakes. Small lights travel along paths between beacons on the hilltops, and the land rises gently under the pointer.' },

  { key: 'storyHeading', label: 'Story - heading', type: 'text', default: 'My story so far' },
  { key: 'storyText', label: 'Story - line under the heading', type: 'text', default: 'The jobs, studies and certificates that got me here, oldest first.' },
  { key: 'storyTo', label: 'Story - word between two years', type: 'text', default: 'to' },
  { key: 'storyNow', label: 'Story - word for a role or degree still going', type: 'text', default: 'now' },
  { key: 'storyPrev', label: 'Story - name of the back button, for screen readers', type: 'text', default: 'Earlier' },
  { key: 'storyNext', label: 'Story - name of the forward button, for screen readers', type: 'text', default: 'Later' },

  { key: 'pipelineHeading', label: 'Pipeline - heading', type: 'text', default: 'How a change reaches production' },
  { key: 'pipelineText', label: 'Pipeline - text', type: 'textarea', default: 'Scroll to follow one change down the pipeline. It is built, tested and scanned before anything is deployed, and every step has to pass before the next one starts.' },
  { key: 'pipelineWindow', label: 'Pipeline - window title', type: 'text', default: 'Deploy pipeline' },
  { key: 'stageCommit', label: 'Pipeline - step 1', type: 'text', default: 'Commit' },
  { key: 'stageBuild', label: 'Pipeline - step 2', type: 'text', default: 'Build' },
  { key: 'stageTest', label: 'Pipeline - step 3', type: 'text', default: 'Test' },
  { key: 'stageScan', label: 'Pipeline - step 4', type: 'text', default: 'Scan' },
  { key: 'stageDeploy', label: 'Pipeline - step 5', type: 'text', default: 'Deploy' },
  { key: 'pipelineLive', label: 'Pipeline - last line of the step list', type: 'text', default: 'Live in production' },
  { key: 'pipelineAlt', label: 'Pipeline - description for screen readers', type: 'text', default: 'A pipeline drawn in particles: a commit graph, a box, a flask, a shield and a rocket, joined by flowing streams and ending on a tick. Each forms in turn as you scroll. The steps are listed below it.' },

  { key: 'skillsGroup', label: 'Skills picture - name of the skill group to draw (the first group is used if none matches)', type: 'text', default: 'Platform and DevOps' },
  { key: 'skillsHeading', label: 'Skills picture - heading', type: 'text', default: 'The tools I reach for' },
  { key: 'skillsText', label: 'Skills picture - text', type: 'textarea', default: 'Each name is written out in particles, one after another. Move the pointer through the letters to stir them. The full list is under the picture.' },
  { key: 'skillsWindow', label: 'Skills picture - window title when the group has no name', type: 'text', default: 'Core skills' },
  { key: 'skillsAlt', label: 'Skills picture - description for screen readers (the skills are added)', type: 'text', default: 'Each skill written in particles, one at a time:' },

  { key: 'failed', label: 'Page could not load - text', type: 'text', default: 'This page could not load.' },
  { key: 'retry', label: 'Page could not load - button', type: 'text', default: 'Try again' },
];
