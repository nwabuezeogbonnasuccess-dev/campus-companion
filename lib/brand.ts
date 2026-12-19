// One place for the app's name, words and core colours.
// The brand name is not chosen yet: change it here and it updates everywhere.

export const brand = {
  name: "Campus Companion",
  shortName: "Companion",
  tagline: "A friend indeed in your time of need.",
  description:
    "Find your way around ESUT Agbani: a detailed campus map, walking directions and a freshers' guide written by students.",
  contactEmail: "campuscompanion.esut@gmail.com", // the project's own inbox, shown in the app
  colors: {
    page: "#101B33", // the deep navy behind everything (dark theme)
    surface: "#1A2A4C", // cards and panels on the page
    cream: "#FAF3E6", // main text on dark, page colour in light theme
    sunrise: "#F28C28", // the one strong accent: routes, buttons, destination
    sky: "#8FB8DE", // small accent only: the "you are here" dot
  },
} as const;
