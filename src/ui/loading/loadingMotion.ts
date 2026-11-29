import { createContext } from 'react';

/** Shared by early loading boundaries, including those before routes or fonts. */
export const LoadingMotionContext = createContext(true);
