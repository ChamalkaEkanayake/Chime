import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { SelectedPhotoDraft } from '@/components/ImageEditorModal';
import { glassWebSubtleBlur, radii, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';

interface WebCameraModalProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (draft: SelectedPhotoDraft) => void;
  onFallbackPicker: () => void;
}

export function WebCameraModal({
  visible,
  onClose,
  onCapture,
  onFallbackPicker,
}: WebCameraModalProps) {
  const { colors } = useTheme();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const captureTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [cameras, setCameras] = useState<{ deviceId: string; label: string }[]>(
    []
  );
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [flashOn, setFlashOn] = useState(false);
  const [flashPulseVisible, setFlashPulseVisible] = useState(false);
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applyHardwareTorch = async (
    stream: MediaStream | null,
    enabled: boolean
  ) => {
    const track = stream?.getVideoTracks()?.[0];
    if (!track) return;
    const caps = track.getCapabilities?.() as { torch?: boolean } | undefined;
    if (!caps?.torch || !track.applyConstraints) return;
    try {
      await track.applyConstraints({
        advanced: [{ torch: enabled } as unknown as MediaTrackConstraintSet],
      });
    } catch {
      // Ignore if device denies torch constraint
    }
  };

  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;

    let cancelled = false;

    const refreshDevices = async (activeTrackDeviceId?: string) => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.enumerateDevices
      ) {
        return;
      }
      try {
        const all = await navigator.mediaDevices.enumerateDevices();
        if (cancelled) return;
        const videoDevices = all
          .filter((d) => d.kind === 'videoinput')
          .map((d, index) => ({
            deviceId: d.deviceId,
            label: d.label?.trim() || `Camera ${index + 1}`,
          }));
        setCameras(videoDevices);
        if (activeTrackDeviceId) {
          setSelectedDeviceId((prev) => prev ?? activeTrackDeviceId);
        } else if (videoDevices.length > 0) {
          setSelectedDeviceId((prev) =>
            prev && videoDevices.some((c) => c.deviceId === prev)
              ? prev
              : videoDevices[0].deviceId
          );
        }
      } catch {
        // Ignore device enumeration failures
      }
    };

    const stopCurrentStream = () => {
      if (captureTimerRef.current) {
        clearTimeout(captureTimerRef.current);
        captureTimerRef.current = null;
      }
      setFlashPulseVisible(false);
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };

    const startCamera = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setErrorMsg('Camera access is not available in this browser.');
        return;
      }

      setStarting(true);
      setErrorMsg(null);
      stopCurrentStream();

      const videoConstraints: MediaTrackConstraints = selectedDeviceId
        ? { deviceId: { exact: selectedDeviceId } }
        : { facingMode };

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: videoConstraints,
            audio: false,
          });
        } catch (err) {
          if (selectedDeviceId) {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          } else {
            throw err;
          }
        }
        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
        const activeId = stream.getVideoTracks()[0]?.getSettings().deviceId;
        await refreshDevices(activeId);
      } catch {
        if (!cancelled) {
          setErrorMsg(
            'Unable to access camera. Check browser permission or attach a photo from your device.'
          );
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    };

    void startCamera();

    const handleDeviceChange = () => {
      void refreshDevices();
    };
    navigator.mediaDevices?.addEventListener?.(
      'devicechange',
      handleDeviceChange
    );

    return () => {
      cancelled = true;
      navigator.mediaDevices?.removeEventListener?.(
        'devicechange',
        handleDeviceChange
      );
      stopCurrentStream();
    };
  }, [visible, facingMode, selectedDeviceId]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;
    void applyHardwareTorch(streamRef.current, flashOn);
  }, [visible, flashOn, starting]);

  const handleCycleCamera = () => {
    if (cameras.length > 1) {
      const idx = cameras.findIndex((c) => c.deviceId === selectedDeviceId);
      const next = cameras[(idx + 1) % cameras.length];
      setSelectedDeviceId(next.deviceId);
      return;
    }
    setFacingMode((prev) =>
      prev === 'environment' ? 'user' : 'environment'
    );
  };

  const snapCurrentFrame = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

    setFlashPulseVisible(false);
    void applyHardwareTorch(streamRef.current, false);

    onCapture({
      uri: dataUrl,
      width: canvas.width,
      height: canvas.height,
    });
    onClose();
  };

  const handleCapture = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) return;

    if (flashOn) {
      setFlashPulseVisible(true);
      if (captureTimerRef.current) clearTimeout(captureTimerRef.current);
      captureTimerRef.current = setTimeout(() => {
        captureTimerRef.current = null;
        snapCurrentFrame();
      }, 170);
      return;
    }

    snapCurrentFrame();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.screen}>
        {/* Full-Screen Camera Stage */}
        {errorMsg ? (
          <View style={[StyleSheet.absoluteFill, styles.errorState]}>
            <Ionicons
              name="videocam-off-outline"
              size={44}
              color="rgba(255, 255, 255, 0.72)"
            />
            <Text style={styles.errorText}>{errorMsg}</Text>
            <Pressable
              onPress={() => {
                onClose();
                onFallbackPicker();
              }}
              style={({ pressed }) => [
                styles.fallbackBtn,
                glassWebSubtleBlur,
                { opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Ionicons
                name="folder-open-outline"
                size={16}
                color="#FFFFFF"
              />
              <Text style={styles.fallbackText}>Choose Photo Instead</Text>
            </Pressable>
          </View>
        ) : (
          <View style={StyleSheet.absoluteFill}>
            {Platform.OS === 'web' &&
              React.createElement('video', {
                ref: videoRef,
                autoPlay: true,
                playsInline: true,
                muted: true,
                style: {
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                },
              })}
            {starting && (
              <View style={[StyleSheet.absoluteFill, styles.loadingOverlay]}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            )}
          </View>
        )}

        {/* Screen Flasher Pulse Overlay */}
        {flashPulseVisible && (
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.flashPulseOverlay]}
          />
        )}

        {/* Floating Top Chrome */}
        <View style={styles.topOverlay}>
          <View style={styles.topBar}>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close camera"
              style={({ pressed }) => [
                styles.glassIconBtn,
                glassWebSubtleBlur,
                { opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Ionicons name="close" size={22} color="#FFFFFF" />
            </Pressable>

            {!errorMsg && (
              <Pressable
                onPress={() => setFlashOn((prev) => !prev)}
                accessibilityRole="button"
                accessibilityLabel={flashOn ? 'Turn flash off' : 'Turn flash on'}
                style={({ pressed }) => [
                  styles.flashPill,
                  glassWebSubtleBlur,
                  flashOn && styles.flashPillActive,
                  { opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <Ionicons
                  name={flashOn ? 'flash' : 'flash-off-outline'}
                  size={17}
                  color={flashOn ? '#FFD166' : '#FFFFFF'}
                />
                <Text
                  style={[
                    styles.flashPillText,
                    flashOn && styles.flashPillTextActive,
                  ]}
                >
                  {flashOn ? 'Flash On' : 'Flash Off'}
                </Text>
              </Pressable>
            )}
          </View>

          {!errorMsg && cameras.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.deviceListContent}
            >
              {cameras.map((cam, idx) => {
                const active = cam.deviceId === selectedDeviceId;
                return (
                  <Pressable
                    key={cam.deviceId || `cam-${idx}`}
                    onPress={() => setSelectedDeviceId(cam.deviceId)}
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${cam.label}`}
                    style={({ pressed }) => [
                      styles.devicePill,
                      glassWebSubtleBlur,
                      active && {
                        backgroundColor: 'rgba(250, 122, 88, 0.28)',
                        borderColor: colors.peachStart,
                      },
                      { opacity: pressed ? 0.8 : 1 },
                    ]}
                  >
                    <Ionicons
                      name={active ? 'videocam' : 'videocam-outline'}
                      size={14}
                      color={active ? '#FFE2D4' : 'rgba(255, 255, 255, 0.85)'}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.devicePillText,
                        active && styles.devicePillTextActive,
                      ]}
                    >
                      {cam.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Floating Bottom Shutter Bar */}
        {!errorMsg && (
          <View style={styles.controls}>
            <Pressable
              onPress={handleCycleCamera}
              accessibilityRole="button"
              accessibilityLabel="Switch camera"
              style={({ pressed }) => [
                styles.sideBtn,
                glassWebSubtleBlur,
                { opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <Ionicons
                name="camera-reverse-outline"
                size={22}
                color="#FFFFFF"
              />
            </Pressable>

            <Pressable
              onPress={handleCapture}
              disabled={starting}
              accessibilityRole="button"
              accessibilityLabel="Take photo"
              style={({ pressed }) => ({
                opacity: starting || pressed ? 0.82 : 1,
              })}
            >
              <LinearGradient
                colors={[colors.peachStart, colors.peachEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.shutterOuter}
              >
                <View style={styles.shutterInner} />
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={() => {
                onClose();
                onFallbackPicker();
              }}
              accessibilityRole="button"
              accessibilityLabel="Choose photo from gallery"
              style={({ pressed }) => [
                styles.sideBtn,
                glassWebSubtleBlur,
                { opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <Ionicons name="images-outline" size={21} color="#FFFFFF" />
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000000',
    position: 'relative',
    justifyContent: 'space-between',
  },
  topOverlay: {
    zIndex: 3,
    paddingTop: Platform.OS === 'ios' ? 52 : spacing.lg,
    gap: spacing.sm,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  glassIconBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: 'rgba(18, 14, 13, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: 'rgba(18, 14, 13, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  flashPillActive: {
    backgroundColor: 'rgba(255, 209, 102, 0.22)',
    borderColor: 'rgba(255, 209, 102, 0.65)',
  },
  flashPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  flashPillTextActive: {
    color: '#FFE59E',
  },
  deviceListContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
    alignItems: 'center',
  },
  devicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: 'rgba(18, 14, 13, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    maxWidth: 220,
  },
  devicePillText: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontSize: 12,
    fontWeight: '600',
  },
  devicePillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  loadingOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(12, 9, 8, 0.55)',
  },
  flashPulseOverlay: {
    backgroundColor: 'rgba(255, 249, 240, 0.94)',
    zIndex: 4,
  },
  errorState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  errorText: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  fallbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: 'rgba(250, 122, 88, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(248, 184, 142, 0.55)',
  },
  fallbackText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  controls: {
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 40 : spacing.xl,
    paddingHorizontal: spacing.xl,
    backgroundColor: 'rgba(12, 9, 8, 0.36)',
  },
  sideBtn: {
    width: 46,
    height: 46,
    borderRadius: radii.full,
    backgroundColor: 'rgba(18, 14, 13, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 68,
    height: 68,
    borderRadius: radii.full,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: '100%',
    height: '100%',
    borderRadius: radii.full,
    backgroundColor: '#FFFFFF',
  },
});
