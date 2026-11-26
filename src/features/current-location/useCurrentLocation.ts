import * as Location from 'expo-location';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import { requestBrowserPosition, requestCurrentPosition } from './currentPosition';

export function useCurrentLocation() {
  const pending = useRef(false);
  const [locating, setLocating] = useState(false);

  async function locate() {
    if (pending.current) return;
    pending.current = true;
    setLocating(true);
    try {
      if (Platform.OS === 'web') return await requestBrowserPosition(navigator.geolocation);
      return await requestCurrentPosition(
        Location.requestForegroundPermissionsAsync,
        () => Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      );
    } finally {
      pending.current = false;
      setLocating(false);
    }
  }

  return { locate, locating };
}
