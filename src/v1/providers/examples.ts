import { catalog } from "./index.ts";
const primaryLabels = new Map([
  ["applemusic", "an album"],
  ["applepodcasts", "a show"],
  ["instagram", "a post"],
  ["maps", "a map"],
  ["note", "an article"],
  ["spotify", "a track"],
  ["youtube", "a video"],
]);
export const samples = [
  ...catalog.map((item) => ({
    id: item.id,
    provider: item.id,
    label: primaryLabels.get(item.id) ?? "an example",
    url: item.example,
  })),
  {
    id: "applemusic-song",
    provider: "applemusic",
    label: "a track",
    url: "https://music.apple.com/us/album/here-comes-the-sun/1441164426?i=1441164589",
  },
  {
    id: "applepodcasts-episode",
    provider: "applepodcasts",
    label: "an episode",
    url: "https://podcasts.apple.com/jp/podcast/ゆる言語学ラジオ/id1550243290?i=1000557221961",
  },
  {
    id: "instagram-reel",
    provider: "instagram",
    label: "a reel",
    url: "https://www.instagram.com/reel/DeTUk4sDSp-/",
  },
  {
    id: "maps-pin",
    provider: "maps",
    label: "a pin",
    url: "https://www.google.com/maps/search/?api=1&query=35.65858,139.74543",
  },
  {
    id: "maps-hybrid",
    provider: "maps",
    label: "satellite view",
    url: "https://www.google.com/maps/@?api=1&map_action=map&center=35.65858,139.74543&zoom=15&basemap=satellite",
  },
  {
    id: "maps-place",
    provider: "maps",
    label: "a place",
    url: "https://www.google.com/maps?cid=5195627782660688349",
  },
  {
    id: "note-long-title",
    provider: "note",
    label: "a long title",
    url: "https://note.com/info/n/n21addb6bfbce",
  },
  {
    id: "note-short-title",
    provider: "note",
    label: "a short title",
    url: "https://note.com/8maki/n/n387ea6eb973c",
  },
  {
    id: "spotify-album",
    provider: "spotify",
    label: "an album",
    url: "https://open.spotify.com/album/1ATL5GLyefJaxhQzSPVrLX",
  },
  {
    id: "spotify-episode",
    provider: "spotify",
    label: "an episode",
    url: "https://open.spotify.com/episode/4SIKOVzMKAFXvvofeFlM7y",
  },
  {
    id: "spotify-playlist",
    provider: "spotify",
    label: "a playlist",
    url: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
  },
  {
    id: "spotify-show",
    provider: "spotify",
    label: "a show",
    url: "https://open.spotify.com/show/1VXcH8QHkjRcTCEd88U3ti",
  },
  {
    id: "youtube-playlist",
    provider: "youtube",
    label: "a playlist",
    url: "https://www.youtube.com/playlist?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs",
  },
];
