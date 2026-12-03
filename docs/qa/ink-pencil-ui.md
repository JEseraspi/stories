# Moonlit Tales Ink & Colored Pencil review

The C · Ink & Colored Pencil board attached to the review is the art reference. The source baseline is `review/compact-shelf-actions` at `308c85f30547f3a70162ab39ea90474824868bca`. The board was supplied as an image in the review conversation.

## Artwork

The illustrations under `assets/art/ink` use warm paper, matte indigo, lavender and colored-pencil linework. The opening, Home and dewdrop plates reuse the baseline Ink artwork. The loading screen uses the Home plate. The new art was generated with the board's palette and the existing dewdrop plate as a character reference. Cropping and JPEG export produced the bundled files. The illustrations carry no UI copy or controls.

| Screen or story part | Bundled artwork | Direction |
| --- | --- | --- |
| Settings | `garden-settings.jpg` | Bibi and Bella sit among flowers on the left, with space for the paper controls. |
| Storybooks | `library.jpg`, `reading-fox.jpg` | Pencil-drawn shelf with room for the three book positions. The large shelf fox is cropped from the Home plate. |
| Shelf and preview panels | `covers/*.jpg` | Eleven cover illustrations keyed to the existing catalog asset IDs in `src/content/storyMapAssets.ts`. |
| `daisy-garden` | `daisy-garden.jpg` | Bibi and Bella meet among large daisies. |
| `dewdrop` | `dewdrop.jpg` | The retained Ink plate frames the dewdrop on a leaf. |
| `evening-path` | `evening-path.jpg` | Both friends flank the fork in the garden path. |
| `goodnight-promise` | `goodnight-promise.jpg` | Bibi and Bella say goodnight under the moon. |
| Ending | `ending.jpg` | Bibi rests in the hive while Bella sleeps under a leaf. |

The chapter plates use one illustration per scene. Both outcomes continue to use their existing reaction and narration records. A confirmed choice shows its original picture beside a check mark, including with sound off and reduced motion on. The dewdrop retains its still highlight. A spoken choice preview shows a selected outline and confirmation hint while leaving the saved checkpoint at the prompt.

## Device review

iOS Simulator requires macOS and Xcode. The review environment is Linux. Verify both native landscape rotations, safe areas, the name keyboard and larger system text on a small iPhone and iPad. Verify VoiceOver, native audio routing and silent-switch behavior, and bundled narration plus progress recovery after an offline force quit. Choice recognition by children aged 4–7 needs a separate observed session.
