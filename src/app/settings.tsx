import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';

import { useProfile } from '@/providers/ProfileProvider';
import { useSettings } from '@/providers/SettingsProvider';
import { useWelcomeMusic } from '@/providers/WelcomeMusicProvider';
import { inkPilot } from '@/ui/art/inkPilot';
import { WelcomeMusicControl } from '@/ui/audio/WelcomeMusicControl';
import SettingsEntry from '@/ui/settings/SettingsEntry';

export default function SettingsRoute() {
  const router = useRouter();
  const { profile, saveNickname } = useProfile();
  const { settings, status, saving, error, update, retry, restoreDefaults } = useSettings();
  const { status: musicStatus, toggleMusic, setWelcomeActive } = useWelcomeMusic();
  const [active, setActive] = useState(false);
  useFocusEffect(useCallback(() => {
    setActive(true);
    setWelcomeActive(true);
    return () => { setActive(false); setWelcomeActive(false); };
  }, [setWelcomeActive]));

  return <><StatusBar style="light" /><SettingsEntry inkArt={inkPilot} active={active} settings={settings} status={status} saving={saving} error={error}
    nickname={profile?.nickname ?? ''} onSaveNickname={saveNickname} onUpdate={update} onRetry={retry}
    musicControl={<WelcomeMusicControl inkArt={inkPilot} status={musicStatus} onPress={toggleMusic} />}
    onRestoreDefaults={restoreDefaults} onBack={() => router.canGoBack() ? router.back() : router.replace('/')} /></>;
}
