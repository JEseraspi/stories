export const homeCopy = {
  title: 'Moonlit Tales',
  welcome: (nickname?: string) => nickname?.trim()
    ? `Welcome back, ${nickname.trim()}`
    : 'Welcome, little explorer',
  play: 'Play game',
  settings: 'Settings',
  exit: 'Exit game',
  exitTitle: 'Ready to say goodnight?',
  exitMessage: 'Your next adventure can wait until tomorrow.',
  goodnight: 'Goodnight',
  keepPlaying: 'Keep playing',
  restingTitle: (nickname?: string) => nickname?.trim()
    ? `Goodnight, ${nickname.trim()}.`
    : 'Goodnight, little explorer.',
  restingMessage: 'Your story will be waiting.',
  returnHome: 'Grown ups: return Home',
  backHome: 'Back to Home',
  mapTitle: 'Story map',
  mapUnavailable: 'Your stories are coming soon.',
  settingsUnavailable: 'Settings will be available soon.',
} as const;
