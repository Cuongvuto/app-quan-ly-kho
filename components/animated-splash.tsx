import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  View,
} from "react-native";
import { colors, radius, shadow } from "@/src/theme";

export function AnimatedSplash() {
  const entrance = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const loading = useRef(new Animated.Value(0)).current;
  const bubbles = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {
      // Native splash may already be hidden on web or during fast refresh.
    });

    const entranceAnimation = Animated.spring(entrance, {
      toValue: 1,
      damping: 13,
      stiffness: 95,
      mass: 0.8,
      useNativeDriver: true,
    });
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1200,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    const rotationAnimation = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const loadingAnimation = Animated.loop(
      Animated.timing(loading, {
        toValue: 1,
        duration: 1250,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    );
    const bubbleAnimation = Animated.loop(
      Animated.timing(bubbles, {
        toValue: 1,
        duration: 2800,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    );

    entranceAnimation.start();
    floatAnimation.start();
    pulseAnimation.start();
    rotationAnimation.start();
    loadingAnimation.start();
    bubbleAnimation.start();

    return () => {
      entranceAnimation.stop();
      floatAnimation.stop();
      pulseAnimation.stop();
      rotationAnimation.stop();
      loadingAnimation.stop();
      bubbleAnimation.stop();
    };
  }, [bubbles, entrance, float, loading, pulse, rotation]);

  const logoScale = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1],
  });
  const logoFloat = float.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -6],
  });
  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.97, 1.08],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.48, 0.13],
  });
  const ringRotation = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
  const loadingPosition = loading.interpolate({
    inputRange: [0, 1],
    outputRange: [-72, 182],
  });
  const bubbleLift = bubbles.interpolate({
    inputRange: [0, 1],
    outputRange: [16, -16],
  });
  const bubbleOpacity = bubbles.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.18, 0.58, 0.18],
  });

  return (
    <View style={styles.container}>
      <StatusBar style="dark" backgroundColor={colors.background} />

      <View style={[styles.decorativeCircle, styles.circleTop]} />
      <View style={[styles.decorativeCircle, styles.circleBottom]} />

      <Animated.View
        style={[
          styles.bubble,
          styles.bubbleOne,
          { opacity: bubbleOpacity, transform: [{ translateY: bubbleLift }] },
        ]}
      />
      <Animated.View
        style={[
          styles.bubble,
          styles.bubbleTwo,
          {
            opacity: bubbleOpacity,
            transform: [{ translateY: Animated.multiply(bubbleLift, -0.65) }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.bubble,
          styles.bubbleThree,
          {
            opacity: bubbleOpacity,
            transform: [{ translateY: Animated.multiply(bubbleLift, 0.5) }],
          },
        ]}
      />

      <View style={styles.centerContent}>
        <Animated.View
          style={[
            styles.logoStage,
            {
              opacity: entrance,
              transform: [{ scale: logoScale }, { translateY: logoFloat }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.pulseRing,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.rotatingRing,
              { transform: [{ rotate: ringRotation }] },
            ]}
          />
          <View style={styles.logoFrame}>
            <Image
              source={require("../assets/images/logo.png")}
              style={styles.logo}
              resizeMode="cover"
            />
          </View>
        </Animated.View>

        <View
          style={styles.loadingTrack}
          accessibilityRole="progressbar"
          accessibilityLabel="Đang tải ứng dụng"
        >
          <Animated.View
            style={[
              styles.loadingBar,
              { transform: [{ translateX: loadingPosition }] },
            ]}
          />
        </View>
        <View style={styles.loadingDots}>
          <View style={[styles.loadingDot, styles.loadingDotMuted]} />
          <View style={styles.loadingDot} />
          <View style={[styles.loadingDot, styles.loadingDotMuted]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: colors.background,
  },
  centerContent: {
    alignItems: "center",
    justifyContent: "center",
    transform: [{ translateY: -10 }],
  },
  logoStage: {
    width: 268,
    height: 268,
    alignItems: "center",
    justifyContent: "center",
  },
  logoFrame: {
    width: 214,
    height: 214,
    padding: 5,
    borderRadius: 54,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.96)",
    ...shadow.raised,
  },
  logo: {
    width: "100%",
    height: "100%",
    borderRadius: 48,
  },
  pulseRing: {
    position: "absolute",
    width: 246,
    height: 246,
    borderRadius: radius.pill,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  rotatingRing: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.borderStrong,
  },
  loadingTrack: {
    width: 180,
    height: 6,
    overflow: "hidden",
    borderRadius: radius.pill,
    marginTop: 42,
    backgroundColor: colors.surfaceStrong,
  },
  loadingBar: {
    width: 68,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  loadingDots: {
    flexDirection: "row",
    gap: 5,
    marginTop: 13,
  },
  loadingDot: {
    width: 5,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  loadingDotMuted: {
    opacity: 0.28,
  },
  decorativeCircle: {
    position: "absolute",
    borderRadius: radius.pill,
  },
  circleTop: {
    width: 330,
    height: 330,
    top: -150,
    right: -145,
    backgroundColor: colors.primarySoft,
  },
  circleBottom: {
    width: 285,
    height: 285,
    bottom: -145,
    left: -125,
    backgroundColor: colors.surfaceStrong,
    opacity: 0.72,
  },
  bubble: {
    position: "absolute",
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  bubbleOne: {
    width: 24,
    height: 24,
    top: "22%",
    left: "14%",
  },
  bubbleTwo: {
    width: 13,
    height: 13,
    top: "31%",
    right: "16%",
  },
  bubbleThree: {
    width: 34,
    height: 34,
    bottom: "23%",
    right: "12%",
  },
});
