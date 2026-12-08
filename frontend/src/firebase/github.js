// The database code loads on the first read, so the page can paint before it arrives.
export const getGitHubProjects = () => import('./firestore').then(m => m.listOrdered('githubProjects'));
