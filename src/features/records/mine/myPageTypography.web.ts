import { FontDisplay, loadAsync } from 'expo-font';
import type { TextStyle } from 'react-native';

const family = 'Pretendard';
export const myPageMedium: TextStyle = { fontFamily: family, fontWeight: '500' };
export const myPageBold: TextStyle = { fontFamily: family, fontWeight: '700' };

export function useMyPageFonts() { return true; }

void loadAsync([{
  fontFamily: family,
  fontDefinitions: [
    { path: require('./assets/Pretendard-Medium.woff2'), weight: '400 500', display: FontDisplay.SWAP },
    { path: require('./assets/Pretendard-Bold.woff2'), weight: 700, display: FontDisplay.SWAP },
  ],
}]).catch(() => {
  // A missing web font still leaves the platform's readable Korean fallback available.
});
