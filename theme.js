{
// 화면이 그려지기 전에 화면 모드와 간단히 보기 설정을 적용합니다.
(function () {
  try {
    var mode = localStorage.getItem("haru-mode");
    if (mode === "light" || mode === "dark") document.documentElement.setAttribute("data-theme", mode);
    if (localStorage.getItem("haru-simple") === "1") document.documentElement.classList.add("simple");
  } catch (_) {}
})();

}

(self.haruBuilds ??= {})["theme"] = "v0800";
