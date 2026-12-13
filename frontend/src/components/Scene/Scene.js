// One story picture, drawn inline from scenes.js. <Scene name="canoe" /> shows it; an unknown name shows nothing.
// It is decoration and hidden from screen readers: the words beside it carry the facts.
import { createElement, useEffect, useId, useMemo, useRef } from 'react';
import { SCENES, SCENE_BOX } from './scenes';
import styles from './Scene.module.css';

// One watcher for every picture, so a picture only moves while it is on screen.
let watcher = null;
const watch = (el) => {
  if (typeof IntersectionObserver === 'undefined') return undefined;
  watcher ??= new IntersectionObserver(entries => entries.forEach(entry => entry.target.toggleAttribute('data-live', entry.isIntersecting)));
  watcher.observe(el);
  return () => watcher.unobserve(el);
};

// Ids get the picture's own prefix, so two pictures on a page never share one.
const LINKS = ['href', 'clipPath', 'mask'];
const draw = (node, key, uid) => {
  const { anim, id, ...props } = node.props;
  if (anim) props.className = anim.split(' ').map(name => styles[name]).join(' ');
  if (id) props.id = uid + id;
  LINKS.forEach((name) => { if (props[name]) props[name] = props[name].replace('#', `#${uid}`); });
  return createElement(node.tag, { key, ...props }, ...node.kids.map((kid, i) => draw(kid, i, uid)));
};

const Scene = ({ name, className = '' }) => {
  const scene = SCENES[name];
  const uid = `${useId().replace(/[^\w-]/g, '')}-`;
  const box = useRef(null);
  const art = useMemo(() => (scene ? scene.draw().flat(Infinity).map((node, i) => draw(node, i, uid)) : null), [scene, uid]);

  useEffect(() => (scene ? watch(box.current) : undefined), [scene]);

  if (!scene) return null;

  return (
    <div ref={box} className={`${styles.scene} ${className}`} aria-hidden="true">
      <svg viewBox={SCENE_BOX} focusable="false">{art}</svg>
    </div>
  );
};

export default Scene;
