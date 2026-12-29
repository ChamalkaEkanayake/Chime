import Ionicons from '@expo/vector-icons/Ionicons';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { strokeToSvgPath } from '@/components/ImageOverlayLayer';
import { glassWebSubtleBlur, radii, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import type {
  ImageEdits,
  ImageStroke,
  ImageTextSticker,
} from '@/types/chat';
import { bakeImageEditsOnWeb } from '@/utils/bakeImageWeb';

export interface SelectedPhotoDraft {
  uri: string;
  width: number;
  height: number;
}

export interface EditedPhotoPayload {
  imageUri: string;
  imageEdits?: ImageEdits;
  caption: string;
  isHD: boolean;
  isViewOnce: boolean;
}

interface ImageEditorModalProps {
  draft: SelectedPhotoDraft | null;
  onClose: () => void;
  onSend: (payload: EditedPhotoPayload) => Promise<void>;
}

type EditorTool = 'none' | 'crop' | 'draw' | 'text';
type CropPreset = 'original' | '1:1' | '4:3' | '16:9';

const DRAW_COLORS = [
  '#FA7A58',
  '#FFFFFF',
  '#3B211A',
  '#FFD166',
  '#4CD964',
  '#4EA8DE',
] as const;

const STROKE_WIDTHS = [
  { label: 'S', value: 3 },
  { label: 'M', value: 6 },
  { label: 'L', value: 11 },
] as const;

const CROP_PRESETS: { key: CropPreset; label: string; ratio: number | null }[] =
  [
    { key: 'original', label: 'Original', ratio: null },
    { key: '1:1', label: '1:1', ratio: 1 },
    { key: '4:3', label: '4:3', ratio: 4 / 3 },
    { key: '16:9', label: '16:9', ratio: 16 / 9 },
  ];

function computeCenteredCrop(
  imgW: number,
  imgH: number,
  targetRatio: number
): { originX: number; originY: number; width: number; height: number } {
  const currentRatio = imgW / imgH;
  if (Math.abs(currentRatio - targetRatio) < 0.01) {
    return { originX: 0, originY: 0, width: imgW, height: imgH };
  }
  if (currentRatio > targetRatio) {
    const cropW = Math.max(1, Math.round(imgH * targetRatio));
    return {
      originX: Math.max(0, Math.round((imgW - cropW) / 2)),
      originY: 0,
      width: cropW,
      height: imgH,
    };
  }
  const cropH = Math.max(1, Math.round(imgW / targetRatio));
  return {
    originX: 0,
    originY: Math.max(0, Math.round((imgH - cropH) / 2)),
    width: imgW,
    height: cropH,
  };
}

export function ImageEditorModal({
  draft,
  onClose,
  onSend,
}: ImageEditorModalProps) {
  const { colors } = useTheme();

  const [activeTool, setActiveTool] = useState<EditorTool>('none');
  const [cropPreset, setCropPreset] = useState<CropPreset>('original');
  const [rotationDeg, setRotationDeg] = useState(0);

  const [drawColor, setDrawColor] = useState<string>(DRAW_COLORS[0]);
  const [strokeWidth, setStrokeWidth] = useState<number>(6);
  const [strokes, setStrokes] = useState<ImageStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<ImageStroke | null>(null);

  const [texts, setTexts] = useState<ImageTextSticker[]>([]);
  const [textDraft, setTextDraft] = useState('');
  const [textColor, setTextColor] = useState<string>('#FFFFFF');
  const [textBackdrop, setTextBackdrop] = useState(true);

  const [isHD, setIsHD] = useState(false);
  const [isViewOnce, setIsViewOnce] = useState(false);
  const [caption, setCaption] = useState('');
  const [isSending, setIsSending] = useState(false);

  const [frameSize, setFrameSize] = useState({ width: 320, height: 240 });
  const activeStrokeRef = useRef<ImageStroke | null>(null);

  const handleDrawStart = (evt: GestureResponderEvent) => {
    const { width, height } = frameSize;
    if (width <= 0 || height <= 0) return;
    const x = Math.max(0, Math.min(1, evt.nativeEvent.locationX / width));
    const y = Math.max(0, Math.min(1, evt.nativeEvent.locationY / height));
    const next: ImageStroke = {
      points: [{ x, y }],
      color: drawColor,
      width: strokeWidth,
    };
    activeStrokeRef.current = next;
    setActiveStroke(next);
  };

  const handleDrawMove = (evt: GestureResponderEvent) => {
    const current = activeStrokeRef.current;
    const { width, height } = frameSize;
    if (!current || width <= 0 || height <= 0) return;
    const x = Math.max(0, Math.min(1, evt.nativeEvent.locationX / width));
    const y = Math.max(0, Math.min(1, evt.nativeEvent.locationY / height));
    const updated: ImageStroke = {
      ...current,
      points: [...current.points, { x, y }],
    };
    activeStrokeRef.current = updated;
    setActiveStroke(updated);
  };

  const handleDrawEnd = () => {
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    setActiveStroke(null);
    if (finished && finished.points.length > 0) {
      const finalStroke =
        finished.points.length === 1
          ? {
              ...finished,
              points: [
                finished.points[0],
                {
                  x: Math.min(1, finished.points[0].x + 0.002),
                  y: Math.min(1, finished.points[0].y + 0.002),
                },
              ],
            }
          : finished;
      setStrokes((prev) => [...prev, finalStroke]);
    }
  };

  if (!draft) return null;

  const isRotatedQuarter = rotationDeg % 180 !== 0;
  const effectiveW = isRotatedQuarter ? draft.height : draft.width;
  const effectiveH = isRotatedQuarter ? draft.width : draft.height;
  const selectedPresetObj = CROP_PRESETS.find((p) => p.key === cropPreset);
  const displayAspectRatio =
    selectedPresetObj?.ratio ??
    (effectiveW > 0 && effectiveH > 0 ? effectiveW / effectiveH : 4 / 3);

  const handleFrameLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setFrameSize({ width, height });
    }
  };

  const handleAddTextSticker = () => {
    const cleaned = textDraft.trim();
    if (!cleaned) return;
    const offset = (texts.length % 4) * 0.06;
    setTexts((prev) => [
      ...prev,
      {
        id: `txt-${Date.now()}`,
        text: cleaned,
        color: textColor,
        x: 0.5,
        y: Math.min(0.82, 0.42 + offset),
        hasBackdrop: textBackdrop,
      },
    ]);
    setTextDraft('');
    setActiveTool('none');
  };

  const updateStickerPosition = (id: string, nextX: number, nextY: number) => {
    setTexts((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              x: Math.max(0.1, Math.min(0.9, nextX)),
              y: Math.max(0.1, Math.min(0.9, nextY)),
            }
          : item
      )
    );
  };

  const handleSendPhoto = async () => {
    setIsSending(true);
    try {
      let workingUri = draft.uri;
      const needsManipulator =
        rotationDeg !== 0 || cropPreset !== 'original' || !isHD;

      if (needsManipulator) {
        try {
          const ctx = ImageManipulator.manipulate(draft.uri);
          let curW = draft.width;
          let curH = draft.height;

          if (rotationDeg !== 0) {
            ctx.rotate(rotationDeg);
            if (isRotatedQuarter) {
              curW = draft.height;
              curH = draft.width;
            }
          }

          if (selectedPresetObj?.ratio && curW > 0 && curH > 0) {
            const rect = computeCenteredCrop(
              curW,
              curH,
              selectedPresetObj.ratio
            );
            ctx.crop(rect);
            curW = rect.width;
            curH = rect.height;
          }

          if (!isHD && Math.max(curW, curH) > 1280) {
            if (curW >= curH) {
              ctx.resize({ width: 1280 });
            } else {
              ctx.resize({ height: 1280 });
            }
          }

          const rendered = await ctx.renderAsync();
          const saved = await rendered.saveAsync({
            compress: isHD ? 0.95 : 0.72,
            format: SaveFormat.JPEG,
          });
          workingUri = saved.uri;
        } catch {
          // Keep original URI if manipulator fails on an unsupported source
        }
      }

      const edits: ImageEdits = { strokes, texts };
      const hasOverlays = strokes.length > 0 || texts.length > 0;
      let finalImageEdits: ImageEdits | undefined = hasOverlays
        ? edits
        : undefined;

      if (hasOverlays && Platform.OS === 'web') {
        const baked = await bakeImageEditsOnWeb(workingUri, edits, isHD);
        if (baked) {
          workingUri = baked;
          finalImageEdits = undefined;
        }
      }

      await onSend({
        imageUri: workingUri,
        imageEdits: finalImageEdits,
        caption: caption.trim(),
        isHD,
        isViewOnce,
      });
      onClose();
    } finally {
      setIsSending(false);
    }
  };

  const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;

  return (
    <Modal
      visible={Boolean(draft)}
      transparent={false}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.screen}>
        {/* Top Toolbar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [
              styles.toolBtn,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>

          <View style={styles.topRightTools}>
            {/* HD Toggle */}
            <Pressable
              onPress={() => setIsHD((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel="Toggle HD quality"
              style={[
                styles.hdBtn,
                {
                  backgroundColor: isHD
                    ? colors.primary
                    : 'rgba(255, 255, 255, 0.14)',
                  borderColor: isHD
                    ? colors.peachStart
                    : 'rgba(255, 255, 255, 0.25)',
                },
              ]}
            >
              <Text style={styles.hdText}>HD</Text>
            </Pressable>

            {/* Crop Tool */}
            <Pressable
              onPress={() =>
                setActiveTool((prev) => (prev === 'crop' ? 'none' : 'crop'))
              }
              accessibilityRole="button"
              accessibilityLabel="Crop image"
              style={[
                styles.toolBtn,
                activeTool === 'crop' && { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons name="crop-outline" size={20} color="#FFFFFF" />
            </Pressable>

            {/* Draw Pencil Tool */}
            <Pressable
              onPress={() =>
                setActiveTool((prev) => (prev === 'draw' ? 'none' : 'draw'))
              }
              accessibilityRole="button"
              accessibilityLabel="Draw on image"
              style={[
                styles.toolBtn,
                activeTool === 'draw' && { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons name="pencil-outline" size={20} color="#FFFFFF" />
            </Pressable>

            {/* Add Text Tool */}
            <Pressable
              onPress={() =>
                setActiveTool((prev) => (prev === 'text' ? 'none' : 'text'))
              }
              accessibilityRole="button"
              accessibilityLabel="Add text to image"
              style={[
                styles.toolBtn,
                activeTool === 'text' && { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons name="text-outline" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Sub-Toolbar for Active Tool */}
        {activeTool === 'crop' && (
          <View style={styles.subBar}>
            <View style={styles.subRow}>
              {CROP_PRESETS.map((preset) => {
                const selected = cropPreset === preset.key;
                return (
                  <Pressable
                    key={preset.key}
                    onPress={() => setCropPreset(preset.key)}
                    style={[
                      styles.subChip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : 'rgba(255,255,255,0.12)',
                      },
                    ]}
                  >
                    <Text style={styles.subChipText}>{preset.label}</Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => setRotationDeg((prev) => (prev + 90) % 360)}
                style={[
                  styles.subChip,
                  { backgroundColor: 'rgba(255,255,255,0.12)' },
                ]}
              >
                <Ionicons name="refresh-outline" size={14} color="#FFFFFF" />
                <Text style={styles.subChipText}>Rotate</Text>
              </Pressable>
            </View>
          </View>
        )}

        {activeTool === 'draw' && (
          <View style={styles.subBar}>
            <View style={styles.subRow}>
              {DRAW_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setDrawColor(c)}
                  style={[
                    styles.colorDot,
                    {
                      backgroundColor: c,
                      borderColor: drawColor === c ? '#FFFFFF' : 'transparent',
                      transform: [{ scale: drawColor === c ? 1.15 : 1 }],
                    },
                  ]}
                />
              ))}
              <View style={styles.subDivider} />
              {STROKE_WIDTHS.map((sw) => (
                <Pressable
                  key={sw.label}
                  onPress={() => setStrokeWidth(sw.value)}
                  style={[
                    styles.sizeChip,
                    {
                      backgroundColor:
                        strokeWidth === sw.value
                          ? colors.primary
                          : 'rgba(255,255,255,0.12)',
                    },
                  ]}
                >
                  <Text style={styles.subChipText}>{sw.label}</Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() => setStrokes((prev) => prev.slice(0, -1))}
                disabled={strokes.length === 0}
                style={[
                  styles.sizeChip,
                  {
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    opacity: strokes.length === 0 ? 0.4 : 1,
                  },
                ]}
              >
                <Ionicons name="arrow-undo-outline" size={15} color="#FFFFFF" />
              </Pressable>
              <Pressable
                onPress={() => setStrokes([])}
                disabled={strokes.length === 0}
                style={[
                  styles.sizeChip,
                  {
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    opacity: strokes.length === 0 ? 0.4 : 1,
                  },
                ]}
              >
                <Ionicons name="trash-outline" size={15} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        )}

        {activeTool === 'text' && (
          <View style={styles.subBar}>
            <View style={styles.textToolRow}>
              <TextInput
                value={textDraft}
                onChangeText={setTextDraft}
                placeholder="Type text to place on photo..."
                placeholderTextColor="rgba(255,255,255,0.55)"
                autoFocus
                onSubmitEditing={handleAddTextSticker}
                style={styles.textStickerInput}
              />
              <Pressable
                onPress={() => setTextBackdrop((prev) => !prev)}
                style={[
                  styles.sizeChip,
                  {
                    backgroundColor: textBackdrop
                      ? colors.primary
                      : 'rgba(255,255,255,0.15)',
                  },
                ]}
              >
                <Text style={styles.subChipText}>Bg</Text>
              </Pressable>
              <Pressable
                onPress={handleAddTextSticker}
                disabled={!textDraft.trim()}
                style={[
                  styles.addTextBtn,
                  {
                    backgroundColor: colors.primary,
                    opacity: !textDraft.trim() ? 0.5 : 1,
                  },
                ]}
              >
                <Text style={styles.subChipText}>Add</Text>
              </Pressable>
            </View>
            <View style={styles.subRow}>
              {DRAW_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setTextColor(c)}
                  style={[
                    styles.colorDot,
                    {
                      backgroundColor: c,
                      borderColor: textColor === c ? '#FFFFFF' : 'transparent',
                    },
                  ]}
                />
              ))}
              <Text style={styles.dragHint}>
                Tip: Drag added text on the photo to move it
              </Text>
            </View>
          </View>
        )}

        {/* Photo Canvas Area */}
        <View style={styles.canvasStage}>
          <View
            onLayout={handleFrameLayout}
            onStartShouldSetResponder={() => activeTool === 'draw'}
            onMoveShouldSetResponder={() => activeTool === 'draw'}
            onResponderGrant={handleDrawStart}
            onResponderMove={handleDrawMove}
            onResponderRelease={handleDrawEnd}
            style={[
              styles.canvasFrame,
              {
                aspectRatio: displayAspectRatio,
              },
            ]}
          >
            <View pointerEvents="none" style={styles.canvasImage}>
              <Image
                source={{ uri: draft.uri }}
                resizeMode="cover"
                style={[
                  styles.canvasImage,
                  rotationDeg !== 0 && {
                    transform: [{ rotate: `${rotationDeg}deg` }],
                  },
                ]}
              />
            </View>

            {/* Crop Frame Visual Corners */}
            {activeTool === 'crop' && (
              <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, styles.cropGrid]}
              >
                <View style={styles.cropBorder} />
              </View>
            )}

            {/* SVG Strokes */}
            {allStrokes.length > 0 && (
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <Svg
                  width={frameSize.width}
                  height={frameSize.height}
                  style={StyleSheet.absoluteFill}
                >
                  {allStrokes.map((stroke, idx) => (
                    <Path
                      key={idx}
                      d={strokeToSvgPath(
                        stroke,
                        frameSize.width,
                        frameSize.height
                      )}
                      stroke={stroke.color}
                      strokeWidth={Math.max(
                        2,
                        stroke.width * (frameSize.width / 320)
                      )}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  ))}
                </Svg>
              </View>
            )}

            {/* Draggable Text Stickers */}
            {texts.map((sticker) => (
              <DraggableTextSticker
                key={sticker.id}
                sticker={sticker}
                frameWidth={frameSize.width}
                frameHeight={frameSize.height}
                disabled={activeTool === 'draw'}
                onMove={(nextX, nextY) =>
                  updateStickerPosition(sticker.id, nextX, nextY)
                }
                onRemove={() =>
                  setTexts((prev) => prev.filter((t) => t.id !== sticker.id))
                }
              />
            ))}
          </View>
        </View>

        {/* Info Banner for View Once / HD */}
        {(isViewOnce || isHD) && (
          <View style={styles.modeBanner}>
            {isHD && (
              <View
                style={[
                  styles.modePill,
                  { backgroundColor: 'rgba(250, 122, 88, 0.24)' },
                ]}
              >
                <Text style={styles.modePillText}>HD Quality enabled</Text>
              </View>
            )}
            {isViewOnce && (
              <View
                style={[
                  styles.modePill,
                  { backgroundColor: 'rgba(246, 186, 123, 0.24)' },
                ]}
              >
                <Text style={styles.modePillText}>
                  View Once • Opens 1 time only
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Bottom Caption + View Once + Send */}
        <View style={styles.bottomBar}>
          <Pressable
            onPress={() => setIsViewOnce((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel="Toggle one-time photo"
            style={[
              styles.viewOnceBtn,
              {
                backgroundColor: isViewOnce
                  ? colors.primary
                  : 'rgba(255, 255, 255, 0.14)',
                borderColor: isViewOnce
                  ? colors.peachStart
                  : 'rgba(255, 255, 255, 0.35)',
              },
            ]}
          >
            <Text style={styles.viewOnceDigit}>1</Text>
          </Pressable>

          <View style={styles.captionShell}>
            <TextInput
              value={caption}
              onChangeText={setCaption}
              placeholder="Add a caption..."
              placeholderTextColor="rgba(255, 255, 255, 0.55)"
              maxLength={300}
              style={styles.captionInput}
            />
          </View>

          <Pressable
            onPress={() => void handleSendPhoto()}
            disabled={isSending}
            accessibilityRole="button"
            accessibilityLabel="Send photo"
            style={({ pressed }) => ({
              opacity: isSending || pressed ? 0.8 : 1,
            })}
          >
            <LinearGradient
              colors={[colors.peachStart, colors.peachEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.sendBtn}
            >
              {isSending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="send" size={18} color="#FFFFFF" />
              )}
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

interface DraggableTextStickerProps {
  sticker: ImageTextSticker;
  frameWidth: number;
  frameHeight: number;
  disabled: boolean;
  onMove: (nextX: number, nextY: number) => void;
  onRemove: () => void;
}

function DraggableTextSticker({
  sticker,
  frameWidth,
  frameHeight,
  disabled,
  onMove,
  onRemove,
}: DraggableTextStickerProps) {
  const dragOriginRef = useRef<{
    pageX: number;
    pageY: number;
    startX: number;
    startY: number;
  } | null>(null);

  return (
    <View
      pointerEvents={disabled ? 'none' : 'auto'}
      onStartShouldSetResponder={() => !disabled}
      onMoveShouldSetResponder={() => !disabled}
      onResponderGrant={(evt) => {
        dragOriginRef.current = {
          pageX: evt.nativeEvent.pageX,
          pageY: evt.nativeEvent.pageY,
          startX: sticker.x,
          startY: sticker.y,
        };
      }}
      onResponderMove={(evt) => {
        const origin = dragOriginRef.current;
        if (!origin || frameWidth <= 0 || frameHeight <= 0) return;
        const dx = evt.nativeEvent.pageX - origin.pageX;
        const dy = evt.nativeEvent.pageY - origin.pageY;
        onMove(origin.startX + dx / frameWidth, origin.startY + dy / frameHeight);
      }}
      onResponderRelease={() => {
        dragOriginRef.current = null;
      }}
      style={[
        styles.draggableSticker,
        {
          left: sticker.x * frameWidth,
          top: sticker.y * frameHeight,
        },
      ]}
    >
      <View
        style={[
          styles.stickerBubble,
          sticker.hasBackdrop && styles.stickerBubbleBg,
        ]}
      >
        <Text style={[styles.stickerLabel, { color: sticker.color }]}>
          {sticker.text}
        </Text>
        <Pressable
          onPress={onRemove}
          hitSlop={6}
          style={styles.stickerClose}
        >
          <Ionicons name="close-circle" size={16} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#120E0D',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 52 : spacing.lg,
    paddingBottom: spacing.md,
  },
  topRightTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  toolBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    ...(glassWebSubtleBlur ?? {}),
  },
  hdBtn: {
    height: 34,
    paddingHorizontal: 11,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...(glassWebSubtleBlur ?? {}),
  },
  hdText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  subBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  subChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    ...(glassWebSubtleBlur ?? {}),
  },
  sizeChip: {
    minWidth: 32,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    ...(glassWebSubtleBlur ?? {}),
  },
  subChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  subDivider: {
    width: 1,
    height: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: radii.full,
    borderWidth: 2,
  },
  textToolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  textStickerInput: {
    flex: 1,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: spacing.md,
    color: '#FFFFFF',
    fontSize: 14,
    outlineStyle: 'none',
  } as object,
  addTextBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHint: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 11,
    marginLeft: 4,
  },
  canvasStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  canvasFrame: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '100%',
    borderRadius: radii.lg,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#1E1816',
  },
  canvasImage: {
    width: '100%',
    height: '100%',
  },
  cropGrid: {
    padding: 4,
  },
  cropBorder: {
    flex: 1,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    borderStyle: 'dashed',
    borderRadius: radii.md,
  },
  draggableSticker: {
    position: 'absolute',
    transform: [{ translateX: -65 }, { translateY: -18 }],
  },
  stickerBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.md,
  },
  stickerBubbleBg: {
    backgroundColor: 'rgba(20, 16, 15, 0.72)',
  },
  stickerLabel: {
    fontSize: 17,
    fontWeight: '800',
  },
  stickerClose: {
    marginLeft: 2,
  },
  modeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.xs,
  },
  modePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  modePillText: {
    color: '#FFF4ED',
    fontSize: 11,
    fontWeight: '700',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 30 : spacing.lg,
  },
  viewOnceBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewOnceDigit: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  captionShell: {
    flex: 1,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    ...(glassWebSubtleBlur ?? {}),
  },
  captionInput: {
    color: '#FFFFFF',
    fontSize: 15,
    outlineStyle: 'none',
  } as object,
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
