const assert = require("assert");
const { simulateMatch, createRandom, createGoalSchedule } = require("../league-simulation");

const samples = 10000;
let totalGoals = 0;
let homeGoals = 0;
let awayGoals = 0;
let strongHomeWins = 0;
let levelHomeWins = 0;
let levelAwayWins = 0;

for (let index = 0; index < samples; index++) {
  const level = simulateMatch("Orta Sıra FK", "Başka FK", {
    homeStrength: 72,
    awayStrength: 72
  });
  totalGoals += level.homeScore + level.awayScore;
  homeGoals += level.homeScore;
  awayGoals += level.awayScore;
  if (level.homeScore > level.awayScore) levelHomeWins++;
  if (level.homeScore < level.awayScore) levelAwayWins++;

  const mismatch = simulateMatch("Güçlü FK", "Mütevazı FK", {
    homeStrength: 90,
    awayStrength: 60
  });
  if (mismatch.homeScore > mismatch.awayScore) strongHomeWins++;
}

const averageGoals = totalGoals / samples;
assert(averageGoals >= 1.4 && averageGoals <= 3.4, `Gol ortalaması gerçekçi aralıkta olmalı: ${averageGoals}`);
assert(homeGoals > awayGoals, "Eşit güçte ev sahibi avantajı gol üretimine yansımalı");
assert(levelHomeWins > levelAwayWins, "Eşit güçte ev sahibi galibiyetleri deplasman galibiyetlerinden fazla olmalı");
assert(strongHomeWins / samples > 0.6, "Güç farkı güçlü takım lehine belirgin sonuç üretmeli");
const firstSeeded = simulateMatch("Galatasaray", "Fenerbahçe", { random: createRandom("season-1-round-1") });
const secondSeeded = simulateMatch("Galatasaray", "Fenerbahçe", { random: createRandom("season-1-round-1") });
assert.deepStrictEqual(firstSeeded, secondSeeded, "Aynı tohum aynı simülasyon sonucunu vermeli");

const goalSchedule = createGoalSchedule(3, 2, {
  startMinute: 20,
  endMinute: 65,
  random: createRandom("goal-timeline")
});
assert.strictEqual(goalSchedule.length, 5, "Takımın üretilen tüm golleri maç zaman çizelgesine eklenmeli");
assert.strictEqual(goalSchedule.filter(goal => goal.side === "for").length, 3, "Takım golleri korunmalı");
assert.strictEqual(goalSchedule.filter(goal => goal.side === "against").length, 2, "Rakip golleri korunmalı");
assert(goalSchedule.every(goal => goal.minute >= 20 && goal.minute <= 65), "Gol dakikaları verilen maç aralığında olmalı");
assert(goalSchedule.every((goal, index) => index === 0 || goal.minute >= goalSchedule[index - 1].minute), "Gol olayları dakika sırasına konmalı");

console.log(`PASS ${samples * 2} maçlık gol dağılımı, ev sahibi avantajı ve güç farkı (${averageGoals.toFixed(2)} gol/maç)`);
