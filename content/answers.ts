// Help desk answers. Only true, confirmed answers go here.
// The app's own questions are answered now; the university ones wait for our interviews.

export const helpTopics = ["Using the app", "Academics", "Admission and clearance", "Accommodation", "Fees and payments", "Campus life"] as const;

export type Answer = { topic: (typeof helpTopics)[number]; question: string; answer: string; link?: { href: string; label: string } };

export const answers: Answer[] = [
  {
    topic: "Using the app",
    question: "How do I get directions?",
    answer:
      "On the Map tab, search for a place or tap a building, then choose Directions. If you're on campus the walk starts from where you are. If you're not, choose a starting point. Preview walk shows you the way before you go.",
    link: { href: "/map", label: "Open the map" },
  },
  {
    topic: "Using the app",
    question: "Can I trust the routes?",
    answer:
      "Treat them as a draft. They follow real paths from OpenStreetMap, but our team hasn't walked them yet. If what you see doesn't match, trust your eyes.",
  },
  {
    topic: "Using the app",
    question: "Does the app work without internet?",
    answer:
      "Yes. Pages are saved on your phone the first time you open the app, and the campus map is saved soon after you first open it. Search and walking directions work offline too.",
    link: { href: "/settings", label: "Check the offline map in Settings" },
  },
  {
    topic: "Using the app",
    question: "Who can see my location?",
    answer:
      "Nobody. Your position is used on your phone to draw the blue dot and guide you. The app doesn't save it or send it to us.",
  },
  {
    topic: "Using the app",
    question: "Why do so many buildings have no name?",
    answer:
      "The shapes were found from satellite photos, and names have to be confirmed on foot. If you know a building, tap it and choose Name this building. It's saved on your phone.",
    link: { href: "/map", label: "Open the map" },
  },
  {
    topic: "Using the app",
    question: "How do I put the app on my home screen?",
    answer:
      "On Android, open the app in Chrome, tap the three dots, then Install app or Add to Home screen. On iPhone, open it in Safari, tap Share, then Add to Home Screen.",
    link: { href: "/settings", label: "Open Settings" },
  },
  {
    topic: "Using the app",
    question: "The blue dot is in the wrong place. Why?",
    answer:
      "Phone GPS can be off by 5 to 20 metres, and more beside tall buildings or indoors. The pale circle shows how unsure your phone is. Step into the open and wait a few seconds.",
  },
  {
    topic: "Using the app",
    question: "Is this an official ESUT app?",
    answer: "No. It's an independent student project and is not affiliated with the university.",
    link: { href: "/about", label: "About this project" },
  },
  {
    topic: "Academics",
    question: "How do I work out my GPA?",
    answer:
      "Multiply each grade's points by the course units, add them up, then divide by your total units. The calculator does it for you.",
    link: { href: "/starter-pack/gpa", label: "Open the GPA calculator" },
  },
];
