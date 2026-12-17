const lessons = [
  { day: 1, title: "Comprendre HTTP", href: "./index.html" },
  { day: 2, title: "DNS, TCP, ports et TLS", href: "./jour-02-reseau-tls.html" },
  { day: 3, title: "Node.js et SQL", href: "./jour-03-node-sqli.html" },
  { day: 4, title: "Linux et permissions", href: "./jour-04-linux-permissions.html" },
  { day: 5, title: "Reconnaissance Web locale", href: "./jour-05-reconnaissance.html" },
  { day: 6, title: "Burp Suite et HTTP", href: "./jour-06-burp-suite.html" },
  { day: 7, title: "IDOR / BOLA", href: "./jour-07-idor-bola.html" },
  { day: 8, title: "SQL Injection", href: "./jour-08-sqli.html" },
  { day: 9, title: "Reflected XSS", href: "./jour-09-reflected-xss.html" },
  { day: 10, title: "Stored et DOM-based XSS", href: "./jour-10-stored-dom-xss.html" },
  { day: 11, title: "CSRF et sessions", href: "./jour-11-csrf-sessions.html" },
  { day: 12, title: "JWT et API REST", href: "./jour-12-jwt-api.html" },
  { day: 13, title: "BOLA / IDOR dans une API", href: "./jour-13-bola-api.html" },
  { day: 14, title: "SQL Injection avec Node.js", href: "./jour-14-sqli-node.html" },
  { day: 15, title: "Stored XSS avec Node.js", href: "./jour-15-stored-xss-node.html" },
  { day: 16, title: "CSRF et sécurité des sessions", href: "./jour-16-csrf-sessions.html" },
  { day: 17, title: "IDOR et contrôle d'accès", href: "./jour-17-idor-control-access.html" },
  { day: 18, title: "JWT et sécurité des API", href: "./jour-18-jwt-api-security.html" },
  { day: 19, title: "SQL Injection avec PostgreSQL", href: "./jour-19-sqli-postgresql.html" },
  { day: 20, title: "Cross-Site Scripting", href: "./jour-20-xss.html" },
  { day: 21, title: "IDOR et isolation des données", href: "./jour-21-idor-postgresql.html" },
  { day: 22, title: "JWT Security et permissions", href: "./jour-22-jwt-security.html" },
  { day: 23, title: "SQL Injection aveugle", href: "./jour-23-blind-sqli.html" },
  { day: 24, title: "SSRF et requêtes sortantes", href: "./jour-24-ssrf.html" },
  { day: 25, title: "XSS avancée et défense du navigateur", href: "./jour-25-xss-avancee.html" },
];

const currentFile = decodeURIComponent(location.pathname.split("/").pop() || "index.html");
const currentIndex = lessons.findIndex(lesson => lesson.href.endsWith(currentFile));
if (currentIndex === -1) {
  throw new Error(`Aucune leçon du parcours ne correspond à ${currentFile}`);
}

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = "./navigation.css";
document.head.append(stylesheet);

function createLink(lesson, label) {
  const link = document.createElement("a");
  link.href = lesson.href;
  link.textContent = label;
  return link;
}

function createStepLink(lesson, direction) {
  const link = createLink(lesson, `Jour ${lesson.day} · ${lesson.title}`);
  link.className = `lesson-step lesson-step-${direction}`;
  link.rel = direction === "previous" ? "prev" : "next";
  const label = document.createElement("span");
  label.textContent = direction === "previous" ? "← Leçon précédente" : "Leçon suivante →";
  const title = document.createElement("strong");
  title.textContent = link.textContent;
  link.replaceChildren(label, title);
  return link;
}

function createBoundary(direction) {
  const boundary = document.createElement("span");
  boundary.className = `lesson-step lesson-step-${direction} is-disabled`;
  boundary.setAttribute("aria-disabled", "true");
  boundary.textContent = direction === "previous" ? "← Début du parcours" : "Fin du parcours →";
  return boundary;
}

function createPicker() {
  const picker = document.createElement("details");
  picker.className = "lesson-picker";

  const summary = document.createElement("summary");
  const label = document.createElement("span");
  label.textContent = "Parcours complet";
  const current = document.createElement("strong");
  current.textContent = `Jour ${lessons[currentIndex].day} sur ${lessons.length}`;
  summary.append(label, current);
  picker.append(summary);

  const list = document.createElement("ol");
  list.className = "lesson-list";
  lessons.forEach((lesson, index) => {
    const item = document.createElement("li");
    if (index === currentIndex) {
      const currentLesson = document.createElement("span");
      currentLesson.textContent = `Jour ${lesson.day} · ${lesson.title}`;
      currentLesson.setAttribute("aria-current", "page");
      item.append(currentLesson);
    } else {
      item.append(createLink(lesson, `Jour ${lesson.day} · ${lesson.title}`));
    }
    list.append(item);
  });
  picker.append(list);
  return picker;
}

function createNavigation(className, includePicker) {
  const navigation = document.createElement("nav");
  navigation.className = className;
  navigation.setAttribute("aria-label", "Navigation entre les leçons");

  const content = document.createElement("div");
  content.className = "lesson-navigation-inner";
  const previous = lessons[currentIndex - 1];
  const next = lessons[currentIndex + 1];
  content.append(previous ? createStepLink(previous, "previous") : createBoundary("previous"));
  if (includePicker) content.append(createPicker());
  else content.append(createLink({ href: "./accueil.html" }, "Accueil du parcours"));
  content.append(next ? createStepLink(next, "next") : createBoundary("next"));
  navigation.append(content);
  return navigation;
}

const topNavigation = createNavigation("lesson-navigation", true);
document.querySelector(".topbar")?.after(topNavigation);

const bottomNavigation = createNavigation("lesson-pagination", false);
const footer = document.querySelector("footer");
if (footer) footer.before(bottomNavigation);
else document.querySelector("main")?.append(bottomNavigation);
