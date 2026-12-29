import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { radii } from '@/constants/theme';
import type { ImageEdits, ImageStroke } from '@/types/chat';

interface ImageOverlayLayerProps {
  edits?: ImageEdits;
  width: number;
  height: number;
}

export function strokeToSvgPath(
  stroke: ImageStroke,
  width: number,
  height: number
): string {
  if (stroke.points.length === 0) return '';
  return stroke.points
    .map((pt, idx) => {
      const cmd = idx === 0 ? 'M' : 'L';
      return `${cmd} ${(pt.x * width).toFixed(1)} ${(pt.y * height).toFixed(1)}`;
    })
    .join(' ');
}

export function ImageOverlayLayer({
  edits,
  width,
  height,
}: ImageOverlayLayerProps) {
  if (!edits || width <= 0 || height <= 0) return null;

  const scaleFactor = width / 320;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {edits.strokes.length > 0 && (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {edits.strokes.map((stroke, idx) => (
            <Path
              key={idx}
              d={strokeToSvgPath(stroke, width, height)}
              stroke={stroke.color}
              strokeWidth={Math.max(1.5, stroke.width * scaleFactor)}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
        </Svg>
      )}

      {edits.texts.map((sticker) => (
        <View
          key={sticker.id}
          style={[
            styles.stickerWrap,
            {
              left: sticker.x * width,
              top: sticker.y * height,
            },
          ]}
        >
          <View
            style={[
              styles.stickerPill,
              sticker.hasBackdrop && styles.stickerBackdrop,
            ]}
          >
            <Text
              style={[
                styles.stickerText,
                {
                  color: sticker.color,
                  fontSize: Math.max(12, Math.round(18 * scaleFactor)),
                },
              ]}
            >
              {sticker.text}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stickerWrap: {
    position: 'absolute',
    transform: [{ translateX: -60 }, { translateY: -16 }],
    minWidth: 120,
    alignItems: 'center',
  },
  stickerPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.md,
  },
  stickerBackdrop: {
    backgroundColor: 'rgba(20, 16, 15, 0.72)',
  },
  stickerText: {
    fontWeight: '800',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
