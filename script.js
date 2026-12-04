/* =========================================================
   1. PASTE YOUR GOOGLE APPS SCRIPT WEB APP URL BELOW
   (Deploy > New deployment > Web app > copy the URL)
   ========================================================= */
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbwL3BxJOx2wHxzKgbsR55xyxiPmpRVGEf-iF153VcQOkhktxry-z0kiEsLdmewMh2At/exec";

const form = document.getElementById("letterForm");
const errorBox = document.getElementById("formError");
const successBox = document.getElementById("successBox");
const submitRow = document.getElementById("submitRow");
const submitBtn = document.getElementById("submitBtn");
let lastSubmission = null;

/* ---------- branches ---------- */
const BRANCHES = {
  karamtoli: { name: "Bridgeford School Primary Wing, Karamtoli Branch", full: "Bridgeford School Primary Wing, Karamtoli Branch", short: "Primary Wing, Karamtoli Branch" },
  florets:   { name: "Bridgeford Florets School, Upper Bazar",           full: "Bridgeford Florets School, Upper Bazar",           short: "Florets School, Upper Bazar" },
};
const branchScreen = document.getElementById("branchScreen");
const formScreen = document.getElementById("formScreen");
let currentBranch = null;

function showBranch(id) {
  const b = BRANCHES[id];
  if (!b) return showChooser();
  currentBranch = id;
  document.querySelectorAll("[data-branch]").forEach((el) => (el.textContent = b[el.dataset.branch]));
  document.getElementById("branchLabel").textContent = b.name;
  branchScreen.hidden = true;
  formScreen.hidden = false;
  history.replaceState(null, "", "#" + id);
  window.scrollTo(0, 0);
}
function showChooser() {
  currentBranch = null;
  formScreen.hidden = true;
  branchScreen.hidden = false;
  history.replaceState(null, "", location.pathname + location.search);
  window.scrollTo(0, 0);
}
document.querySelectorAll("[data-branch-id]").forEach((btn) =>
  btn.addEventListener("click", () => showBranch(btn.dataset.branchId))
);
document.getElementById("changeBranch").addEventListener("click", () => {
  const hasData = form.querySelector("input:checked") || [...form.querySelectorAll("input[type=text], textarea")].some((el) => el.value.trim());
  if (!hasData || successBox.hidden === false || confirm("Change branch? Details entered so far will be cleared.")) {
    form.reset();
    successBox.hidden = true;
    submitRow.hidden = false;
    showChooser();
  }
});
// direct links: yourpage/#karamtoli or yourpage/#florets
if (location.hash) showBranch(location.hash.slice(1));

// default both dates to today
function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function setDefaultDates() {
  document.getElementById("letterDate").value = today();
  document.getElementById("signDate").value = today();
}
setDefaultDates();
form.addEventListener("reset", () => setTimeout(() => { setDefaultDates(); clearErrors(); }, 0));

const fmtDate = (iso) => (iso ? iso.split("-").reverse().join("/") : "");

function clearErrors() {
  errorBox.hidden = true;
  form.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
}

function validate() {
  clearErrors();
  let bad = [];
  form.querySelectorAll("input[required], textarea[required]").forEach((el) => {
    if (el.type === "radio") return;
    const empty = el.type === "checkbox" ? !el.checked : !el.value.trim();
    if (empty) {
      bad.push(el);
      (el.type === "checkbox" ? el.closest(".tick") : el).classList.add("invalid");
    }
  });
  if (!form.querySelector('input[name="performance"]:checked')) {
    bad.push(form.querySelector('input[name="performance"]'));
    form.querySelectorAll('input[name="performance"]').forEach((r) => r.closest(".tick").classList.add("invalid"));
  }
  if (bad.length) {
    errorBox.textContent = "Please fill every field, tick one performance option and tick all three consent boxes before submitting.";
    errorBox.hidden = false;
    bad[0].scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }
  return true;
}

function collect() {
  const f = new FormData(form);
  const g = (k) => (f.get(k) || "").toString().trim();
  const ref = "BH-" + today().replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  return {
    refNo: ref,
    branch: BRANCHES[currentBranch].name,
    letterDate: fmtDate(g("letterDate")),
    studentName: g("studentName"),
    currentClass: g("currentClass"),
    section: g("section"),
    performance: g("performance"),
    remarks: g("remarks"),
    recommendedClass: g("recommendedClass"),
    session: g("session"),
    consent1: g("consent1") ? "Yes" : "No",
    consent2: g("consent2") ? "Yes" : "No",
    consent3: g("consent3") ? "Yes" : "No",
    branchHead: g("branchHead"),
    signDate: fmtDate(g("signDate")),
  };
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validate()) return;

  if (WEB_APP_URL.includes("PASTE_YOUR")) {
    errorBox.textContent = "Setup needed: add your Google Apps Script Web App URL in script.js.";
    errorBox.hidden = false;
    return;
  }

  const data = collect();
  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting...";
  try {
    // no-cors: the request reaches Apps Script; the response is opaque to the browser
    await fetch(WEB_APP_URL, {
      method: "POST",
      mode: "no-cors",
      body: new URLSearchParams(data),
    });
    lastSubmission = data;
    document.getElementById("refNo").textContent = data.refNo;
    submitRow.hidden = true;
    successBox.hidden = false;
    successBox.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (err) {
    errorBox.textContent = "Could not submit. Check your internet connection and try again.";
    errorBox.hidden = false;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit";
  }
});

document.getElementById("newBtn").addEventListener("click", () => {
  form.reset();
  successBox.hidden = true;
  submitRow.hidden = false;
  lastSubmission = null;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

/* ---------- PDF: same letter, filled values printed on the lines ---------- */
document.getElementById("pdfBtn").addEventListener("click", async () => {
  if (!lastSubmission) return;
  const btn = document.getElementById("pdfBtn");
  btn.disabled = true;
  btn.textContent = "Preparing PDF...";

  const src = document.getElementById("letterBody");
  const clone = src.cloneNode(true);
  const srcControls = src.querySelectorAll("input, textarea");
  const cloneControls = clone.querySelectorAll("input, textarea");

  srcControls.forEach((orig, i) => {
    const c = cloneControls[i];
    let out;
    if (orig.type === "radio" || orig.type === "checkbox") {
      out = document.createElement("span");
      out.className = "box";
      out.textContent = orig.checked ? "\u2713" : "";
    } else if (orig.tagName === "TEXTAREA") {
      out = document.createElement("div");
      out.className = "remarks-out";
      out.textContent = orig.value;
    } else {
      out = document.createElement("span");
      out.className = "val";
      out.textContent = orig.type === "date" ? fmtDate(orig.value) : orig.value;
      if (orig.classList.contains("w-sm")) out.style.minWidth = "60px";
      if (orig.classList.contains("w-md")) out.style.minWidth = "110px";
      if (orig.classList.contains("w-lg") || orig.classList.contains("w-xl")) out.style.minWidth = "220px";
      if (orig.type === "date") out.style.minWidth = "100px";
    }
    c.replaceWith(out);
  });

  const ref = document.createElement("div");
  ref.className = "pdf-ref";
  ref.textContent = "Reference no. " + lastSubmission.refNo;
  clone.appendChild(ref);

  const sheet = document.createElement("div");
  sheet.className = "pdf-sheet";
  sheet.style.cssText = "position:fixed;top:0;left:0;z-index:-1;";
  sheet.appendChild(clone);
  document.body.appendChild(sheet);

  try {
    await document.fonts.ready;
    const safeName = lastSubmission.studentName.replace(/[^\w]+/g, "_");
    await html2pdf()
      .set({
        margin: 0,
        filename: "Transfer_Consent_" + safeName + ".pdf",
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, scrollX: 0, scrollY: 0, windowWidth: 794 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: { mode: "avoid-all" },
      })
      .from(sheet)
      .save();
  } catch (err) {
    alert("Could not create the PDF. Please try again.");
  } finally {
    sheet.remove();
    btn.disabled = false;
    btn.textContent = "Download PDF";
  }
});
