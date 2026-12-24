// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Mobile menu
const navToggle = document.getElementById("navToggle");
const navMenu = document.getElementById("navMenu");
const navToggleLabel = document.getElementById("navToggleLabel");

function setMenuOpen(isOpen) {
  navMenu.classList.toggle("is-open", isOpen);
  navToggle.setAttribute("aria-expanded", String(isOpen));
  navToggleLabel.textContent = isOpen ? "Fermer le menu" : "Ouvrir le menu";
}

navToggle?.addEventListener("click", () => {
  setMenuOpen(!navMenu.classList.contains("is-open"));
});

navMenu?.addEventListener("click", (e) => {
  if (e.target.closest("a")) setMenuOpen(false);
});

// Theme toggle (persist in localStorage when available)
const themeToggle = document.getElementById("themeToggle");

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  if (themeToggle) {
    themeToggle.textContent = theme === "light" ? "☀️" : "🌙";
  }
}

let savedTheme;
try {
  savedTheme = localStorage.getItem("theme");
} catch {
  // Use the default theme when browser storage is unavailable.
}
applyTheme(savedTheme === "light" ? "light" : "dark");

themeToggle?.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "light" ? "dark" : "light";
  applyTheme(next);

  try {
    localStorage.setItem("theme", next);
  } catch {
    // The theme still works for the current page.
  }
});

// Contact form -> Formspree (AJAX)
const contactForm = document.getElementById("contactForm");
const formNote = document.getElementById("formNote");
const contactSubmit = contactForm?.querySelector('button[type="submit"]');

contactForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (contactSubmit.disabled) return;

  contactSubmit.disabled = true;
  try {
    formNote.textContent = "Envoi en cours...";
    const formData = new FormData(contactForm);
    const res = await fetch(contactForm.action, {
      method: "POST",
      body: formData,
      headers: { "Accept": "application/json" }
    });

    if (res.ok) {
      contactForm.reset();
      formNote.textContent = "Message envoyé ! Je te réponds dès que possible.";
    } else {
      const data = await res.json().catch(() => null);
      formNote.textContent = data?.errors?.[0]?.message
          ? `Erreur : ${data.errors[0].message}`
          : "Erreur : impossible d’envoyer le message.";
    }
  } catch {
    formNote.textContent = "Erreur réseau. Réessaie plus tard.";
  } finally {
    contactSubmit.disabled = false;
  }
});

// Projects Modal
const projectsData = [
  {
    id: "macrotrack",
    title: "MacroTrack",
    image: "assets/macrotrack-accueil.jpeg",
    description: "Application web progressive de suivi nutritionnel, projet personnel en développement.",
    details: "Conception et développement d’une application de suivi nutritionnel adaptée aux ordinateurs et aux smartphones. Le projet couvre l’analyse des besoins, la définition des fonctionnalités, la modélisation des données, le développement, les tests et le déploiement.",
    screenshots: [
      { image: "assets/macrotrack-accueil.jpeg", width: 1170, height: 2311, caption: "Accueil" },
      { image: "assets/macrotrack-journal.jpeg", width: 1170, height: 2293, caption: "Journal alimentaire" },
      { image: "assets/macrotrack-aliments.jpeg", width: 1170, height: 2264, caption: "Bibliothèque d’aliments" },
      { image: "assets/macrotrack-statistiques.jpeg", width: 1169, height: 2283, caption: "Statistiques" }
    ],
    features: [
      "Journal alimentaire et gestion des repas",
      "Bibliothèque d’aliments et portions personnalisées",
      "Suivi des apports nutritionnels et des objectifs",
      "Statistiques hebdomadaires et mensuelles",
      "Import de repas au format JSON",
      "Recherche de produits avec Open Food Facts",
      "Authentification par e-mail et stockage des données",
      "Installation sur smartphone en tant que PWA"
    ],
    stack: [
      "React, TypeScript et Vite",
      "Supabase Auth et PostgreSQL",
      "API Open Food Facts",
      "Vitest et Playwright",
      "Vercel"
    ],
    learning: [
      "Analyse des besoins et rédaction de spécifications",
      "Architecture d’application web et modélisation de données",
      "Intégration d’API REST et gestion des droits d’accès",
      "Tests automatisés et déploiement"
    ],
    technologies: ["React", "TypeScript", "Supabase", "PostgreSQL", "Vite", "Vercel"]
  },
  {
    id: "musical-puzzle",
    title: "Musical puzzle",
    image: "assets/puzzle.png",
    description: "Jeu de puzzle musical collaboratif développé en React et TypeScript.",
    details: "Application web réalisée en React + TypeScript permettant de jouer à un puzzle musical collaboratif, avec saisie d’UID, sélection de sons, réponses via API et affichage des statistiques des groupes.",
    features: [
      "Saisie et stockage local de l’UID",
      "Sélection et lecture de sons",
      "Réponses au puzzle via API",
      "Affichage des messages de succès et d’erreur",
      "Page de statistiques des groupes"
    ],
    stack: [
      "React",
      "API REST",
      "TypeScript",
      "localStorage"
    ],
    learning: [
      "Gestion d’état avec React",
      "Utilisation de TypeScript dans une application React",
      "Communication avec une API REST",
      "Manipulation de données et rendu conditionnel",
      "Structuration de composants et bonnes pratiques"
    ],
    technologies: ["React", "TypeScript", "API REST", "localStorage"]
  },
  {
    id: "gestion-tournois",
    title: "Gestion de tournois",
    image: "assets/tournois.png",
    description: "Application web de gestion de tournois pour établissements.",
    details: "Application web personnalisée de gestion de tournois pour des établissements scolaires.",
    features: [
        "Analyse du besoin client",
        "Méthodologie Agile",
        "CRUD + validation",
        "Phase finale personnalisée",
        "Base de données"
    ],
    stack: [
        "Front : Bootstrap, HTML/CSS",
        "Back : PHP/Symfony",
        "DB : MySQL"
    ],
    learning: [
        "Analyse et gestion de projet",
        "Développement Full-Stack",
        "Design de base de données",
        "Validation de formulaires"
    ],
    technologies: ["SQL", "PHP/Symfony", "Bootstrap"]
  },
  {
    id: "site-web-statique",
    title: "Site web statique",
    image: "assets/site.png",
    description: "Site responsive sur la santé.",
    details: "Création d'un site web statique autour de la santé, ici du judo, avec un accent sur la qualité du code.",
    features: [
        "Site responsive",
        "Formulaire de contact",
        "Lighthouse Performance : 95/100",
        "Fiche persona et parcours utilisateur",
        "Maquette et prototype sur Figma"
    ],
    stack: [
        "HTML5",
        "CSS3",
        "Figma"
    ],
    learning: [
        "Analyse de besoins et conception UX",
        "Responsive design",
        "Performance web",
        "Accessibilité Web"
    ],
    technologies: ["HTML", "CSS"]
  },
  {
    id: "visualisation-donnees",
    title: "Visualisation de données",
    image: "assets/graphique.png",
    description: "Stockage, interface et génération de graphiques.",
    details: "Gestion d'une BDD avec automatisation des requêtes en Python et interface graphique en C# pour générer des graphiques.",
    features: [
        "Création / modélisation de la BDD",
        "Requêtes automatisées en Python",
        "Interface C# pour afficher les données",
        "Génération de graphiques à partir des données"
    ],
    stack: [
        "DB : SQL",
        "Backend : Python",
        "Frontend : C# WinForms"
    ],
    learning: [
      "Modélisation de données",
      "Scripts d'automatisation",
      "Intégration multi-technologies"
    ],
    technologies: ["SQL", "Python", "C#"]
  },
  {
    id: "jeu-de-plateau",
    title: "Jeu de plateau",
    image: "assets/lowatem.png",
    description: "Application pour gérer des parties de jeu de plateau et créer une IA.",
    details: "Une application Java pour gérer des parties de jeu de plateau et créer une IA qui y joue.",
    features: [
      "Gestion des joueurs",
      "Suivi des scores",
      "Implémentation de règles complexes",
      "Création d'une IA pour jouer contre les utilisateurs"
    ],
    stack: [
      "Java",
    ],
    learning: [
      "Création d'IA basique",
      "Gestion des événements",
      "Programmation orientée objet"
    ],
    technologies: ["Java"]
  },
  {
    id: "visualisation-graphe",
    title: "Visualisation de graphe",
    image: "assets/graphes.png",
    description: "Outil interactif pour visualiser des graphes.",
    details: "Un outil Java permettant de visualiser des graphes selon différents algorithmes.",
    features: [
      "Affichage interactif",
      "Personnalisation des graphes",
    ],
    stack: [
      "Java",
    ],
    learning: [
      "Manipulation de données",
      "Création de visualisations",
      "Implémentation d'algorithmes de graphes"
    ],
    technologies: ["Java"]
  },
  {
    id: "installation-poste",
    title: "Installation de poste",
    image: "assets/vm.png",
    description: "Installation et configuration d'une machine virtuelle sous Linux.",
    details: "Installation et configuration d'une machine virtuelle sous Linux avec des contraintes de stockage, puis rédaction d'un manuel technique.",
    features: [
      "Configuration réseau",
      "Installation de Linux",
      "Optimisation de l'espace de stockage",
      "Rédaction d'un manuel technique détaillé"
    ],
    stack: [
      "Bash",
      "Linux Mint"
    ],
    learning: [
        "Configuration de Linux",
        "Avantages et inconvénients des machines virtuelles",
        "Rédaction technique"
    ],
    technologies: ["Bash", "Linux"]
  }
];

const projectModal = document.getElementById("projectModal");
const modalOverlay = document.getElementById("modalOverlay");
const modalClose = document.getElementById("modalClose");
const modalBody = document.getElementById("modalBody");

function renderProjectList(title, items, prefix = "") {
  return `
    <div class="modal__section">
      <h3>${title}</h3>
      <ul>${items.map(item => `<li>${prefix}${item}</li>`).join("")}</ul>
    </div>
  `;
}

function renderProjectScreenshots(screenshots) {
  return `
    <div class="modal__section">
      <h3>Captures d’écran</h3>
      <div class="project-gallery" tabindex="0" role="region" aria-label="Captures d’écran du projet">
        ${screenshots.map(({ image, caption, width, height }) => `
          <figure>
            <img src="${image}" alt="MacroTrack : ${caption}" width="${width}" height="${height}">
            <figcaption>${caption}</figcaption>
          </figure>
        `).join("")}
      </div>
    </div>
  `;
}

function openProjectModal(projectId) {
  const project = projectsData.find(item => item.id === projectId);
  if (!project) return;

  modalBody.innerHTML = `
    <div class="modal__intro">
      ${project.screenshots ? "" : (project.image ? `<img class="modal__image" src="${project.image}" alt="${project.title}">` : `<div class="modal__image" aria-hidden="true"></div>`)}
      <h2>${project.title}</h2>
      <p class="modal__description">${project.description}</p>
      <div class="modal__tags">
        ${project.technologies.map(tech => `<span class="tag">${tech}</span>`).join("")}
      </div>
    </div>
    <div class="modal__section">
      <h3>Résumé</h3>
      <p>${project.details}</p>
    </div>
    ${project.screenshots ? renderProjectScreenshots(project.screenshots) : ""}
    ${renderProjectList("Fonctionnalités", project.features, "✔ ")}
    ${renderProjectList("Stack & outils", project.stack)}
    ${renderProjectList("Ce que j'ai appris", project.learning)}
  `;

  projectModal.classList.add("is-open");
  projectModal.setAttribute("aria-hidden", "false");
}

function closeProjectModal() {
  projectModal.classList.remove("is-open");
  projectModal.setAttribute("aria-hidden", "true");
}

// Event listeners for project cards
document.querySelectorAll(".project-card").forEach(card => {
  const openCard = () => openProjectModal(card.dataset.project);

  card.addEventListener("click", openCard);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openCard();
    }
  });
});

modalClose?.addEventListener("click", closeProjectModal);
modalOverlay?.addEventListener("click", closeProjectModal);

// Close modal with Escape key
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeProjectModal();
  }
});
