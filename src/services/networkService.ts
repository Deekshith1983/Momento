import NetInfo, { NetInfoState } from "@react-native-community/netinfo";

export function subscribeToNetworkChanges(
  callback: (isConnected: boolean) => void,
): () => void {
  return NetInfo.addEventListener((state: NetInfoState) => {
    const isConnected =
      state.isConnected === true && state.isInternetReachable !== false;

    callback(isConnected);
  });
}

export async function checkNetworkConnection(): Promise<boolean> {
  const state = await NetInfo.fetch();

  return state.isConnected === true && state.isInternetReachable !== false;
}
