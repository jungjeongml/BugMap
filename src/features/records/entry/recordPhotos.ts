import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { maxPhotoBytes, type PickedPhoto } from './recordDraft';

function supportedType(value: string | undefined): PickedPhoto['mimeType'] | undefined {
  if (value === 'image/jpeg' || value === 'image/png' || value === 'image/webp') return value;
}

async function preparePhoto(asset: ImagePicker.ImagePickerAsset): Promise<PickedPhoto> {
  if (asset.fileSize && asset.fileSize > maxPhotoBytes) throw new Error('사진은 한 장당 10MB까지 첨부할 수 있어요.');
  let uri = asset.uri;
  let mimeType = supportedType(asset.mimeType);
  let byteSize = asset.fileSize ?? asset.file?.size;
  if (!mimeType) {
    uri = (await manipulateAsync(uri, [], { compress: 0.9, format: SaveFormat.JPEG })).uri;
    mimeType = 'image/jpeg';
    byteSize = undefined;
  }
  byteSize ??= Platform.OS === 'web' ? (await (await fetch(uri)).blob()).size : new File(uri).size;
  if (!byteSize || byteSize > maxPhotoBytes) throw new Error('사진은 한 장당 10MB까지 첨부할 수 있어요.');
  return { id: randomUUID(), uri, mimeType, byteSize };
}

export async function pickRecordPhotos(camera: boolean, remaining: number): Promise<PickedPhoto[]> {
  if (remaining < 1) return [];
  if (camera && Platform.OS !== 'web') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('카메라 권한을 허용하거나 사진 첨부를 이용해 주세요.');
  }
  const result = camera
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: remaining });
  if (result.canceled) return [];
  if (result.assets.length > remaining) throw new Error(`사진을 ${remaining}장까지 더 첨부할 수 있어요.`);
  return Promise.all(result.assets.map(preparePhoto));
}
