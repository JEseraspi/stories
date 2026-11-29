/**
 * Flat silhouette adapted from assets/home/fox-idle.png and fox-greeting.png.
 * The Home baby fox's broad ears, cheek tufts, large head, short muzzle, plump
 * body and curled plume are kept as separate, overlapping articulated shapes.
 */
export const loadingFoxInk = '#f8e19e';

export const loadingFoxArtwork = {
  torso: 'M116 126 C127 114 146 111 164 113 C183 111 193 106 208 110 '
    + 'C223 109 236 119 236 134 C234 151 220 160 202 163 '
    + 'C184 171 161 168 142 163 C123 162 112 154 110 142 C108 136 111 130 116 126Z',
  head: 'M194 132 C184 134 174 129 169 122 L160 121 Q157 120 161 117 L164 114 '
    + 'L157 111 Q154 109 158 108 L165 106 C157 96 158 84 166 75 '
    + 'C161 62 151 45 151 33 Q151 29 155 30 C172 32 191 41 202 53 '
    + 'C212 47 225 45 236 49 C239 39 243 28 247 22 Q248 19 251 22 '
    + 'C262 35 269 51 266 66 C277 76 281 90 279 100 '
    + 'C282 104 287 106 291 106 C296 106 298 110 294 113 L284 119 '
    + 'C283 125 278 131 271 134 L274 138 Q275 140 272 139 L265 137 '
    + 'L264 141 Q264 143 261 141 L254 139 '
    + 'C242 147 222 146 209 138 L202 144Z',
  tail: 'M116 44 C102 39 105 24 92 13 C77 0 55 0 38 6 '
    + 'L26 4 L29 11 C17 15 8 25 5 37 L0 39 L5 46 '
    + 'C3 59 10 71 21 78 L20 69 C33 82 53 88 72 82 '
    + 'C91 78 103 62 119 60 C127 56 126 48 116 44Z',
  frontThigh: 'M7 1 C16 -1 22 5 21 14 L18 29 C15 33 8 32 6 27 L4 13 C3 7 4 3 7 1Z',
  hindThigh: 'M9 1 C22 -1 31 8 28 18 C27 22 23 28 20 30 '
    + 'L9 28 C12 22 13 19 10 16 C4 10 4 4 9 1Z',
  paw: 'M5 0 L15 0 L14 14 C17 16 23 16 26 19 C28 22 24 25 20 25 '
    + 'L8 25 C3 25 1 22 2 18Z',
} as const;
