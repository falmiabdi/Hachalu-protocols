/**
 * DELIVERY DARK THEME — premium logistics look (Uber/DoorDash style).
 *
 * 70 / 20 / 10:
 *   70% charcoal background, 20% medium-dark surfaces, 10% bold-gold accent.
 * Not pure black — charcoal reads as "premium", not "gaming".
 * Accent is a BOLD GOLD with crisp white-ice text for high clarity.
 */
export const deliveryTheme = {
  // 70% — backgrounds
  backgroundDark: "#121417",
  backgroundGradient: "linear-gradient(180deg, #121417 0%, #181C22 100%)",

  // 20% — surfaces / cards
  surfaceDark: "#1E2329", // selected / elevated card
  cardDark: "#171A1F", // default card
  mapDark: "#161B22", // map / media wells
  borderDark: "#2D3748",

  // 10% — bold gold accent
  gold: "#F5B301",
  goldBright: "#FFCB2D",
  goldSoft: "rgba(245,179,1,0.12)",
  goldGlow: "rgba(245,179,1,0.35)",

  // text — white ice
  textPrimary: "#F7FAFC",
  textSecondary: "#A0AEC0",

  // status
  success: "#22C55E",
  warning: "#F59E0B",
  error: "#EF4444",
};

export default deliveryTheme;
