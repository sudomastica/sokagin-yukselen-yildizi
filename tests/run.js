const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const checks = [];

function check(name, condition) {
  checks.push({ name, ok: Boolean(condition) });
}

const html = read("index.html");
const js = read("app.js");
const css = read("style.css");
const manifest = JSON.parse(read("manifest.webmanifest"));

check("Geri bildirim Netlify formu tanımlı", html.includes('name="feedback"') && html.includes('data-netlify="true"'));
check("Manifest başlatma ekranı tanımlı", manifest.start_url === "./" && manifest.display === "standalone");
check("Servis çalışanı kaydı var", js.includes('navigator.serviceWorker.register("./sw.js")'));
check("Gol/asist sınırı tek yardımcıda uygulanıyor", js.includes("match.assists = Math.min(match.assists, match.scoreFor - match.goals)") );
check("Sezon bitişi lig ofsetine göre hesaplanıyor", js.includes("state.week >= (state.leagueOffset || 0) + leagueRoundCount"));
check("Krampon fallback rengi tanımlı", js.includes('BOOT_COLORWAYS["Mavi"]'));
check("Lig lookup önbelleği tanımlı", js.includes("CLUBS_BY_COUNTRY_CACHE") && js.includes("CLUBS_IN_DIVISION_CACHE"));
check("Sıfırlama fonksiyonu render ediyor", js.includes("state = freshState();") && js.includes("openDialogExclusively(document.getElementById(\"start-dialog\")"));
check("Ekran görüntüsü düğmesi kaldırıldı", !html.includes("capture-screenshot") && !js.includes("captureGameScreenshot"));
check("Mobil media sorguları mevcut", css.includes("@media (max-width: 767px)") && css.includes("@media (max-width: 360px)"));

let failed = false;
for (const item of checks) {
  console.log(`${item.ok ? "PASS" : "FAIL"} ${item.name}`);
  if (!item.ok) failed = true;
}
if (failed) process.exit(1);
