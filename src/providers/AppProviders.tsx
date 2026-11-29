import type { PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StorySessionProvider } from '@/game/session/StorySessionProvider';

import { FontProvider } from './FontProvider';
import { PageTransitionProvider } from './PageTransitionProvider';
import { ProfileProvider } from './ProfileProvider';
import { SettingsProvider } from './SettingsProvider';
import { WelcomeMusicProvider } from './WelcomeMusicProvider';

/** Keep profile and future session ownership above routes and layout changes. */
export function AppProviders({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <ProfileProvider>
          <WelcomeMusicProvider>
            <StorySessionProvider>
              <PageTransitionProvider><FontProvider>{children}</FontProvider></PageTransitionProvider>
            </StorySessionProvider>
          </WelcomeMusicProvider>
        </ProfileProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
