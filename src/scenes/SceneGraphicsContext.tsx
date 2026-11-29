import { createContext, useContext, type PropsWithChildren } from 'react';

const ActiveSceneGraphics = createContext(true);

/** Hidden browser routes retain their controls/state without retaining GPU surfaces. */
export function SceneGraphicsProvider({ active, children }: PropsWithChildren<{ active: boolean }>) {
  return <ActiveSceneGraphics value={active}>{children}</ActiveSceneGraphics>;
}

export function useSceneGraphicsActive() {
  return useContext(ActiveSceneGraphics);
}
