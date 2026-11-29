# Audio authoring direction

Read the relevant category when producing story audio. The proposal supplies calm bedtime intent and narration behavior; its embedded images do not define a literal sound reference. Derive the sound atmosphere from the user's story, preserving approved cast and narrative identity.

## Shared sound direction

Design for the original young-child bedtime audience: reassuring, unhurried, intelligible, and low in competing detail. Use gentle attacks, controlled transitions, and sufficient quiet space. Avoid startling peaks, abrupt pitch jumps, alarm-like sounds, menacing roars, dense overlapping animal calls, or unexpected voices. A depicted action does not require an audible effect every time.

Keep speech clear against the intended music/ambience. Prefer a sparse bed and one meaningful foreground sound at a time. Tame harshness, clipping, clicks, and excessive low-frequency rumble without removing the character of the source. Choose pacing and levels through the brief, listening, and eventual family/device review; do not impose invented universal BPM targets or claim hearing-safe output from a file-level loudness number. Device volume and playback conditions remain outside an audio file's guarantee.

## Background music

Use an actual music-generation, composition, or appropriate instrumental synthesis tool. Confirm the chosen tool can export the requested output and that its current terms/source licenses support the intended use. Create original material rather than pulling an arbitrary commercial track into the bundle.

Write a concise production brief: setting/emotional purpose, instrumentation, rhythmic density, melodic activity, desired approximate length, loop intent, and transitions. Keep the score instrumental unless the user requests vocals; accidental singing or spoken words are defects to remove. Avoid repetitive attention-grabbing hooks, dramatic builds, forceful percussion, and emphatic cadences that fight narration.

Reuse a coherent musical palette across scenes, allowing restrained changes in texture for setting and ending. Preserve separately useful music stems when the tool can supply them. A mixed instrumental bed is acceptable when stems are unavailable; state that limitation instead of promising separation. Keep voice, ambience, and animal effects outside that bed.

For a loop, compose or edit a genuinely continuous region. Check musical phrasing, rhythm, sustained notes, and reverb across the wrap. Crossfading can introduce doubled beats or phase changes; inspect the result. An entrance or ending tail may be delivered separately when the scene needs a deliberate start/fade rather than repeated cadences.

## Animal noises

Create calls with a suitable animal/sound-effects generator, an appropriate procedural synthesis workflow, an authorized recording workflow, or supplied/licensed source media. Do not assume a narrator voice model can produce convincing animal calls. If stylized synthesis is appropriate, identify it as stylized; do not label it a natural species recording without evidence.

Tie each cue to the species/character, emotional intention, scene/reaction, approximate duration, and one-shot/loop use. Prefer short, soft, reassuring calls with room around them. Avoid distress calls, aggression, screeches, unexpected barking, or predatory textures inconsistent with the brief. Keep recognizable character calls consistent across scenes rather than regenerating a different voice for every action.

If using natural recordings, remove handling noise, background speech, abrupt edits, and unwanted animals where possible. Do not represent generated species calls as scientifically authentic. Record or reuse isolated variations only when needed; random variation and concurrency remain gameplay/coordinator decisions.

## Background noises and ambience

Derive a restrained environment from the setting: gentle stream, calm sea, leaves, distant breeze, or subtle night insects as relevant. Use a sound/ambience generator, authorized recordings, or licensed local sources; text-to-speech is not an ambience generator.

Keep independent layers only where they have an intended use. Separate a steady bed from occasional foreground events so the coordinator can reduce competition under speech. Avoid looping a conspicuous bird call, splash, or branch snap at an obvious short interval. Preserve natural space without making every named object audible.

Inspect repeated boundaries for clicks, sudden background changes, stereo discontinuity, interrupted events, and unnatural periodicity. Do not hide a noisy seam behind a fixed runtime fade assumption. Give a non-looped one-shot or longer alternate when a credible loop cannot be made.

## Narration, choice labels, responses, and previews

Prepare an exact script ledger tied to the available localized text and `narrationId`/sentence/choice/response identities. If those files do not exist yet, the story brief and shared production IDs are sufficient for an authoring script; do not create runtime content solely to generate audio. Separate text displayed with the nickname from the actual recorded words. Speak the recorded "little explorer" fallback when arbitrary names are not supported, and record a real pronunciation-preview clip demonstrating that behavior. Do not promise dynamic name insertion from a generic sentence recording or silently send a child's name for remote processing.

Use a suitable speech-synthesis or authorized recording tool. Maintain a voice profile per `voiceId`: provider/voice selection or source narrator, locale/accent, warm tone, unhurried phrasing, pronunciation notes, and production settings. Use the same profile across scene narration, choice labels, reactions, and previews. Voice consistency does not authorize cloning a person or imply a cloning capability.

Produce sentence-level files or the project's established equivalent with verified sentence boundaries. Include requested spoken labels, branch responses, previews, and fallback lines. Keep breathing and pauses natural at clip boundaries; do not trim consonants or cut tails. Apply consistent pronunciation for character names and setting terms. Supply pronunciation instructions to the tool using its documented controls without allowing markup/instructions to become audible speech.

Check every generated line against its exact script for omissions, substitutions, invented words, punctuation spoken aloud, wrong language, and inconsistent names. A text transcript does not prove the audio says it. For localized narration, validate the actual translated script and intelligibility with appropriate review rather than treating a locale code as linguistic validation.

Only produce the voices/locales in the request. English and two storyteller voices are the original full-release target; Filipino is a later locale unless the brief includes it. Missing clips must stay visible in the coverage record. Do not advertise a voice/language pack as complete on the strength of one preview.

Narration production does not implement voice changes at the next sentence, language changes at scene boundaries, replay, spoken-choice activation, resume, or ducking. Provide clip boundaries and ordering notes for the gameplay owner to implement those behaviors.
