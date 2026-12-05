/* Branch-specific rules: Primary Wing, Karamtoli sends Std. 5 students to Std. VI at Tupudana. */
(function () {
  const form = document.getElementById("letterForm");
  const rules = document.getElementById("rulesBox");
  const floretsNote = document.getElementById("floretsNote");
  const consent2 = form.elements["consent2"];
  const consent2Row = consent2.closest("label");
  const cur = form.elements["currentClass"];
  const rec = form.elements["recommendedClass"];

  function apply() {
    const karamtoli = typeof currentBranch !== "undefined" && currentBranch === "karamtoli";
    const florets = typeof currentBranch !== "undefined" && currentBranch === "florets";
    rules.hidden = !karamtoli;
    floretsNote.hidden = !florets;
    // Florets: the "no admission charges" consent does not apply
    consent2Row.hidden = florets;
    consent2.required = !florets;
    consent2.disabled = florets;
    if (florets) consent2.checked = false;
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
  // sheet shows N/A (not "No") for the consent that does not apply to Florets
  const realFetch = window.fetch.bind(window);
  window.fetch = (url, opts) => {
    if (opts && opts.body instanceof URLSearchParams && currentBranch === "florets") opts.body.set("consent2", "N/A");
    return realFetch(url, opts);
  };

  apply();
})();
