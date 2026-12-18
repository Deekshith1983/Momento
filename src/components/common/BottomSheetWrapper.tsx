import React, { forwardRef, ReactNode, useMemo } from "react";

import BottomSheet, { type BottomSheetProps } from "@gorhom/bottom-sheet";

import { RADIUS, SHADOWS } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

type BottomSheetWrapperProps = Omit<
  BottomSheetProps,
  "snapPoints" | "backgroundStyle" | "handleIndicatorStyle"
> & {
  snapPoints?: Array<string | number>;
  children: ReactNode;
};

const BottomSheetWrapper = forwardRef<BottomSheet, BottomSheetWrapperProps>(
  function BottomSheetWrapper(
    { snapPoints = ["18%", "48%", "86%"], children, ...props },
    ref,
  ) {
    const { theme } = useTheme();
    const memoizedSnapPoints = useMemo(() => snapPoints, [snapPoints]);

    return (
      <BottomSheet
        ref={ref}
        snapPoints={memoizedSnapPoints}
        enableDynamicSizing={false}
        backgroundStyle={{
          backgroundColor: theme.surfaceContainerLow,
          borderTopLeftRadius: RADIUS.xl,
          borderTopRightRadius: RADIUS.xl,
          ...SHADOWS.floating,
        }}
        handleIndicatorStyle={{
          backgroundColor: theme.outline,
          width: 40,
          height: 4,
        }}
        {...props}
      >
        {children}
      </BottomSheet>
    );
  },
);

export default BottomSheetWrapper;
