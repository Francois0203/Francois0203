// Ways to break stored text into pieces that read well on a page.

// Blocks separated by an empty line.
export const paragraphs = (text = '') => String(text).split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

// The sentences of one block. A full stop only ends a sentence when a capital letter (or the end) follows it.
export const sentences = (text = '') => (String(text).replace(/\s+/g, ' ').trim().match(/.+?[.!?]+(?=\s+[A-Z(]|\s*$)|.+$/g) ?? []).map(s => s.trim()).filter(Boolean);

// A long single block becomes an opening line and a list of points. Text the writer already split is left alone.
export const leadAndPoints = (text = '') => {
  const blocks = paragraphs(text);
  if (blocks.length !== 1) return { blocks, points: [] };
  const lines = blocks[0].split(/\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length > 1 && lines.slice(1).every(l => /^[-*•]\s+/.test(l))) return { blocks: [lines[0]], points: lines.slice(1).map(l => l.replace(/^[-*•]\s+/, '')) };
  const all = sentences(blocks[0]);
  return all.length > 3 ? { blocks: [all[0]], points: all.slice(1) } : { blocks, points: [] };
};
