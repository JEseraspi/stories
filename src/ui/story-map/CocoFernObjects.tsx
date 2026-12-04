import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { inkPaint } from '@/ui/art/inkPilot';
import { typography } from '@/ui/typography';

import { MapPressable } from './MapPressable';

// Bounds measured in the 800 × 450 reference view of the riverbank illustration.
const objects = [
  { name: 'Lantern', x: 148, y: 70, width: 58, height: 90 },
  { name: 'Bridge', x: 541, y: 115, width: 237, height: 73 },
  { name: 'Sun', x: 324, y: 103, width: 91, height: 69 },
  { name: 'Pebble', x: 323, y: 335, width: 128, height: 60 },
] as const;

export function CocoFernObjects({ width }: { width: number }) {
  const [selected, setSelected] = useState<string | null>(null);
  const scale = width / 800;
  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    {objects.map(object => {
      const w = Math.max(44, object.width * scale);
      const h = Math.max(44, object.height * scale);
      const left = Math.max(0, Math.min(width - w, (object.x + object.width / 2) * scale - w / 2));
      const top = Math.max(0, Math.min(450 * scale - h, (object.y + object.height / 2) * scale - h / 2));
      return <MapPressable key={object.name} label={object.name} selected={selected === object.name}
        keyboardFocusOnly layoutRevision={String(width)} onPress={() => setSelected(object.name)}
        style={[styles.object, { left, top, width: w, height: h }, selected === object.name && styles.selected]}>
        {null}
      </MapPressable>;
    })}
    {selected && <View pointerEvents="none" style={styles.caption}>
      <Text accessibilityLiveRegion="polite" style={styles.label}>{selected}</Text>
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  object: { position: 'absolute', minWidth: 0, minHeight: 0, borderRadius: 14 },
  selected: { borderColor: inkPaint.indigo, borderStyle: 'dashed' },
  caption: { position: 'absolute', top: 3, alignSelf: 'center', paddingHorizontal: 8,
    borderRadius: 8, backgroundColor: inkPaint.paper },
  label: { ...typography.label, color: inkPaint.pencil, fontSize: 15 },
});
