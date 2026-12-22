// Keep an older app.js inert even when it arrives from an old HTTP cache.
(() => {
  const root = document.documentElement;
  const styles = getComputedStyle(root);
  const files = ["theme", "schema", "validation", "ledger", "storage", "backup"];
  window.haruReady = root.dataset.build === "v0800" &&
    files.every(name => window.haruBuilds?.[name] === "v0800") &&
    ["base", "journal"].every(name => styles.getPropertyValue("--" + name + "-build").trim() === "v0800");
})();

// app.js가 누락되거나 이전 버전이 시작을 거부한 경우에도 안내한다.
document.addEventListener("DOMContentLoaded", () => {
  const warning = document.getElementById("buildWarning");
  if (warning) warning.hidden = false;
});
