import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';

import { useProfile } from '@/providers/ProfileProvider';
import { useSettings } from '@/providers/SettingsProvider';
import { useWelcomeMusic } from '@/providers/WelcomeMusicProvider';
import { inkPilot } from '@/ui/art/inkPilot';
import { WelcomeMusicControl } from '@/ui/audio/WelcomeMusicControl';
import { ProfileGate } from '@/ui/name/ProfileGate';
import { WelcomePresentation } from '@/ui/name/WelcomePresentation';

export default function WelcomeRoute() {
  const router = useRouter();
  const [active, setActive] = useState(false);
  const { settings } = useSettings();
  const { status, profile, saving, error, retry, saveNickname } = useProfile();
  const { status: musicStatus, toggleMusic, setWelcomeActive, setResting } = useWelcomeMusic();
  useFocusEffect(useCallback(() => {
    setActive(true);
    return () => setActive(false);
  }, []));

  useEffect(() => {
    setWelcomeActive(active && status === 'ready');
  }, [active, status, setWelcomeActive]);
  useEffect(() => () => setWelcomeActive(false), [setWelcomeActive]);

  return (
    <>
      <StatusBar style="light" />
      {status !== 'ready' ? <ProfileGate failed={status === 'error'} onRetry={retry} />
        : <WelcomePresentation inkArt={inkPilot} active={active} profile={profile} saving={saving}
          saveError={error} onSubmit={saveNickname} onRestingChange={setResting}
          gentleMotion={settings.gentleMotion} largerText={settings.largerText} onOpenSettings={() => router.push('/settings')}
          onOpenStoryMap={() => router.push('/story-map')}
          musicControl={<WelcomeMusicControl inkArt={inkPilot} status={musicStatus} onPress={toggleMusic} />} />}
    </>
  );
}
