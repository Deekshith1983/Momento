import React, { forwardRef, ReactNode, useMemo } from "react";

import GorhomBottomSheet, {
  type BottomSheetProps,
} from "@gorhom/bottom-sheet";

import { useTheme } from "../../context/ThemeContext";

type AppBottomSheetProps = Omit<
  BottomSheetProps,
  "snapPoints" | "backgroundStyle" | "handleIndicatorStyle"
> & {
  snapPoints?: Array<string | number>;
  children: ReactNode;
};

const BottomSheet = forwardRef<GorhomBottomSheet, AppBottomSheetProps>(
  function BottomSheet(
    { snapPoints = ["26%", "52%", "85%"], children, ...props },
    ref,
  ) {
    const { colors, isDark, radius, shadows } = useTheme();
    const memoizedSnapPoints = useMemo(() => snapPoints, [snapPoints]);

    return (
      <GorhomBottomSheet
        ref={ref}
        snapPoints={memoizedSnapPoints}
        enableDynamicSizing={false}
        backgroundStyle={{
          backgroundColor: isDark
            ? colors.surfaceContainerLow
            : colors.surfaceContainerLowest,
          borderTopLeftRadius: radius.lg,
          borderTopRightRadius: radius.lg,
          borderTopWidth: 1,
          borderColor: colors.outlineVariant,
          ...shadows.lg,
        }}
        handleIndicatorStyle={{
          backgroundColor: colors.outlineVariant,
          width: 36,
          height: 4,
        }}
        {...props}
      >
        {children}
      </GorhomBottomSheet>
    );
  },
);

export default BottomSheet;
