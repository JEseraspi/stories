# Interactive story acceptance, ages 4–7

Test **every playable story** on the smallest supported iPhone landscape size and on iPad. A title that only opens a text preview is not a playable story and does not pass gameplay acceptance. Keep shipped-source, browser behavior, physical-device behavior, and supervised child observation as separate evidence.

## Common acceptance
- From the shelf, tell a playable story apart from a preview. Start, pause, resume, turn a page, and reach the ending without adult coaching.
- Understand one short spoken prompt and see a recognizable clue or picture without reading. Give time to respond; never require a microphone or fast reaction.
- Find and tap a clear target. With sound off, keep equivalent visible cues and feedback. With larger text or either landscape rotation, keep controls reachable with no overlaps.
- Try an unintended tap. Preserve progress and respond gently; no loss, surprise sound, or repeated forced instructions.
- After a correct tap, distinguish preview from committed feedback. Continue when ready instead of auto-advancing. Reduced motion keeps equivalent static feedback.
- Relaunch offline, resume from a known point, and verify story audio and progress. Run a short guardian-consented, no-coaching playtest separately with both age bands (4–5, 6–7); record where children need help without collecting personal details.

## Story-specific checks
| Story | Tracked availability on the art pilot | First gameplay check |
| --- | --- | --- |
| Bibi & Bella | Playable | Choose wave or buzz with picture cues; share the dewdrop; give goodnight; recover and continue with sound off. |
| Cami Camel | Preview only | Identify the evening star without relying on color alone. |
| Coco & Fern | Preview only | Match the gift or pebble to its recipient with a picture or action cue. |
| Daisy Dolphin | Preview only | Give “what do you hear?” a picture or caption equivalent when muted. |
| Ellie Eagle | Preview only | Tiny flaps or sway have an equivalent seated/tap action, with no precision requirement. |
| Leo & Dad | Preview only | Find the cloth, bin, or empty spot using shape/location, not color or print alone. |
| Mimi Kitten | Preview only | Match rain and door sounds to pictures without sudden loud sounds. |
| Nellie Elephant | Preview only | Follow or replay the leaf/tap/note pattern one step at a time; retry gently. |
| Poppy Pig | Preview only | Count three carrots or ducklings with large individual targets and persistent count cues. |
| Sunny Puppy | Preview only | Help carry the leaf or cross the bridge with a tap alternative and no countdown. |
| The Moon’s Missing Goodnight | Preview only | Pause for a nose wiggle or whisper; always offer a tap alternative and never require a mic. |

Newer private builds have reported activity coverage; confirm that source in a review branch and rerun this checklist before calling those stories verified.

## Art-and-UI comparison loop (each visual change)
1. Use the approved Ink & Colored Pencil concept as the reference: matte indigo linework, warm paper, clear areas for text, and restrained lavender accents.
2. Capture Opening, Home, Settings, and the active story in a running app at compact and tablet landscape sizes. Inspect layout, inputs, focus and invalid states, icons, buttons, and motion with the concept beside them.
3. Find and fix the largest departures. Rerun the same captures, plus the exact interactive task with sound off and with reduced motion. Check larger text and both landscape rotations on devices when available.
4. Record the screenshots, dimensions, automated/browser result, and the native/child checks still needed before calling the change done.
