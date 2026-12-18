import React from "react";

import ScreenContainer from "../../components/common/ScreenContainer";
import AppText from "../../components/common/AppText";
import AppCard from "../../components/common/AppCard";

export default function MapScreen() {
  return (
    <ScreenContainer>
      <AppText variant="title">
        Memory Map
      </AppText>

      <AppText color="#697386">
        Explore your memories geographically.
      </AppText>

      <AppCard>
        <AppText variant="subtitle">
          Your map is coming soon!
        </AppText>

        <AppText color="#697386">
          Your saved locations will appear as
          interactive markers on this map.
        </AppText>
      </AppCard>
    </ScreenContainer>
  );
}