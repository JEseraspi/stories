export type PlatePoint = readonly [number, number];
type Ripple = { x: number; y: number; width: number };
type Pool = { id: string; outline: readonly PlatePoint[]; ripples: readonly Ripple[] };
type Fall = { id: string; outline: readonly PlatePoint[]; path: string; phase: number };
type WaterComposition = { pools: readonly Pool[]; falls: readonly Fall[] };

export function waterOutlinePath(points: readonly PlatePoint[]) {
  return `M${points.map(point => point.join(' ')).join(' L')} Z`;
}

/** Conservative interiors traced against the actual plates. Each pool and fall
 * clips independently, after animation transforms. No effect bridges a rock shelf. */
export const homeWater = {
  pools: [
    { id: 'bridge-pool', outline: [[365, 548], [510, 548], [527, 561], [523, 578], [457, 586], [400, 578], [369, 566]],
      ripples: [{ x: 382, y: 551, width: 115 }, { x: 407, y: 567, width: 100 }] },
    { id: 'middle-pool', outline: [[574, 770], [679, 772], [725, 765], [803, 770], [877, 769], [966, 776], [1019, 791], [970, 810], [830, 815], [725, 806], [628, 792], [574, 788]],
      ripples: [{ x: 610, y: 775, width: 180 }, { x: 775, y: 790, width: 180 }] },
    { id: 'lower-pool', outline: [[823, 810], [1021, 807], [1110, 819], [1114, 847], [1047, 864], [948, 858], [867, 842], [823, 838]],
      ripples: [{ x: 850, y: 817, width: 180 }, { x: 933, y: 840, width: 150 }] },
  ],
  falls: [
    { id: 'castle-left', outline: [[618, 430], [631, 428], [620, 450], [619, 472], [609, 492], [596, 496], [606, 470], [608, 450]],
      path: 'M624 433 C611 453 618 474 602 490', phase: 0.1 },
    { id: 'castle-right', outline: [[750, 436], [764, 434], [756, 460], [756, 486], [746, 507], [735, 512], [744, 484], [744, 460]],
      path: 'M757 440 C745 463 755 487 741 505', phase: 0.55 },
    { id: 'main-left', outline: [[591, 687], [602, 687], [600, 704], [595, 717], [588, 719], [584, 716], [591, 700]],
      path: 'M597 691 C597 701 590 709 591 715', phase: 0.25 },
    { id: 'main-right', outline: [[705, 687], [711, 686], [719, 700], [718, 716], [711, 724], [704, 722], [706, 707]],
      path: 'M706 688 C711 698 713 711 707 720', phase: 0.75 },
  ],
} as const satisfies WaterComposition;
