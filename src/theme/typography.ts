export const tabularNums = {
  fontVariant: ["tabular-nums"] as ("tabular-nums")[],
};

export const typography = {
  priceHero: {
    fontSize: 26,
    lineHeight: 30,
    fontWeight: "800" as const,
    letterSpacing: -0.5,
    ...tabularNums,
  },
  priceCard: {
    fontSize: 21,
    lineHeight: 25,
    fontWeight: "800" as const,
    letterSpacing: -0.4,
    ...tabularNums,
  },
  sizeHeadline: {
    fontSize: 19,
    lineHeight: 23,
    fontWeight: "800" as const,
    letterSpacing: -0.3,
    ...tabularNums,
  },
  display: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "700" as const,
    letterSpacing: -0.6,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "700" as const,
    letterSpacing: -0.3,
  },
  specPill: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700" as const,
    letterSpacing: 0.2,
    ...tabularNums,
  },
  bodyMedium: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600" as const,
    letterSpacing: 0,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "400" as const,
    letterSpacing: 0,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500" as const,
    letterSpacing: 0.1,
  },
} as const;
