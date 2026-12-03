// main.js: shared by every page; opens and closes the mobile nav menu.
// GenAI: written with Claude (Anthropic, Claude Code, model Claude Opus 5.5), directed, reviewed and tested by the team. Every number shown comes from the BITRE workbooks via the CSVs in data/ (data/README.md says how each is made); the AI did not invent data.
// Prompt summary: "add a + menu button that opens the nav on small screens and tells screen readers whether it is open".
// Accessibility: the button keeps aria-expanded in sync so screen readers announce the menu state.
// Shared by every page: the "+" button opens the nav on small screens.
const header = document.querySelector('.site-header');
header.querySelector('.menu-btn').addEventListener('click', e => {
  e.currentTarget.setAttribute('aria-expanded', header.classList.toggle('open'));
});
