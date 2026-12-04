import { View } from 'react-native';

/**
 * The app's one decorative mark: a thin map crosshair. It replaces the
 * coloured icon tiles that used to sit next to every heading.
 */
export function Crosshair({
  size = 20,
  color,
  opacity = 0.55,
}: {
  size?: number;
  color: string;
  opacity?: number;
}) {
  const center = size / 2;

  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          left: center,
          top: 0,
          bottom: 0,
          width: 1,
          backgroundColor: color,
          opacity,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: center,
          left: 0,
          right: 0,
          height: 1,
          backgroundColor: color,
          opacity,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: center - size * 0.22,
          top: center - size * 0.22,
          width: size * 0.44,
          height: size * 0.44,
          borderRadius: size,
          borderWidth: 1,
          borderColor: color,
          opacity,
        }}
      />
    </View>
  );
}
