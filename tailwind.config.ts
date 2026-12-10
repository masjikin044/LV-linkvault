import type { Config } from "tailwindcss";

// Warna memakai CSS variable agar tema dark/light (Website Settings) berlaku di seluruh UI.
const v = (n: string) => `rgb(var(--v-${n}) / <alpha-value>)`;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        vault: {
          bg: v("bg"),
          panel: v("panel"),
          card: v("card"),
          raised: v("raised"),
          border: v("border"),
          text: v("text"),
          muted: v("muted"),
          silver: v("silver"),
          "on-silver": v("on-silver"),
          danger: v("danger"),
        },
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      boxShadow: {
        card: "0 1px 0 0 rgb(255 255 255 / 0.03) inset, 0 10px 28px -14px rgb(0 0 0 / 0.7)",
      },
    },
  },
  plugins: [],
};
export default config;
