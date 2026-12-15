const quizData = document.querySelector("#quiz-data");
if (!quizData) throw new Error("Quiz data element is missing");

const questions = JSON.parse(quizData.textContent);
if (!Array.isArray(questions) || questions.length === 0) {
  throw new Error("Quiz must contain at least one question");
}

const intro = document.querySelector("#quiz-intro");
const startButton = document.querySelector("#start-quiz");
const play = document.querySelector("#quiz-play");
const result = document.querySelector("#quiz-result");
const questionText = document.querySelector("#question-text");
const answerList = document.querySelector("#answer-list");
const feedback = document.querySelector("#feedback");
const nextButton = document.querySelector("#next-question");
const countLabel = document.querySelector("#question-count");
const scoreLabel = document.querySelector("#quiz-score");
const progress = document.querySelector(".quiz-progress");
const progressFill = document.querySelector("#quiz-progress-fill");
const progressBar = document.querySelector("#reading-progress-fill");

let questionIndex = 0;
let score = 0;
let answered = false;

function renderQuestion() {
  const current = questions[questionIndex];
  answered = false;
  countLabel.textContent = `Question ${questionIndex + 1} sur ${questions.length}`;
  questionText.textContent = current.prompt;
  feedback.textContent = "";
  feedback.className = "feedback";
  nextButton.disabled = true;
  nextButton.textContent = questionIndex === questions.length - 1
    ? "Voir mon résultat"
    : "Question suivante";
  answerList.replaceChildren();

  current.answers.forEach((answer, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-button";
    button.textContent = `${String.fromCharCode(97 + index)}. ${answer}`;
    button.addEventListener("click", () => selectAnswer(index));
    answerList.append(button);
  });

  progress.setAttribute("aria-valuenow", String(questionIndex));
  progressFill.style.width = `${(questionIndex / questions.length) * 100}%`;
  scoreLabel.textContent = `Score : ${score}`;
}

function selectAnswer(selectedIndex) {
  if (answered) return;
  answered = true;
  const current = questions[questionIndex];
  const buttons = [...answerList.querySelectorAll("button")];
  const isCorrect = selectedIndex === current.correct;
  if (isCorrect) score++;

  buttons.forEach((button, index) => {
    button.disabled = true;
    if (index === current.correct) button.classList.add("correct");
    if (index === selectedIndex) button.setAttribute("aria-pressed", "true");
    if (index === selectedIndex && !isCorrect) button.classList.add("incorrect");
  });

  feedback.textContent = `${isCorrect ? "Bonne réponse." : "Réponse incorrecte."} ${current.explanation}`;
  feedback.classList.add(isCorrect ? "good" : "bad");
  scoreLabel.textContent = `Score : ${score}`;
  nextButton.disabled = false;
}

function startQuiz() {
  questionIndex = 0;
  score = 0;
  intro.hidden = true;
  startButton.hidden = true;
  result.hidden = true;
  play.hidden = false;
  renderQuestion();
  questionText.focus();
}

function showResult() {
  play.hidden = true;
  result.hidden = false;

  const requiredCorrect = Math.ceil(questions.length * 0.7);
  const passed = score >= requiredCorrect;
  const headline = document.createElement("strong");
  headline.textContent = `${score} / ${questions.length} — ${
    passed ? "Bravo, objectif atteint !" : "Continuez à vous entraîner."
  }`;

  const summary = document.createElement("p");
  summary.textContent = passed
    ? "Vous avez atteint le seuil de réussite de 70 %."
    : `Il faut au moins ${requiredCorrect} bonnes réponses sur ${questions.length} pour atteindre le seuil de 70 %.`;

  const restartButton = document.createElement("button");
  restartButton.type = "button";
  restartButton.className = "secondary-button";
  restartButton.textContent = "Recommencer le quiz";
  restartButton.addEventListener("click", startQuiz);
  result.replaceChildren(headline, summary, restartButton);
  restartButton.focus();
}

startButton.addEventListener("click", startQuiz);
nextButton.addEventListener("click", () => {
  if (questionIndex === questions.length - 1) {
    progress.setAttribute("aria-valuenow", String(questions.length));
    progressFill.style.width = "100%";
    showResult();
    return;
  }
  questionIndex++;
  renderQuestion();
});

const updateReadingProgress = () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.width = `${scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0}%`;
};
window.addEventListener("scroll", updateReadingProgress, { passive: true });
updateReadingProgress();

const sectionLinks = [...document.querySelectorAll(".toc a")];
const sections = sectionLinks
  .map(link => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      sectionLinks.forEach(link => {
        link.classList.toggle("active", link.hash === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: "-15% 0px -72% 0px" });
  sections.forEach(section => observer.observe(section));
}
