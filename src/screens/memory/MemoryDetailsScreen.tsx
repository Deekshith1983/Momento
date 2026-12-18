import React from "react";

import { NativeStackScreenProps } from "@react-navigation/native-stack";

import ScreenContainer from "../../components/common/ScreenContainer";
import AppText from "../../components/common/AppText";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";

import { RootStackParamList } from "../../navigation/navigationTypes";

type Props = NativeStackScreenProps<RootStackParamList, "MemoryDetails">;

export default function MemoryDetailsScreen({ route, navigation }: Props) {
  const { memoryId } = route.params;

  return (
    <ScreenContainer>
      <AppText variant="title">Memory Details</AppText>

      <AppCard>
        <AppText variant="subtitle">Selected Memory</AppText>

        <AppText color="#697386">Memory ID: {memoryId}</AppText>
      </AppCard>

      <AppButton
        title="Open Edit Screen"
        onPress={() =>
          navigation.navigate("EditMemory", {
            memoryId,
          })
        }
      />

      <AppButton
        title="Select Location"
        variant="outline"
        onPress={() => navigation.navigate("SelectLocation")}
        style={{ marginTop: 12 }}
      />
    </ScreenContainer>
  );
}
