import { LocateFixed } from 'lucide-react-native';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { mapFlowColors as colors } from '../../theme/tokens';
import { mapMarker } from './recordLayers';

export function MapLocateButton({ label, disabled, locating, onPress, style }: {
  label: string;
  disabled: boolean;
  locating: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy: locating }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, style]}
    >
      <LocateFixed color={colors.text} size={mapMarker.locateIconSize} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: mapMarker.diameter,
    height: mapMarker.diameter,
    borderRadius: mapMarker.diameter / 2,
    borderWidth: mapMarker.outline,
    borderColor: colors.observationOutline,
    backgroundColor: colors.observationMarkerSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
