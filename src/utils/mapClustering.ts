import type { Region } from "react-native-maps";

import type { TimelineMemory } from "../types/memory";

export type MapCluster = {
  id: string;
  coordinate: {
    latitude: number;
    longitude: number;
  };
  memories: TimelineMemory[];
  isCluster: boolean;
};

// Group nearby located memories into grid cells sized relative to current zoom.
export function clusterMemories(
  memories: TimelineMemory[],
  region: Region,
): MapCluster[] {
  if (memories.length === 0) {
    return [];
  }

  const latCellSize = Math.max(region.latitudeDelta * 0.14, 0.0015);
  const lngCellSize = Math.max(region.longitudeDelta * 0.14, 0.0015);

  const buckets = new Map<string, TimelineMemory[]>();

  for (const memory of memories) {
    if (memory.latitude === null || memory.longitude === null) {
      continue;
    }

    const row = Math.floor(memory.latitude / latCellSize);
    const col = Math.floor(memory.longitude / lngCellSize);
    const key = `${row}:${col}`;

    const group = buckets.get(key) ?? [];
    group.push(memory);
    buckets.set(key, group);
  }

  const clusters: MapCluster[] = [];

  for (const [key, group] of buckets.entries()) {
    let latSum = 0;
    let lngSum = 0;

    for (const item of group) {
      latSum += item.latitude as number;
      lngSum += item.longitude as number;
    }

    clusters.push({
      id: group.length === 1 ? group[0].id : `cluster-${key}`,
      coordinate: {
        latitude: latSum / group.length,
        longitude: lngSum / group.length,
      },
      memories: group,
      isCluster: group.length > 1,
    });
  }

  return clusters;
}
