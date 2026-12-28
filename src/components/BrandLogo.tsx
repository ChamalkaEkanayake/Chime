import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

const chimeLogoSource = require('../../assets/chime-logo.png');

interface BrandLogoProps {
  size?: number;
  borderRadius?: number;
}

export function BrandLogo({ size = 56, borderRadius }: BrandLogoProps) {
  const radius = borderRadius ?? Math.round(size * 0.24);

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: radius,
        },
      ]}
    >
      <Image
        source={chimeLogoSource}
        resizeMode="cover"
        style={{
          width: size,
          height: size,
          transform: [{ scale: 1.12 }],
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
