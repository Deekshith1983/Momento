// Soft, uncluttered custom map styles inspired by modern social maps.
// Muted roads and hidden commercial POI clutter keep photo bubbles readable.

export const LIGHT_MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#eef2f6" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#5f6c7b" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f8fafc" }] },
  {
    featureType: "administrative.land_parcel",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#e3ebe6" }],
  },
  {
    featureType: "poi.business",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#d7eadc" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#ffffff" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#fde7b8" }],
  },
  {
    featureType: "transit",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#bfe1f9" }],
  },
];

export const DARK_MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#151d2b" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8e9db5" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#111824" }] },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#1b2736" }],
  },
  {
    featureType: "poi.business",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#182b29" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#222d40" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#2d3c56" }],
  },
  {
    featureType: "transit",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0f2744" }],
  },
];
