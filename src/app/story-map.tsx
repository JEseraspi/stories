import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';

import { useStorySession } from '@/game/session/StorySessionProvider';

import { useProfile } from '@/providers/ProfileProvider';
import { useSettings } from '@/providers/SettingsProvider';
import { useWelcomeMusic } from '@/providers/WelcomeMusicProvider';
import { WelcomeMusicControl } from '@/ui/audio/WelcomeMusicControl';
import StoryMapEntry from '@/ui/story-map/StoryMapEntry';

export default function StoryMapRoute() {
  const router = useRouter();
  const { profile } = useProfile();
  const { settings } = useSettings();
  const session = useStorySession();
  const { status: musicStatus, toggleMusic, setWelcomeActive } = useWelcomeMusic();
  const [active, setActive] = useState(false);
  useFocusEffect(useCallback(() => {
    setActive(true);
    setWelcomeActive(true);
    return () => { setActive(false); setWelcomeActive(false); };
  }, [setWelcomeActive]));

  return <><StatusBar style="light" /><StoryMapEntry active={active} largerText={settings.largerText}
    gentleMotion={settings.gentleMotion}
    {...(profile ? { nickname: profile.nickname } : {})}
    onBack={() => router.replace('/')}
    onStartStory={storyId => { if (storyId === 'bibi-bella') router.push('/story'); }}
    playableStatus={session.historicalCompleted ? 'Finished' : session.checkpoint ? 'In progress' : 'Ready to play'}
    playActionLabel={session.checkpoint?.phase === 'complete' ? 'Open story' : session.checkpoint ? 'Continue story' : 'Start story'}
    onOpenSettings={() => router.push('/settings')}
    musicControl={<WelcomeMusicControl status={musicStatus} onPress={toggleMusic} />} /></>;
}
