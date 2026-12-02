const menuButton = document.querySelector(".menu-button");
const navigation = document.querySelector(".desktop-nav");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const heroTitle = document.querySelector(".hero-title");

if (heroTitle instanceof HTMLHeadingElement && !prefersReducedMotion) {
  heroTitle.setAttribute("aria-label", heroTitle.innerText.replace(/\s+/g, " ").trim());
  const textWalker = document.createTreeWalker(heroTitle, NodeFilter.SHOW_TEXT);
  const textNodes = [];

  while (textWalker.nextNode()) textNodes.push(textWalker.currentNode);

  let characterIndex = 0;
  textNodes.forEach((textNode) => {
    const characters = document.createDocumentFragment();

    Array.from(textNode.textContent ?? "").forEach((character) => {
      const characterElement = document.createElement("span");
      characterElement.className = "hero-title-char";
      characterElement.setAttribute("aria-hidden", "true");
      characterElement.style.animationDelay = `${characterIndex * 100}ms`;
      characterElement.textContent = character;
      characters.append(characterElement);
      characterIndex += 1;
    });

    textNode.replaceWith(characters);
  });
}

menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  navigation?.classList.toggle("is-open", !isOpen);
});

navigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuButton?.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  });
});

const projectNote = document.querySelector(".project-note");

if (projectNote instanceof HTMLParagraphElement && !prefersReducedMotion) {
  const text = projectNote.textContent ?? "";
  const accessibleText = document.createElement("span");
  accessibleText.className = "sr-only";
  accessibleText.textContent = text;

  const animatedText = document.createElement("span");
  animatedText.className = "project-note-text";
  animatedText.setAttribute("aria-hidden", "true");

  Array.from(text).forEach((character) => {
    const characterElement = document.createElement("span");
    characterElement.className = "project-note-char";
    characterElement.textContent = character;
    animatedText.append(characterElement);
  });

  projectNote.replaceChildren(accessibleText, animatedText);
  projectNote.classList.add("is-typing");

  const characters = Array.from(animatedText.children);
  let updateScheduled = false;

  const updateProjectNote = () => {
    const { top, height } = projectNote.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const startPosition = viewportHeight * 0.9;
    const endPosition = Math.max(0, Math.min(viewportHeight * 0.25, viewportHeight - height - 24));
    const progress = Math.max(0, Math.min(1, (startPosition - top) / (startPosition - endPosition)));
    const visibleCharacterCount = Math.ceil(progress * characters.length);

    characters.forEach((character, index) => {
      character.classList.toggle("is-revealed", index < visibleCharacterCount);
    });
  };

  const scheduleProjectNoteUpdate = () => {
    if (updateScheduled) return;
    updateScheduled = true;
    window.requestAnimationFrame(() => {
      updateScheduled = false;
      updateProjectNote();
    });
  };

  window.addEventListener("scroll", scheduleProjectNoteUpdate, { passive: true });
  window.addEventListener("resize", scheduleProjectNoteUpdate);
  scheduleProjectNoteUpdate();
}

if (!prefersReducedMotion && "IntersectionObserver" in window) {
  const revealTargets = document.querySelectorAll(
    ".hero-portrait, .hero-title, .round-link, .about-copy, .skills .section-heading, .skill-item, .work .section-heading, .project-card, .reviews .section-heading, .review-fields, .review-rating, .review-message, .review-hint, .review-submit, .contact-title, .contact-link, .footer-tagline, .footer-links>div, .footer-bottom"
  );
  const staggerGroups = [
    [".skill-item", 100],
    [".project-card", 120],
    [".review-fields, .review-rating, .review-message, .review-hint, .review-submit", 80],
    [".contact-link", 100],
  ];

  staggerGroups.forEach(([selector, delay]) => {
    document.querySelectorAll(selector).forEach((element, index) => {
      element.style.setProperty("--reveal-delay", `${index * delay}ms`);
    });
  });

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

  revealTargets.forEach((element) => {
    element.classList.add("scroll-reveal");
    revealObserver.observe(element);
  });
}

const reviewForm = document.querySelector("#review-form");

if (reviewForm instanceof HTMLFormElement) {
  const submitButton = reviewForm.querySelector('button[type="submit"]');
  const status = reviewForm.querySelector("#review-status");

  reviewForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(reviewForm);
    const submission = new URLSearchParams();

    formData.forEach((value, key) => {
      if (typeof value === "string") submission.append(key, value);
    });

    if (submitButton) submitButton.disabled = true;
    if (status) status.textContent = "Envoi de votre avis en cours…";

    try {
      const response = await fetch(reviewForm.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: submission,
      });
      const result = await response.json();

      if (!response.ok || (result.success !== "true" && result.success !== true)) {
        throw new Error("Le service n’a pas pu accepter votre avis.");
      }

      if (status) status.textContent = "Merci, votre avis a bien été envoyé.";
      reviewForm.reset();
    } catch (error) {
      console.error("Échec de l’envoi de l’avis :", error);
      if (status) status.textContent = "L’envoi a échoué. Vérifiez votre connexion et réessayez.";
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}
