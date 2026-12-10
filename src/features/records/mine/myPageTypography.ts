import { useFonts } from 'expo-font';
import type { TextStyle } from 'react-native';

export const myPageMedium: TextStyle = { fontFamily: 'Pretendard-Medium', fontWeight: 'normal' };
export const myPageBold: TextStyle = { fontFamily: 'Pretendard-Bold', fontWeight: 'normal' };

const fonts = {
  'Pretendard-Medium': require('./assets/Pretendard-Medium.otf'),
  'Pretendard-Bold': require('./assets/Pretendard-Bold.otf'),
};

export function useMyPageFonts() {
  const [loaded, error] = useFonts(fonts);
  return loaded || Boolean(error);
}
