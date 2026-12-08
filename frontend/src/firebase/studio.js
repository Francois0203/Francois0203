// The database code loads on the first read, so the page can paint before it arrives.
export const getStudioSites = () => import('./firestore').then(m => m.listOrdered('studioSites'));

// Skip repos with no live site.
export const hasLiveSite = (p) => Array.isArray(p?.sites) && p.sites.length > 0;

