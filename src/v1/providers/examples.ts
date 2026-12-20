import { catalog } from "./index.ts";
const primaryLabels = new Map([
  ["applepodcasts", "番組"],
  ["instagram", "投稿"],
  ["spotify", "曲"],
  ["youtube", "動画"],
]);
export const samples = [
  ...catalog.map((item) => ({
    id: item.id,
    provider: item.id,
    label: primaryLabels.get(item.id) ?? "サンプル",
    url: item.example,
  })),
  {
    id: "applepodcasts-episode",
    provider: "applepodcasts",
    label: "エピソード",
    url: "https://podcasts.apple.com/jp/podcast/ゆる言語学ラジオ/id1550243290?i=1000557221961",
  },
  {
    id: "instagram-reel",
    provider: "instagram",
    label: "リール",
    url: "https://www.instagram.com/reel/DeTUk4sDSp-/",
  },
  {
    id: "spotify-album",
    provider: "spotify",
    label: "アルバム",
    url: "https://open.spotify.com/album/1ATL5GLyefJaxhQzSPVrLX",
  },
  {
    id: "spotify-episode",
    provider: "spotify",
    label: "エピソード",
    url: "https://open.spotify.com/episode/4SIKOVzMKAFXvvofeFlM7y",
  },
  {
    id: "spotify-playlist",
    provider: "spotify",
    label: "プレイリスト",
    url: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
  },
  {
    id: "spotify-show",
    provider: "spotify",
    label: "番組",
    url: "https://open.spotify.com/show/1VXcH8QHkjRcTCEd88U3ti",
  },
  {
    id: "youtube-playlist",
    provider: "youtube",
    label: "再生リスト",
    url: "https://www.youtube.com/playlist?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs",
  },
];
