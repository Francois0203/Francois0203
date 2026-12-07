import { lazy } from 'react';

export { default as Loading } from './Loading';

export const Home = lazy(() => import('./Home'));
export const Experience = lazy(() => import('./Experience'));
export const Projects = lazy(() => import('./Projects'));
export const About = lazy(() => import('./About'));
export const Contact = lazy(() => import('./Contact'));
export const Admin = lazy(() => import('./Admin'));
export const NotFound = lazy(() => import('./NotFound'));
export const Privacy = lazy(() => import('./Legal').then(m => ({ default: m.Privacy })));
export const Terms = lazy(() => import('./Legal').then(m => ({ default: m.Terms })));
// The component kit, for looking at every piece in one place. Left out of the built site.
export const Ui = import.meta.env.DEV ? lazy(() => import('./Ui')) : null;
