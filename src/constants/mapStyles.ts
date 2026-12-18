// Muted Fieldbook M3 map styles inspired by the Pacific Northwest terrain map in Stitch.
export const LIGHT_MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#eef1eb" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#56423C" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#FCF9F4" }] },
  {
    featureType: "administrative.land_parcel",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#dce6dc" }],
  },
  {
    featureType: "poi.business",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#c4dbca" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#FCF9F4" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#f3decb" }],
  },
  {
    featureType: "transit",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#9dc2d3" }],
  },
];

export const DARK_MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#181a16" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#A48B84" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#131411" }] },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#1d261f" }],
  },
  {
    featureType: "poi.business",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#1c2c21" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#272723" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#3d2f28" }],
  },
  {
    featureType: "transit",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#163340" }],
  },
];
