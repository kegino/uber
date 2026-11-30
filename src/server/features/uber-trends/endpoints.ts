export const GOOGLE_TRENDS_BASE = "https://trends.google.com/trends";

export const GOOGLE_TRENDS_ENDPOINTS = {
  explore: {
    method: "POST|GET",
    path: "/api/explore",
    url: `${GOOGLE_TRENDS_BASE}/api/explore`,
    description: "Resolve keywords/geo/time into widgets and tokens for follow-up widget requests.",
    params: ["hl", "tz", "req"],
  },
  interestOverTime: {
    method: "GET",
    path: "/api/widgetdata/multiline",
    url: `${GOOGLE_TRENDS_BASE}/api/widgetdata/multiline`,
    description: "Interest over time timeline for one or more compared terms.",
    params: ["req", "token", "tz"],
  },
  interestOverTimeMultirange: {
    method: "GET",
    path: "/api/widgetdata/multirange",
    url: `${GOOGLE_TRENDS_BASE}/api/widgetdata/multirange`,
    description: "Interest over time for multirange/comparison queries.",
    params: ["req", "token", "tz"],
  },
  interestByRegion: {
    method: "GET",
    path: "/api/widgetdata/comparedgeo",
    url: `${GOOGLE_TRENDS_BASE}/api/widgetdata/comparedgeo`,
    description: "Interest by subregion/city for compared terms.",
    params: ["req", "token", "tz"],
  },
  relatedQueries: {
    method: "GET",
    path: "/api/widgetdata/relatedsearches",
    url: `${GOOGLE_TRENDS_BASE}/api/widgetdata/relatedsearches`,
    description: "Related top and rising queries for a term.",
    params: ["req", "token", "tz"],
  },
  autocomplete: {
    method: "GET",
    path: "/api/autocomplete/{keyword}",
    url: `${GOOGLE_TRENDS_BASE}/api/autocomplete/{keyword}`,
    description: "Autocomplete keyword/topic suggestions.",
    params: ["hl"],
  },
  dailyTrends: {
    method: "GET",
    path: "/api/dailytrends",
    url: `${GOOGLE_TRENDS_BASE}/api/dailytrends`,
    description: "Daily trending searches by geo.",
    params: ["hl", "tz", "ed", "geo", "ns"],
  },
  realtimeTrends: {
    method: "GET",
    path: "/api/realtimetrends",
    url: `${GOOGLE_TRENDS_BASE}/api/realtimetrends`,
    description: "Realtime trending stories.",
    params: ["hl", "tz", "cat", "fi", "fs", "geo", "ri", "rs", "sort"],
  },
  trendingNow: {
    method: "POST",
    path: "/_/TrendsUi/data/batchexecute?rpcids=i0OFE",
    url: "https://trends.google.com/_/TrendsUi/data/batchexecute",
    description: "Trending now internal batch endpoint (rpcids=i0OFE).",
    params: ["rpcids", "f.req"],
  },
  categoryPicker: {
    method: "GET",
    path: "/api/explore/pickers/category",
    url: `${GOOGLE_TRENDS_BASE}/api/explore/pickers/category`,
    description: "Category picker for explore requests.",
    params: ["hl", "tz"],
  },
  geoPicker: {
    method: "GET",
    path: "/api/explore/pickers/geo",
    url: `${GOOGLE_TRENDS_BASE}/api/explore/pickers/geo`,
    description: "Geo picker for explore requests.",
    params: ["hl", "tz"],
  },
} as const;

export type GoogleTrendsEndpointKey = keyof typeof GOOGLE_TRENDS_ENDPOINTS;
