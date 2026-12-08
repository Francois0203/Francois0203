import { useSyncExternalStore } from 'react';
import { sound } from '../audio';

// For the sound switch. Everything else just calls sound.play().
export const useSound = () => {
  const on = useSyncExternalStore(sound.subscribe, sound.isOn, sound.isOn);
  return { on, toggle: sound.toggle };
};
