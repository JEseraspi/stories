import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';

import { useStorySession } from '@/game/session/StorySessionProvider';
import { useProfile } from '@/providers/ProfileProvider';
import { useSettings } from '@/providers/SettingsProvider';
import { useWelcomeMusic } from '@/providers/WelcomeMusicProvider';
import { inkPilot } from '@/ui/art/inkPilot';
import { StoryPlayScreen } from '@/ui/story-player/StoryPlayScreen';

/** Routing never owns a branch, a save, or an audio player. */
export default function StoryRoute() {
  const router = useRouter();
  const session = useStorySession();
  const { profile } = useProfile();
  const { settings, status: settingsStatus } = useSettings();
  const { setWelcomeActive } = useWelcomeMusic();
  const [active, setActive] = useState(false);
  const { start, pause, leave } = session;
  useFocusEffect(useCallback(() => {
    setActive(true);
    setWelcomeActive(false);
    return () => { setActive(false); void pause(); };
  }, [pause, setWelcomeActive]));
  useEffect(() => {
    if (active && session.status === 'ready' && !session.checkpoint) void start('bibi-bella');
  }, [active, session.status, session.checkpoint, start]);
  const returnToBooks = useCallback(() => {
    void leave().then(saved => { if (saved) router.replace('/story-map'); });
  }, [leave, router]);
  return <><StatusBar style="light" /><StoryPlayScreen inkArt={inkPilot}
    checkpoint={session.checkpoint} busy={session.busy} loading={session.status === 'loading'} error={session.error}
    active={active} largerText={settings.largerText} gentleMotion={settings.gentleMotion}
    {...(profile ? { nickname: profile.nickname } : {})}
    onChoose={(id, revision) => { void session.choose(id, revision, session.checkpoint?.runId); }}
    onNext={revision => { void session.next(revision, session.checkpoint?.runId); }}
    onPause={session.pause} onResume={session.resume}
    onLeave={returnToBooks} onRestart={() => { void session.restart(); }}
    onSettings={() => router.push('/settings')} onRetry={() => { void session.retry(); }}
    {...(session.narrationStatus !== 'unavailable'
      ? { onListen: ['loading', 'playing'].includes(session.narrationStatus) ? session.showChoices : session.listenNarration } : {})}
    onShowChoices={session.showChoices} speaking={['loading', 'playing'].includes(session.narrationStatus)}
    spokenChoices={settings.spokenChoices && !settings.muted && settings.volume > 0
      && session.narrationStatus !== 'unavailable' && session.narrationStatus !== 'error'}
    onPreviewChoice={session.previewChoice}
    narrationMuted={session.narrationMuted} readTogether={session.readingMode === 'read_together'}
    narrationFinished={session.checkpoint?.narration.finished ?? false} narrationReady={settingsStatus === 'ready'}
    narrationError={session.narrationStatus === 'error'} />
  </>;
}
