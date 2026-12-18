import { Easing } from "react-native-reanimated";

export const motion = {
  stateChange: {
    duration: 100,
    delay: 0,
    easing: Easing.out(Easing.ease),
  },
  surfaceEnter: {
    duration: 250,
    delay: 0,
    easing: Easing.bezier(0.2, 0, 0, 1),
  },
  surfaceExit: {
    duration: 150,
    delay: 0,
    easing: Easing.bezier(0.3, 0, 1, 1),
  },
} as const;
