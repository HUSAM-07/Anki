// Shared by the Worker sign-in form and React. Apply before paint, even when
// storage is unavailable. Only the appearance preference is persisted.
export const themeScript = `(() => {
  const key = "anki-appearance";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  function apply(value) {
    const mode = value === "dark" || value === "light" ? value : "system";
    root.dataset.appearance = mode;
    root.dataset.theme = mode === "system" ? (system.matches ? "dark" : "light") : mode;
    const picker = document.querySelector("select[data-appearance-picker]");
    if (picker) picker.value = mode;
  }
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  apply(saved);
  system.addEventListener("change", () => apply(root.dataset.appearance));
  addEventListener("storage", e => { if (e.key === key || e.key === null) apply(e.newValue); });
  addEventListener("DOMContentLoaded", () => apply(root.dataset.appearance));
  function choose(value) {
    apply(value);
    try { localStorage.setItem(key, root.dataset.appearance); } catch {}
  }
  document.addEventListener("anki:appearance", e => choose(e.detail));
  document.addEventListener("change", e => {
    if (e.target.matches("select[data-appearance-picker]")) choose(e.target.value);
  });
})();`;
