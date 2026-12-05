/* Branch-specific rules: Primary Wing, Karamtoli sends Std. 5 students to Std. VI at Tupudana. */
(function () {
  const form = document.getElementById("letterForm");
  const rules = document.getElementById("rulesBox");
  const cur = form.elements["currentClass"];
  const rec = form.elements["recommendedClass"];

  function apply() {
    const karamtoli = typeof currentBranch !== "undefined" && currentBranch === "karamtoli";
    rules.hidden = !karamtoli;
    if (karamtoli) {
      cur.value = "5"; rec.value = "6";
      cur.readOnly = true; rec.readOnly = true;
    } else {
      if (cur.readOnly) cur.value = "";
      if (rec.readOnly) rec.value = "";
      cur.readOnly = false; rec.readOnly = false;
    }
  }

  document.querySelectorAll("[data-branch-id]").forEach((b) => b.addEventListener("click", () => setTimeout(apply, 0)));
  form.addEventListener("reset", () => setTimeout(apply, 10));
  document.getElementById("newBtn").addEventListener("click", () => setTimeout(apply, 10));
  document.getElementById("changeBranch").addEventListener("click", () => setTimeout(apply, 10));
  window.addEventListener("hashchange", () => setTimeout(apply, 0));
  apply();
})();
