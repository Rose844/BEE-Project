const fs = require("fs");
const path = require("path");
const { TOPICS, FALLBACK_KEYS, QUESTION_COUNT } = require("../config/constants");

const decode = (t) => {
  try { return decodeURIComponent(t); } catch { return t; }
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Returns [{ question, options[], answer }]   (answer stays on the SERVER)
async function fromOpenTrivia(topic) {
  const url = `https://opentdb.com/api.php?amount=${QUESTION_COUNT}&category=${TOPICS[topic]}&type=multiple&encode=url3986`;
  const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(7000) });
  if (!res.ok) throw new Error(`Open Trivia DB responded ${res.status}`);
  const data = await res.json();
  if (data.response_code !== 0 || !Array.isArray(data.results) || !data.results.length) {
    throw new Error(`Open Trivia DB response_code ${data.response_code}`);
  }
  return data.results.map((q) => {
    const answer = decode(q.correct_answer);
    return { question: decode(q.question), options: shuffle([answer, ...q.incorrect_answers.map(decode)]), answer };
  });
}

// Local backup so the app still works offline or when the free API rate-limits us.
function fromFallback(topic) {
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/fallbackQuestions.json"), "utf8"));
  const pool = (FALLBACK_KEYS[topic] || Object.keys(file)).flatMap((k) => file[k] || []);
  return shuffle(pool).slice(0, QUESTION_COUNT).map((q) => ({
    question: q.question,
    options: shuffle(q.options),
    answer: q.options[q.answer],
  }));
}

async function getQuestions(topic) {
  try {
    return { questions: await fromOpenTrivia(topic), source: "opentdb" };
  } catch (err) {
    console.warn(`[trivia] ${err.message} -> using local fallback questions`);
    return { questions: fromFallback(topic), source: "fallback" };
  }
}

module.exports = { getQuestions };
