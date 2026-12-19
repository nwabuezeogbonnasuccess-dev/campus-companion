// The guides: Freshers' Centre and Academic starter pack.
//
// To publish one, fill in its `sections` and put today's date in `checked`.
// Until then the page honestly says it is being written and lists the questions it will answer.
// Never write a fact here that a student or office hasn't confirmed.

export type Guide = {
  slug: string; // the end of its address: /freshers/registration
  title: string;
  questions: string[]; // what this guide must answer (also our interview list)
  sections: { heading: string; text: string; steps?: string[] }[];
  checked?: string; // the date it was last confirmed, like "2027-02-01"
  mapSearch?: string; // adds a "Find on the map" button that searches for this
};

const waiting = (slug: string, title: string, questions: string[], mapSearch?: string): Guide => ({
  slug,
  title,
  questions,
  sections: [],
  mapSearch,
});

export const fresherGuides: Guide[] = [
  waiting("understanding-esut", "Understanding ESUT", [
    "How are the campuses organised, and what happens at Agbani?",
    "Who runs what: faculty, department, student affairs, SUG?",
    "What does a normal week look like for a 100 level student?",
  ]),
  waiting("faculties", "Faculties and departments", [
    "Which faculties are at Agbani, and where is each one?",
    "Where is my department's office?",
    "Who is a course adviser, and how do I find mine?",
  ], "faculty"),
  waiting("clearance", "Admission and clearance", [
    "Which documents do I need, and how many copies?",
    "What order do the steps go in, and which office does each?",
    "How long does clearance take, and what slows people down?",
  ]),
  waiting("registration", "Registration", [
    "How do I register my courses?",
    "When is the deadline, and what happens if I miss it?",
    "Who signs my forms?",
  ]),
  waiting("academics", "Academic expectations", [
    "How are lectures, tests and exams different from secondary school?",
    "Does attendance count?",
    "How do good students plan their week?",
  ]),
  waiting("accommodation", "Accommodation", [
    "Hostel or off campus: what does each really cost?",
    "How do I apply for a hostel, and when?",
    "What should I check before I pay for a room?",
  ], "hostel"),
  waiting("facilities", "Campus facilities", [
    "Where are the library, clinic and sports grounds, and when do they open?",
    "Where can I charge my phone or sit and read?",
  ], "library"),
  waiting("food", "Food and everyday needs", [
    "Where do students eat, and what does a meal cost?",
    "Where do I buy water, toiletries and foodstuff?",
  ], "food"),
  waiting("getting-around", "Getting around", [
    "How do I get to Agbani from Enugu, and what is the normal fare?",
    "Where do kekes and buses stop?",
    "Which routes flood in the rainy season?",
  ], "transport"),
  waiting("offices", "Important offices", [
    "Where do I go for fees, records, ID cards and complaints?",
    "When is each office open?",
  ], "office"),
  waiting("advice", "Advice from students who've been there", [
    "What do you wish you knew in your first week?",
    "Which mistakes cost people money or marks?",
    "How do you avoid scams?",
  ]),
];

export const starterGuides: Guide[] = [
  {
    slug: "grading",
    title: "How a GPA is worked out",
    questions: ["What is ESUT's exact grading scale?", "What GPA does each class of degree need?"],
    sections: [
      {
        heading: "The idea",
        text: "Every course has credit units, and every grade is worth points. Harder-working courses carry more units, so they count more.",
        steps: [
          "For each course, multiply the grade's points by the course's units.",
          "Add those answers together.",
          "Divide by the total number of units you took. That's your GPA for the semester.",
        ],
      },
      {
        heading: "GPA and CGPA",
        text: "GPA covers one semester. CGPA covers every semester so far, worked out the same way with all your units together. It is not the average of your GPAs, because semesters can have different units.",
      },
      {
        heading: "An example",
        text: "Say a grade worth 5 points in a 3-unit course, and a grade worth 3 points in a 2-unit course. That's (5 × 3) + (3 × 2) = 21 points. Divide by 5 units: a GPA of 4.20.",
      },
      {
        heading: "Check your own scale",
        text: "How many points each grade is worth is set by the university. We haven't confirmed ESUT's official scale yet, so check your student handbook or ask your course adviser.",
      },
    ],
  },
  waiting("course-registration", "Course registration, step by step", [
    "Which courses are compulsory and which are electives?",
    "What are the minimum and maximum units?",
    "How do I add or drop a course?",
  ]),
  waiting("carry-overs", "Carry-overs and resits", [
    "What happens when I fail a course?",
    "When do I retake it, and how does it affect my CGPA?",
  ]),
  waiting("lecture-halls", "Timetables and lecture halls", [
    "Where is the timetable posted?",
    "What do the hall names and short forms mean?",
  ], "lecture"),
  waiting("exam-rules", "Exam rules", [
    "What must I carry into the exam hall?",
    "What counts as malpractice, and what are the penalties?",
  ]),
  waiting("words", "ESUT words and abbreviations", [
    "Which short forms do lecturers and students use every day?",
  ]),
];
