/* ==========================================================
   data.js  -  Quiz questions and learning resources.
   Careers are stored in the database and edited from the
   admin panel (admin.html).
   ========================================================== */

/* Careers now come from the backend API (see js/api.js).
   The quiz questions and resources below stay in the frontend. */

/* ---------- Quiz questions ----------
   Each answer adds points to interest tags.
   Tags: tech, logic, build, science, help, people,
         business, create, lead, organize
*/
const QUIZ = [
  {
    q: "Which activity sounds most enjoyable on a free afternoon?",
    options: [
      { text: "Building or fixing something", tags: ["build", "tech"] },
      { text: "Helping a friend with a problem", tags: ["help", "people"] },
      { text: "Drawing, writing or making videos", tags: ["create"] },
      { text: "Planning a small business idea", tags: ["business", "lead"] }
    ]
  },
  {
    q: "Which school subject do you enjoy most?",
    options: [
      { text: "Maths / Computer Science", tags: ["logic", "tech"] },
      { text: "Biology / Chemistry / Physics", tags: ["science"] },
      { text: "Languages / Arts", tags: ["create", "people"] },
      { text: "Economics / Business Studies", tags: ["business", "organize"] }
    ]
  },
  {
    q: "In a group project, you usually...",
    options: [
      { text: "Take charge and assign tasks", tags: ["lead", "organize"] },
      { text: "Come up with creative ideas", tags: ["create"] },
      { text: "Do the detailed technical work", tags: ["logic", "build"] },
      { text: "Make sure everyone is heard and supported", tags: ["help", "people"] }
    ]
  },
  {
    q: "What kind of work environment appeals to you?",
    options: [
      { text: "Laptop-based, solving puzzles", tags: ["tech", "logic"] },
      { text: "Hospital, school or community setting", tags: ["help", "people"] },
      { text: "Studio, workshop or creative space", tags: ["create", "build"] },
      { text: "Office, meetings and deal-making", tags: ["business", "lead"] }
    ]
  },
  {
    q: "Which statement describes you best?",
    options: [
      { text: "I love figuring out how things work", tags: ["science", "build", "logic"] },
      { text: "I enjoy talking to and learning about people", tags: ["people", "help"] },
      { text: "I like making things look and feel great", tags: ["create"] },
      { text: "I like setting goals and hitting targets", tags: ["business", "organize", "lead"] }
    ]
  },
  {
    q: "Which problem would you most like to solve?",
    options: [
      { text: "Make healthcare reach more people", tags: ["help", "science"] },
      { text: "Make technology safer and smarter", tags: ["tech", "logic"] },
      { text: "Build better cities and infrastructure", tags: ["build", "organize"] },
      { text: "Help people learn and grow", tags: ["help", "lead", "people"] }
    ]
  }
];

/* ---------- Resources ---------- */
const RESOURCES = {
  learning: [
    { name: "Khan Academy", url: "https://www.khanacademy.org", desc: "Free lessons in maths, science, economics and more." },
    { name: "Coursera", url: "https://www.coursera.org", desc: "University courses and professional certificates." },
    { name: "edX", url: "https://www.edx.org", desc: "Courses from top universities worldwide." },
    { name: "freeCodeCamp", url: "https://www.freecodecamp.org", desc: "Free, project-based coding curriculum." },
    { name: "MIT OpenCourseWare", url: "https://ocw.mit.edu", desc: "Free course materials from MIT." }
  ],
  exploration: [
    { name: "O*NET OnLine", url: "https://www.onetonline.org", desc: "Detailed profiles of hundreds of occupations." },
    { name: "Bureau of Labor Statistics - OOH", url: "https://www.bls.gov/ooh/", desc: "Job outlook, pay and duties for many careers." },
    { name: "LinkedIn", url: "https://www.linkedin.com", desc: "Network, follow companies and see real career paths." },
    { name: "Glassdoor", url: "https://www.glassdoor.com", desc: "Company reviews and salary insights." }
  ],
  tips: [
    { title: "Write a simple CV", text: "One page, clear sections: summary, education, skills, projects, experience." },
    { title: "Build a portfolio", text: "Show 3-5 real projects. Proof of work beats a long list of claims." },
    { title: "Practise interviews", text: "Prepare short stories using the STAR method: Situation, Task, Action, Result." },
    { title: "Network early", text: "Talk to people in roles you like. Ask for advice, not for a job." },
    { title: "Keep learning", text: "Spend a little time every week on a new skill. Small steps compound." },
    { title: "Try before you commit", text: "Internships, volunteering and side projects reveal what you truly enjoy." }
  ]
};
