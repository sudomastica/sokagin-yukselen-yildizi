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
const sw = read("sw.js");
const server = read("server.js");
const netlify = read("netlify.toml");
const manifest = JSON.parse(read("manifest.webmanifest"));
const leagueSimulation = require("../league-simulation");
const prestigeProfile = js.slice(js.indexOf("function leaguePrestigeProfile()"), js.indexOf("function careerStarRating()"));

check("Geri bildirim Netlify formu tanımlı", html.includes('name="feedback"') && html.includes('data-netlify="true"'));
check("Geri bildirim Ayarlar'ın alt bağlantısı olarak ayrı pencere açıyor", html.includes('id="open-feedback"') && html.includes('id="feedback-dialog"'));
check("Silme ve sıfırlama için tüm kontrolleri olan oyun içi onay penceresi var", ["confirm-dialog", "confirm-title", "confirm-message", "confirm-accept", "confirm-cancel"].every(id => html.includes(`id="${id}"`)) && js.includes("showConfirmationDialog"));
check("Kariyer silme işlemlerinde tarayıcı confirm kullanılmıyor", !js.includes("window.confirm("));
check("Onay penceresi Escape ile kapanıyor", js.includes('event.key !== "Escape" || !confirmationDialog.open'));
check("Kayıt yüklemede başlangıç arketipi tekilleştiriliyor", js.includes("start: archetype") && js.includes("storyTraits: { ...defaults.storyTraits, ...savedTraits, archetype }"));
check("Başlangıç ekranındaki kadro rolü gerçek ilk 11 kuralıyla uyumlu", js.includes('start === "wonderkid" ? "İlk 11 başlangıcı" : "Yedek / rotasyon başlangıcı"'));
check("Hafta ilerleme kilidi hata durumunda serbest bırakılıyor", /advanceWeekCore\(\);\s*\}\s*finally\s*\{\s*advanceWeekInProgress = false;\s*\}/.test(js));
check("Manifest başlatma ekranı tanımlı", manifest.start_url === "./" && manifest.display === "standalone");
check("Manifestte 192 ve 512 PNG uygulama simgeleri var", manifest.icons.some(icon => icon.sizes === "192x192" && icon.type === "image/png") && manifest.icons.some(icon => icon.sizes === "512x512" && icon.type === "image/png"));
check("Servis çalışanı kaydı var", js.includes('navigator.serviceWorker.register("./sw.js")'));
check("Servis çalışanı eski kendi önbelleklerini temizliyor", sw.includes('key.startsWith(CACHE_PREFIX)') && sw.includes('key !== CACHE_NAME'));
check("Çevrimdışı fallback yalnızca sayfa gezinmesinde kullanılıyor", sw.includes('request.mode === "navigate"') && sw.includes('caches.match("./index.html")'));
check("Geri bildirim HTTP hatasında başarı göstermiyor", js.includes("if (!response.ok) throw new Error"));
check("Yerel sunucu yalnızca GET ve HEAD isteklerini kabul ediyor", server.includes('req.method !== "GET" && req.method !== "HEAD"'));
check("Yerel sunucu dotfile ve gizli dizinleri engelliyor", server.includes("segment.startsWith(\".\")"));
check("Penaltı dönüşüm oranı için ayrı olasılık kullanılıyor", js.includes("AVERAGE_PENALTY_CONVERSION_RATE = 0.76"));
check("Kariyer yuvası yüklemesi önceki durumu geri alabiliyor", js.includes("const previousState = state;") && js.includes("state = previousState;"));
check("Gol/asist sınırı tek yardımcıda uygulanıyor", js.includes("match.assists = Math.min(match.assists, match.scoreFor - match.goals)") );
check("Sezon bitişi lig ofsetine göre hesaplanıyor", js.includes("state.week >= (state.leagueOffset || 0) + leagueRoundCount"));
check("Krampon fallback rengi tanımlı", js.includes('BOOT_COLORWAYS["Mavi"]'));
check("Lig lookup önbelleği tanımlı", js.includes("CLUBS_BY_COUNTRY_CACHE") && js.includes("CLUBS_IN_DIVISION_CACHE"));
check("Sıfırlama fonksiyonu render ediyor", js.includes("state = freshState();") && js.includes("openDialogExclusively(document.getElementById(\"start-dialog\")"));
check("Ekran görüntüsü düğmesi kaldırıldı", !html.includes("capture-screenshot") && !js.includes("captureGameScreenshot"));
check("Mobil media sorguları mevcut", css.includes("@media (max-width: 767px)") && css.includes("@media (max-width: 360px)"));
check("Eski kayıtlar sürüm yükseltmesiyle yedekleniyor", js.includes("SAVE_SCHEMA_VERSION = 2") && js.includes("SAVE_MIGRATION_BACKUP_KEY") && js.includes("migrateSavedCareer") && js.includes("version === 1"));
check("Daha yeni kayıt sürümü sessizce yüklenmiyor", js.includes("version > SAVE_SCHEMA_VERSION") && js.includes("Kayıt dosyan korunuyor."));
check("Genel hata ve reddedilmiş Promise yakalanıyor", js.includes('window.addEventListener("error"') && js.includes('window.addEventListener("unhandledrejection"') && js.includes("function reportRuntimeError"));
check("Başlangıç hataları kullanıcıya bildirimle sunuluyor", /function boot\(\)\s*\{\s*try\s*\{\s*initializeApp\(\);\s*\}\s*catch \(error\)\s*\{\s*reportRuntimeError\(error\);/.test(js));
check("Başlangıç ekranından karşılama ekranına dönülebiliyor", html.includes('id="back-to-welcome"') && js.includes('openDialogExclusively(welcome)'));
check("Kapatılabilir pencereler dış alana tıklanınca kapanıyor", html.includes("data-backdrop-close") && js.includes('event.target !== dialog'));
check("Escape tuşu kapatılabilir diyaloglarda doğru sırayı izliyor", js.includes('activeElement instanceof HTMLElement') && js.includes('dialog.id === "start-dialog"'));
check("Klavye odağı görünür ve sayfa değişiminde taşınıyor", css.includes(":focus-visible") && js.includes("pageHeading.focus()") && html.includes('id="page-announcer"'));
check("Acil kredi eşiği metin ve koşulda aynı", js.includes("EMERGENCY_LOAN_BALANCE_LIMIT") && js.includes("state.money > EMERGENCY_LOAN_BALANCE_LIMIT"));
check("Sayfa açıklaması ve JavaScript uyarısı mevcut", html.includes('name="description"') && html.includes("<noscript>"));
check("Dinamik market adedi sabit etiketten kaldırıldı", !html.includes("250+") && !js.includes("250+"));
check("Apple touch icon dosyası önbelleğe alınıyor", html.includes("assets/apple-touch-icon.png") && sw.includes("./assets/apple-touch-icon.png"));
check("Netlify CSP aynı kaynakla sınırlandırılmış", netlify.includes('for = "/*"') && netlify.includes("Content-Security-Policy") && netlify.includes("connect-src 'self'") && netlify.includes("form-action 'self'"));
check("Türkiye dışı üçüncü kademe kariyer başlangıcında kapalı", js.includes("const canChooseThirdTier = country === \"Türkiye\"") && js.includes("thirdTierOption.hidden = !canChooseThirdTier") && !js.includes("tier === 2 && selectedClubCountry !== \"Türkiye\""));
check("İngiltere lig formatı League One ve League Two sırasıyla eşleşiyor", js.includes('{ tier: 2, name: "EFL League One", teams: 24, rounds: 46, promoted: 3, relegated: 4 }') && js.includes('{ tier: 1, name: "EFL League Two", teams: 24, rounds: 46, promoted: 4, relegated: 2 }'));
check("Profesyonel lig adı ülkeye ait format kaydından yedekleniyor", js.includes("LEAGUE_FORMAT_DATA[state.leagueCountry]?.find(item => item.tier === state.proTier)"));
check("Lig maç simülasyonu takım gücü ve ev sahibi avantajını içeriyor", read("league-simulation.js").includes("homeBonus = home ? 0.18 : 0") && read("league-simulation.js").includes("strengthDifference * 0.52"));
check("Maç simülasyonu Node ve tarayıcı ortamlarında kullanılabilir", read("league-simulation.js").includes("root.LeagueSimulation = api") && typeof leagueSimulation.simulateMatch === "function");
check("Takım golleri maç dakikalarında yazılıyor, maç sonunda gizlice eklenmiyor", js.includes("applyTeamGoalsThroughMinute(match, minute)") && js.includes("applyTeamGoalsThroughMinute(match, 90)") && !js.includes("match.scoreFor += Math.max(0, Math.floor(Number(match.teamScoreFor) || 0))"));
check("Kırmızı kart oyuncuyu çıkarıp takım maçını tam süreye tamamlıyor", js.includes("if (match.sentOff)") && js.includes("completeMatchTimeline();"));
check("Oyun içi rastgelelik kariyer kaydına bağlı ve tekrarlanabilir", js.includes("function gameRandom()") && js.includes("randomSeed") && (js.match(/Math\.random\(/g) || []).length === 2);
check("Profesyonel lig prestiji kariyer evresinden önce hesaplanıyor", prestigeProfile.indexOf("if (state.pro)") < prestigeProfile.indexOf('if (state.careerStage === "u19")'));
check("Profesyonel maçlarda lig reytingi güncelleniyor", js.includes("state.stats.streetRating = clamp(state.stats.streetRating +"));
check("Maç sakatlığı bir sonraki maçı kadro dışı bırakabiliyor", js.includes("function applyInjury(matchRelated = false)") && js.includes("injuredWeek") && js.includes("Sakatlığın nedeniyle takımını tribünden destekledin."));
check("Maç enerjisi ve yorgunluğu dakika sayısına göre ölçekleniyor", js.includes("const playingFraction = clamp(minutesPlayed / 90, 0, 1)") && js.includes("match.playerMinutes"));
check("Kırmızı kart oyuncunun kritik anlarını sonlandırıyor", js.includes("if (match.sentOff)") && js.includes("match.moments.length"));
check("Sarı kartlar maçta ikinci kartı ve sezonluk beşinci kartı cezalandırıyor", js.includes("match.yellowCardsThisMatch >= 2") && js.includes("state.yellowCards >= 5") && js.includes("state.yellowCards = 0"));
check("Başarısız çalım sonucu çalıma özgü raporlanıyor", js.includes("Çalım denemen başarısız oldu"));
check("Maç başına en az bir kritik an var ve taktik sayıyı etkiliyor", js.includes("function criticalMomentCount") && js.includes("return clamp(count, 1, maximum)"));
check("Tüketim ürünü aynı haftada ikinci kez kullanılamıyor", js.includes("state.consumableUseWeeks[id] === state.week"));
check("Aksesuar, kıyafet ve bakım bonusu başarı hesabına katılıyor", js.includes("function equippedSupportBonus()") && js.includes("successChance += equippedSupportBonus() * 0.004"));
check("Profesyonel kariyerde mahalle planları ve kurye vardiyası kapanıyor", js.includes('!["work", "street", "study"].includes(plan.id)') && js.includes("state.pro || state.professionalAcademy) { toast(\"Profesyonel kariyerde kurye vardiyası yapamazsın.\")"));
check("Menajer geliri süresiz değil ve sponsorlukta süre/komisyon var", js.includes("commissionRate: 0.1") && js.includes("state.money += state.contract.salary + activeSponsorPay"));
check("Yaş takvimi lig sezonundan bağımsız 52 haftada ilerliyor", js.includes("if (state.ageWeeks >= 52)") && (js.match(/state\.player\.age = Math\.min\(40, state\.player\.age \+ 1\);/g) || []).length === 1);
check("Hikâye olayları yakın geçmişten sonra yeniden kullanılabiliyor", js.includes("state.storyHistory.slice(-12).includes(event.id)") && js.includes("state.storyHistory = state.storyHistory.slice(-12)"));
check("Hata sonrası son güvenli durum geri yüklenip otomatik kayıt duruyor", js.includes("state = JSON.parse(lastStableStateSnapshot)") && js.includes("runtimeRecoveryRequired = true"));
check("Geliştirme sunucusunda servis çalışanı devre dışı", js.includes("const isLocalDevelopment") && js.includes("registration.unregister()"));
check("Servis çalışanı güncellemesi kullanıcı onayıyla etkinleşiyor", sw.includes("SKIP_WAITING") && sw.includes("self.skipWaiting()") && html.includes("Şimdi güncelle"));
check("Yerel sunucu host seçeneği ve gzip sunumu var", server.includes('process.env.HOST || "127.0.0.1"') && server.includes("createGzip"));
check("Geri bildirim formu gizlilik ve gerçek yerel hata mesajını gösteriyor", html.includes("Netlify Forms üzerinden geri bildirim amacıyla gönderilir") && js.includes("Yerel sunucu geri bildirim almaz (HTTP 405)"));
check("Uygulama resmî kulüp/lig/marka bağlantısı olmadığını bildiriyor", html.includes("Resmî futbol kulüpleri, ligler veya markalarla bağlantılı değildir."));
check("Otomatik CI kontrolleri ve temiz yayın klasörü yapılandırılmış", fs.existsSync(path.join(root, ".github", "workflows", "check.yml")) && read("build.js").includes("fs.rmSync(path.join(output, entry.name)"));

let failed = false;
for (const item of checks) {
  console.log(`${item.ok ? "PASS" : "FAIL"} ${item.name}`);
  if (!item.ok) failed = true;
}
if (failed) process.exit(1);
require("./league-simulation");
