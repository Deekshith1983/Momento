import React from "react";

import { NativeStackScreenProps } from "@react-navigation/native-stack";

import ScreenContainer from "../../components/common/ScreenContainer";
import AppText from "../../components/common/AppText";
import AppCard from "../../components/common/AppCard";

import { RootStackParamList } from "../../navigation/navigationTypes";

type Props = NativeStackScreenProps<RootStackParamList, "SelectLocation">;

export default function SelectLocationScreen({ route }: Props) {
  const initialLatitude = route.params?.initialLatitude;
  const initialLongitude = route.params?.initialLongitude;

  return (
    <ScreenContainer>
      <AppText variant="title">Select Location</AppText>

      <AppCard>
        <AppText variant="subtitle">Choose a memory location</AppText>

        <AppText color="#697386">
          Manual map selection will be implemented in Phase 6.
        </AppText>

        {initialLatitude !== undefined && initialLongitude !== undefined && (
          <AppText>
            Initial coordinates: {initialLatitude}, {initialLongitude}
          </AppText>
        )}
      </AppCard>
    </ScreenContainer>
  );
}
