const FAMILIAR_INTERVAL = 7;
const learningTiers = [
  {key:'unseen', label:'未練習', detail:'還沒有完成練習'},
  {key:'repeat', label:'要再練', detail:'下次間隔不超過 1 天'},
  {key:'growing', label:'練習中', detail:'下次間隔 2～6 天'},
  {key:'familiar', label:'已熟悉', detail:'下次間隔至少 7 天'}
];
let learningStatsRange = 7;
let learningStatsDate = '';

function learningCardCounts(cards) {
  const counts = {unseen:0, repeat:0, growing:0, familiar:0, practiced:0};
  for (const {due, interval, reps} of cards) {
    if (!(due > 0 || interval > 0 || reps > 0)) {
      counts.unseen++;
      continue;
    }
    counts.practiced++;
    if (interval >= FAMILIAR_INTERVAL) counts.familiar++;
    else if (interval > 1) counts.growing++;
    else counts.repeat++;
  }
  return counts;
}

function dailyPracticeSeries(history, endDay, length) {
  const end = Date.parse(endDay + 'T00:00:00Z');
  // Work with calendar dates so crossing a month or a daylight-saving change
  // still moves through one history key at a time.
  return Array.from({length}, (_, index) => {
    const date = new Date(end - (length - 1 - index) * 86_400_000).toISOString().slice(0, 10);
    return {date, count:history[date] || 0};
  });
}

function shortPracticeDate(date) {
  return `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
}

function dailyPracticeFigure(series) {
  const highest = Math.max(...series.map(({count}) => count));
  const scale = Math.max(4, Math.ceil(highest / 4) * 4);
  const dateLabels = series.length === 7 ? [0, 1, 2, 3, 4, 5, 6] : [0, 7, 14, 21, 29];
  const initial = series.find(entry => entry.date === learningStatsDate) ?? series.at(-1);
  return `<figure class="learning-figure" aria-label="每日練習次數">
    <div class="learning-chart" style="--days:${series.length}">
      <div class="learning-axis" aria-hidden="true">${[4, 3, 2, 1, 0].map(tick => `<span>${tick * scale / 4}</span>`).join('')}</div>
      <div class="learning-bars">
        ${series.map(({date, count}) => `<button type="button" class="learning-bar" data-practice-date="${date}" data-count="${count}"
          aria-label="${shortPracticeDate(date)}，練習 ${count} 次" aria-pressed="${date === initial.date}"
          onclick="selectLearningDay(this.dataset.practiceDate)">
          <span aria-hidden="true" style="--bar-height:${count / scale * 100}%"></span>
        </button>`).join('')}
      </div>
      <div class="learning-dates" aria-hidden="true">
        ${dateLabels.map(index => `<span style="grid-column:${index + 1}">${shortPracticeDate(series[index].date)}</span>`).join('')}
      </div>
    </div>
    <figcaption class="learning-day-detail">
      <button type="button" id="learning-prev-day" aria-label="前一天" onclick="stepLearningDay(-1)">‹</button>
      <output id="learning-day-output" aria-live="polite"></output>
      <button type="button" id="learning-next-day" aria-label="後一天" onclick="stepLearningDay(1)">›</button>
    </figcaption>
  </figure>`;
}

function selectLearningDay(date) {
  const buttons = Array.from(document.querySelectorAll('[data-practice-date]'));
  const index = buttons.findIndex(button => button.dataset.practiceDate === date);
  if (index === -1) return;
  learningStatsDate = date;
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.practiceDate === date));
  const count = Number(buttons[index].dataset.count);
  document.getElementById('learning-day-output').textContent = `${shortPracticeDate(date)} · 練習 ${count.toLocaleString('zh-TW')} 次`;
  document.getElementById('learning-prev-day').disabled = index === 0;
  document.getElementById('learning-next-day').disabled = index === buttons.length - 1;
}

function stepLearningDay(offset) {
  const dates = Array.from(document.querySelectorAll('[data-practice-date]'), button => button.dataset.practiceDate);
  const index = dates.indexOf(learningStatsDate);
  const nextDate = dates[index + offset];
  if (index >= 0 && nextDate) selectLearningDay(nextDate);
}

function setLearningStatsRange(range) {
  if (range === learningStatsRange || ![7,30].includes(range)) return;
  learningStatsRange = range;
  renderLearningStats();
  document.querySelector(`[data-learning-range="${range}"]`)?.focus({preventScroll:true});
}

function renderLearningStats() {
  const today = day();
  const cards = learningCardCounts(db.cards);
  const series = dailyPracticeSeries(db.history, today, learningStatsRange);
  const activeDays = series.filter(({count}) => count > 0).length;
  const total = series.reduce((sum, {count}) => sum + count, 0);
  const number = value => value.toLocaleString('zh-TW');
  app.innerHTML = `<div class="learning-stats">
    <h1>學習統計</h1>
    <div class="learning-totals">
      <section class="panel learning-total">
        <h2>今日練習</h2>
        <strong>${number(series.at(-1).count)}<small> 次</small></strong>
      </section>
      <section class="panel learning-total">
        <h2>已練過的單字</h2>
        <strong>${number(cards.practiced)}<small>／ ${number(db.cards.length)} 張</small></strong>
      </section>
      <section class="panel learning-total">
        <h2>已熟悉</h2>
        <strong>${number(cards.familiar)}<small> 張</small></strong>
      </section>
    </div>
    <div class="learning-charts">
      <section class="panel learning-panel" aria-labelledby="learning-practice-title">
        <div class="learning-panel-heading">
          <h2 id="learning-practice-title">每日練習</h2>
          <div class="learning-period" role="group" aria-label="統計期間">
            ${[7,30].map(range => `<button type="button" data-learning-range="${range}"
              aria-pressed="${learningStatsRange === range}" onclick="setLearningStatsRange(${range})">近 ${range} 天</button>`).join('')}
          </div>
        </div>
        <p class="learning-chart-note">${total ? `共 ${number(total)} 次 · 練習了 ${number(activeDays)} 天` : '這段期間還沒有練習紀錄。'}</p>
        ${dailyPracticeFigure(series)}
        <p class="learning-rule">每完成一張字卡算一次，再練同一張也會計入。</p>
      </section>
      <section class="panel learning-panel" aria-labelledby="learning-familiarity-title">
        <div class="learning-panel-heading"><h2 id="learning-familiarity-title">熟悉程度</h2></div>
        <p class="learning-chart-note">${db.cards.length ? '目前收藏的字卡' : '加入字卡並練習後，就能看到熟悉程度。'}</p>
        <div class="learning-distribution" aria-hidden="true">
          ${learningTiers.filter(({key}) => cards[key] > 0).map(({key}) =>
            `<span class="learning-tier-${key}" style="flex:${cards[key]}"></span>`).join('')}
        </div>
        <ul class="learning-legend">
          ${learningTiers.map(({key, label, detail}) => `<li>
            <span class="learning-tier-mark learning-tier-${key}" aria-hidden="true"></span>
            <span>${label}<small>${detail}</small></span>
            <strong>${number(cards[key])}<small> 張</small></strong>
          </li>`).join('')}
        </ul>
        <p class="learning-rule">熟悉程度會隨每次練習後的複習間隔更新。</p>
      </section>
    </div>
  </div>`;
  selectLearningDay(series.some(entry => entry.date === learningStatsDate) ? learningStatsDate : today);
}
