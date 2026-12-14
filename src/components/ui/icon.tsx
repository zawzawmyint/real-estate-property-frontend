import { cn } from "@/lib/utils";

const paths = {
  globe:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3a16 16 0 0 1 0 18 16 16 0 0 1 0-18Z",
  bed: "M3 18v3M21 18v3M3 18h18V9a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9ZM3 13h18M7 13v-3h4v3M13 13v-3h4v3",
  bath: "M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3ZM3 12h18M6 20v2M18 20v2M6 12V5a2 2 0 0 1 4 0v1M8 6h4",
  area: "M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5M3 3l6 6M15 15l6 6M7 9h2V7M15 17v-2h2",
  camera: "M3 7h4l2-3h6l2 3h4v13H3V7Zm13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  location:
    "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.3 10a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0Z",
  won: "M8 3h8v7a4 4 0 0 1-8 0V3ZM8 5H4v3a4 4 0 0 0 4 4M16 5h4v3a4 4 0 0 1-4 4M12 14v6M8 21h8",
  conversion:
    "m5 19 14-14M8 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  tasks: "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 12l2 2 5-5M8 18h8",
  commissions:
    "M4 6h16v12H4zM4 9a3 3 0 0 0 3-3m10 0a3 3 0 0 0 3 3M4 15a3 3 0 0 1 3 3m10 0a3 3 0 0 1 3-3m-5-3a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  calendar: "M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 18h2",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 8-3 10h18c0-2-3-3-3-10M10 21a2 2 0 0 0 4 0",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2",
  "user-plus":
    "M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2M19 7v6m-3-3h6",
  "chevron-down": "m6 9 6 6 6-6",
  image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  leads: "M4 4h16v16H4zM4 13h4l2 3h4l2-3h4M8 8h8",
  properties:
    "M4 21V7h10v14M14 11h6v10M7 10h4M7 14h4M7 18h4M17 14v1M17 18v1M2 21h20",
  menu: "M4 6h16M4 12h16M4 18h16",
  external:
    "M14 3h7v7M21 3 10 14M10 3H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-6",
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2",
  logout: "M9 3H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h5M9 12h12m-5-5 5 5-5 5",
  retry: "M20 7v5h-5M4 17v-5h5M6 6a8 8 0 0 1 13 2M18 18A8 8 0 0 1 5 16",
  plus: "M12 5v14M5 12h14",
  download: "M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 4 7 7",
  chat: "M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.6-.8L3 21l1.8-5.9A9 9 0 0 1 4 11.5a8.5 8.5 0 0 1 17 0ZM8.5 11.5h8",
  filter: "M3 4h18l-7 8v7l-4 2v-9L3 4Z",
  close: "m6 6 12 12M6 18 18 6",
  maximize: "M9 3H3v6m0-6 6 6m6 12h6v-6m0 6-6-6",
  minimize: "M3 9h6V3m0 6L3 3m18 12h-6v6m0-6 6 6",
  send: "m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13",
  view: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  edit: "m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15l-1 6Z",
  expand: "m9 6 6 6-6 6",
  collapse: "m15 6-6 6 6 6",
};

export function Icon({
  name,
  className,
}: {
  name: keyof typeof paths;
  className?: string;
}) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-slot="icon"
      data-icon={name}
      className={cn("shrink-0", className)}
    >
      <path d={paths[name]} />
    </svg>
  );
}
