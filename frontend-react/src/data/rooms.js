// The 6 quiz rooms. "name" MUST be exactly the topic name the backend knows
// (backend/config/constants.js -> TOPICS), because it is sent to POST /api/quiz/start.
const rooms = [
  { name: "JavaScript", title: "JavaScript", icon: "JS", bgClass: "js-bg", difficulty: "medium",
    description: "Variables, functions, arrays, objects, DOM and more.", questions: 10, minutes: 5 },
  { name: "Java", title: "Java", icon: "☕", bgClass: "java-bg", difficulty: "hard",
    description: "OOP, classes, inheritance, interfaces and exceptions.", questions: 10, minutes: 6 },
  { name: "AI & ML", title: "AI & Machine Learning", icon: "🤖", bgClass: "ai-bg", difficulty: "hard",
    description: "Machine learning, neural networks and artificial intelligence.", questions: 10, minutes: 6 },
  { name: "Web Development", title: "Web Development", icon: "🌐", bgClass: "web-bg", difficulty: "easy",
    description: "HTML, CSS, JavaScript and modern web concepts.", questions: 10, minutes: 5 },
  { name: "Data Structures", title: "Data Structures", icon: "🧠", bgClass: "dsa-bg", difficulty: "hard",
    description: "Arrays, linked lists, stacks, queues and algorithms.", questions: 10, minutes: 7 },
  { name: "Cyber Security", title: "Cyber Security", icon: "🔐", bgClass: "cyber-bg", difficulty: "medium",
    description: "Networks, attacks, security and cyber awareness.", questions: 10, minutes: 6 },
];

export default rooms;
