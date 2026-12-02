import type { SVGProps } from "react";

const paths = {
  home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  orders: "M8 3h8l1 3h3v15H4V6h3l1-3ZM8 3v5h8V3M8 12h8M8 16h5",
  customers: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M18 15a4 4 0 0 1 4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM17 3a4 4 0 0 1 0 8",
  inventory: "m3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5M12 12v10M7.5 4.5l9 5",
  product: "M3 8h18l-9 13L3 8Zm0 0 4-5h10l4 5M7 3l5 18 5-18M3 8h18",
  account: "M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2M12 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  chart: "M3 3v18h18M7 16v-5M12 16V7M17 16V4",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  shield: "m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Zm-4 10 3 3 5-6",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  clock: "M12 8v4l3 2M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0Z",
  check: "m8 12 3 3 5-6M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0Z",
  alert: "m12 3 10 18H2L12 3Zm0 6v5M12 17v1",
  truck: "M1 3h14v14H1V3Zm14 5h4l4 4v5h-8M7 17a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM18 17a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  wallet: "M3 6h17v15H3V6Zm0 0V3h14v3M15 12h6v5h-6v-5",
  image: "M3 3h18v18H3V3Zm0 14 6-6 4 4 3-3 5 5M16 7h.01",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  logout: "M9 3H3v18h6M9 12h12m-5-5 5 5-5 5",
} as const;
export type AdminIconName = keyof typeof paths;
export default function AdminIcon({ name, ...props }: SVGProps<SVGSVGElement> & { name: AdminIconName }) {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]} /></svg>;
}
