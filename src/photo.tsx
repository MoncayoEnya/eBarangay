import React, { useState } from 'react';
import { ActionSheetIOS, Alert, Image, Platform, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

// Shrinks the photo and returns a small "data:image/jpeg;base64,..." string.
// It is stored directly on the resident record, so the admin app can show it with no extra storage setup.
export async function compress(uri: string, width: number, quality: number): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri).resize({ width });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64: true });
  return `data:image/jpeg;base64,${out.base64}`;
}

export async function pickPhoto(source: 'camera' | 'library', square: boolean, width: number, quality: number) {
  const perm = source === 'camera'
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Permission needed', `Please allow ${source === 'camera' ? 'camera' : 'photo'} access in your phone settings.`);
    return null;
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: square, aspect: square ? [1, 1] : undefined, quality: 0.8 };
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.[0]) return null;
  return compress(res.assets[0].uri, width, quality);
}

export function PhotoField({ label, value, onChange, round = true, hint }: {
  label: string; value: string; onChange: (v: string) => void; round?: boolean; hint?: string;
}) {
  const [busy, setBusy] = useState(false);
  const run = async (src: 'camera' | 'library') => {
    setBusy(true);
    try {
      const v = await pickPhoto(src, round, round ? 320 : 900, round ? 0.6 : 0.55);
      if (v) onChange(v);
    } catch (e: any) { Alert.alert('Could not use photo', e?.message || 'Please try another photo.'); }
    setBusy(false);
  };
  const choose = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ options: ['Take photo', 'Choose from library', 'Cancel'], cancelButtonIndex: 2 },
        (i) => { if (i === 0) run('camera'); if (i === 1) run('library'); });
    } else {
      Alert.alert(label, undefined, [
        { text: 'Take photo', onPress: () => run('camera') },
        { text: 'Choose from gallery', onPress: () => run('library') },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };
  const size = round ? 96 : undefined;
  return (
    <View style={{ marginBottom: 14, alignItems: round ? 'center' : 'stretch' }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6, alignSelf: 'flex-start' }}>{label}</Text>
      <Pressable onPress={choose} disabled={busy}
        style={{ width: round ? size : '100%', height: round ? size : 150, borderRadius: round ? 48 : 12, overflow: 'hidden',
          backgroundColor: colors.primarySoft, borderWidth: 1.5, borderColor: colors.border, borderStyle: value ? 'solid' : 'dashed',
          alignItems: 'center', justifyContent: 'center' }}>
        {value ? <Image source={{ uri: value }} style={{ width: '100%', height: '100%' }} resizeMode={round ? 'cover' : 'contain'} />
          : <View style={{ alignItems: 'center' }}>
              <Ionicons name={busy ? 'hourglass-outline' : 'camera-outline'} size={28} color={colors.primary} />
              <Text style={{ color: colors.primary, fontSize: 12, marginTop: 2 }}>{busy ? 'Please wait…' : 'Add photo'}</Text>
            </View>}
      </Pressable>
      {!!value && <Text onPress={choose} style={{ color: colors.primary, fontSize: 12, marginTop: 6, fontWeight: '600' }}>Change photo</Text>}
      {!!hint && !value && <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{hint}</Text>}
    </View>
  );
}

// Up to `max` evidence photos, each stored as a small data URL.
export function EvidencePhotos({ value, onChange, max = 3 }: { value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const [busy, setBusy] = useState(false);
  const add = async (src: 'camera' | 'library') => {
    setBusy(true);
    try { const v = await pickPhoto(src, false, 900, 0.5); if (v) onChange([...value, v]); }
    catch (e: any) { Alert.alert('Could not use photo', e?.message || 'Please try another photo.'); }
    setBusy(false);
  };
  const choose = () => Alert.alert('Add photo evidence', undefined, [
    { text: 'Take photo', onPress: () => add('camera') },
    { text: 'Choose from gallery', onPress: () => add('library') },
    { text: 'Cancel', style: 'cancel' },
  ]);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 }}>Photo evidence (optional, up to {max})</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {value.map((u, i) => (
          <View key={i}>
            <Image source={{ uri: u }} style={{ width: 90, height: 90, borderRadius: 10 }} />
            <Pressable onPress={() => onChange(value.filter((_, j) => j !== i))}
              style={{ position: 'absolute', top: -6, right: -6, backgroundColor: colors.danger, borderRadius: 12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={14} color="#fff" />
            </Pressable>
          </View>
        ))}
        {value.length < max && (
          <Pressable onPress={choose} disabled={busy}
            style={{ width: 90, height: 90, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={busy ? 'hourglass-outline' : 'camera-outline'} size={24} color={colors.primary} />
            <Text style={{ fontSize: 11, color: colors.primary }}>{busy ? 'Wait…' : 'Add'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
