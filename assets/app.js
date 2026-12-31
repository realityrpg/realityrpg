// 現実直視RPG v2.0 メインアプリケーション
window.RealityApp = (() => {
  const STORAGE_KEY = 'realityrpg_v2_progress';
  const QUEST_IDS = ['world-life', 'tax', 'mortgage', 'income', 'fixed', 'retirement', 'education'];

  let progress = loadProgress();
  let activeSkills = {
    mortgage: new Set(),
    income: new Set(),
    fixed: new Set(),
    tax: new Set()
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { cleared: [] };
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {}
  }

  function markQuestCleared(id) {
    if (!progress.cleared.includes(id)) {
      progress.cleared.push(id);
      saveProgress();
      updateAdventurerStatus();
    }
  }

  function updateAdventurerStatus() {
    const count = progress.cleared.length;
    const total = QUEST_IDS.length;
    const lv = 1 + count;
    const pct = Math.round((count / total) * 100);

    const titles = [
      '村人（現実をまだ知らない）',
      '見習い戦士（現実の一端を目撃）',
      '家計の冒険者（数字と向き合い始めた）',
      '資産防衛ナイト（対策スキル習得）',
      '統計の賢者（公的データを使いこなす）',
      '現実直視マスター（全クエスト制覇！）',
      '伝説のリアル攻略王（完全制覇！）'
    ];
    const title = titles[Math.min(count, titles.length - 1)];

    const lvEl = document.getElementById('adv-lv');
    const titleEl = document.getElementById('adv-title');
    const countEl = document.getElementById('adv-count');
    const barEl = document.getElementById('adv-xp-bar');
    if (lvEl) lvEl.textContent = `Lv.${lv}`;
    if (titleEl) titleEl.textContent = title;
    if (countEl) countEl.textContent = `${count} / ${total}`;
    if (barEl) barEl.style.width = `${pct}%`;

    QUEST_IDS.forEach(id => {
      const badge = document.getElementById(`badge-clear-${id}`);
      if (badge) {
        const isCleared = progress.cleared.includes(id);
        badge.textContent = isCleared ? '✅ クリア済' : '⚔ 未挑戦';
        badge.className = isCleared ? 'tag tag-emerald' : 'tag';
      }
    });
  }

  // Navigation
  function navigate(viewId) {
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    const target = document.getElementById(`view-${viewId}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });

    const navLinks = document.getElementById('nav-links');
    if (navLinks) navLinks.classList.remove('open');

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (viewId === 'world-life' && window.WorldLifeGame) {
      window.WorldLifeGame.render();
    } else if (viewId === 'tax') {
      calcTax();
      markQuestCleared('tax');
    } else if (viewId === 'mortgage') {
      calcMortgage();
      markQuestCleared('mortgage');
    } else if (viewId === 'income') {
      calcIncome();
      markQuestCleared('income');
    } else if (viewId === 'fixed') {
      calcFixed();
      markQuestCleared('fixed');
    } else if (viewId === 'retirement') {
      calcRetirement();
      markQuestCleared('retirement');
    } else if (viewId === 'education') {
      calcEducation();
      markQuestCleared('education');
    }
  }

  function toggleMobileMenu() {
    const navLinks = document.getElementById('nav-links');
    if (navLinks) navLinks.classList.toggle('open');
  }

  function triggerShake(elId) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.classList.remove('hit-shake');
    void el.offsetWidth;
    el.classList.add('hit-shake');
  }

  function hpClass(hp) {
    if (hp >= 65) return 'hp-high';
    if (hp >= 35) return 'hp-mid';
    return 'hp-low';
  }

  // =========================
  // ⚡ 3秒・日本人生ガチャ（トップ最上部バズ導線）
  // =========================
  let lastQuickGacha = null;
  function rollQuickGacha() {
    const regions = window.REALITY_STATS.regions;
    const region = regions[Math.floor(Math.random() * regions.length)];
    const fList = window.REALITY_STATS.familyTiers;
    const family = fList[Math.floor(Math.random() * fList.length)];
    const jobs = window.REALITY_STATS.jobs;
    const job = jobs[Math.floor(Math.random() * jobs.length)];
    const estSalary = Math.round(region.avgSalary * job.mult);
    const estNetLife = Math.round((estSalary * 0.78 * 38) / 100) / 10; // 億円目安
    const hensachi = Math.min(76, Math.max(38, (44 + (estSalary - 450) * 0.045 + (family.startMoney * 0.03) - (region.costIndex - 1) * 8))).toFixed(1);

    lastQuickGacha = { region, family, job, estSalary, estNetLife, hensachi };
    const el = document.getElementById('quick-gacha-result');
    if (!el) return;
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <div style="font-size:0.8rem; color:var(--gold); font-weight:700; margin-bottom:4px;">⚡ あなたの日本人生ガチャ結果</div>
          <div style="font-size:1.15rem; font-weight:700; margin-bottom:4px;">
            ${region.icon} ${region.name} × ${family.label} × ${job.icon}${job.name}
          </div>
          <div style="font-size:0.88rem; color:var(--text-secondary);">
            推定年収 <strong>${estSalary}万円</strong> ／ 生涯手取り予測 <strong>約${estNetLife}億円</strong> ／ スタート偏差値 <strong style="color:var(--gold);">${hensachi}</strong>
          </div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="WorldLifeGame.startWithPreset('${region.name}','${family.id}','${job.id}')">▶ この人生をプレイ</button>
          <button class="btn btn-secondary btn-sm" onclick="RealityApp.shareQuickGacha()">𝕏 シェア</button>
        </div>
      </div>
    `;
  }

  function shareQuickGacha() {
    if (!lastQuickGacha) return;
    const g = lastQuickGacha;
    const text = `【3秒・日本人生ガチャ】\n${g.region.icon}${g.region.name} × ${g.family.label} × ${g.job.icon}${g.job.name} を引いた！\n推定年収${g.estSalary}万円／スタート偏差値${g.hensachi}\n#現実直視RPG #日本人生ガチャ`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent('https://realityrpg.pages.dev/')}`, '_blank');
  }

  // =========================
  // 💸 手取りの現実（税金・社保スライム診断）
  // =========================
  function calcTax() {
    const gross = Number(document.getElementById('t-gross').value); // 万円
    document.getElementById('t-gross-val').textContent = `${gross.toLocaleString()}万円`;

    // 日本の概算モデル（社会保険料約15% + 所得税累進 + 住民税10%）
    const shaho = Math.round(gross * 0.148);
    const taxable = Math.max(0, gross - shaho - 160);
    let incomeTax = 0;
    if (taxable <= 195) incomeTax = taxable * 0.05;
    else if (taxable <= 330) incomeTax = taxable * 0.10 - 9.75;
    else if (taxable <= 695) incomeTax = taxable * 0.20 - 42.75;
    else if (taxable <= 900) incomeTax = taxable * 0.23 - 63.6;
    else incomeTax = taxable * 0.33 - 153.6;
    incomeTax = Math.max(0, Math.round(incomeTax));
    const residentTax = Math.max(0, Math.round(taxable * 0.10));

    let totalTax = shaho + incomeTax + residentTax;
    const sk = activeSkills.tax;
    let saved = 0;
    if (sk.has('ideco')) saved += Math.round(Math.min(27.6, gross * 0.03) * 0.25);
    if (sk.has('furusato')) saved += Math.round(Math.min(15, gross * 0.012));
    totalTax = Math.max(0, totalTax - saved);

    const net = Math.max(0, gross - totalTax);
    const takeHomePct = Math.round((net / Math.max(1, gross)) * 100);
    const monthlyNet = Math.round((net * 10000) / 12);

    document.getElementById('t-hp-text').textContent = `手取り率 ${takeHomePct}%`;
    const bar = document.getElementById('t-hp-bar');
    bar.style.width = `${takeHomePct}%`;
    bar.className = `bar-fill ${hpClass(takeHomePct)}`;

    document.getElementById('t-net').textContent = `${net.toLocaleString()}万円`;
    document.getElementById('t-monthly').textContent = `${monthlyNet.toLocaleString()}円`;
    document.getElementById('t-shaho').textContent = `-${shaho.toLocaleString()}万円`;
    document.getElementById('t-tax').textContent = `-${(incomeTax + residentTax).toLocaleString()}万円`;

    document.getElementById('t-title').textContent = takeHomePct <= 72 ? '累進課税の洗礼を受ける高所得勇者' : takeHomePct <= 78 ? '社保スライムに削られる現役戦士' : '手取り率を死守する堅実市民';
    document.getElementById('t-dialogue').textContent = `額面 ${gross}万円のうち、年間 ${totalTax}万円（月約${Math.round(totalTax * 10000 / 12).toLocaleString()}円）が税金・社会保険料として引かれている！${saved > 0 ? `（節税スキルで年約+${saved}万円を防衛中！）` : '下の節税スキルで反撃しよう。'}`;
  }

  // =========================
  // 今日の現実イベントガチャ
  // =========================
  function drawDailyEvent() {
    const list = window.REALITY_STATS.dailyEvents;
    const ev = list[Math.floor(Math.random() * list.length)];
    const box = document.getElementById('daily-event-result');
    if (!box) return;
    box.innerHTML = `
      <div style="display:flex; align-items:flex-start; gap:14px;">
        <div style="font-size:2.4rem; line-height:1;">${ev.icon}</div>
        <div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
            <strong style="font-size:1.05rem;">${ev.title}</strong>
            <span class="tag ${ev.type === 'good' ? 'tag-emerald' : 'tag-crimson'}">${ev.impact}</span>
          </div>
          <p style="margin:0; font-size:0.88rem; color:var(--text-secondary);">${ev.detail}</p>
        </div>
      </div>
    `;
  }

  // =========================
  // 1. 住宅ローン耐久クエスト
  // =========================
  function toggleSkill(quest, skillId, btnEl) {
    const set = activeSkills[quest];
    if (set.has(skillId)) set.delete(skillId);
    else set.add(skillId);
    if (btnEl) btnEl.classList.toggle('active', set.has(skillId));

    if (quest === 'mortgage') { triggerShake('mortgage-monster'); calcMortgage(); }
    if (quest === 'income') { triggerShake('income-monster'); calcIncome(); }
    if (quest === 'fixed') { triggerShake('fixed-monster'); calcFixed(); }
    if (quest === 'tax') { triggerShake('tax-monster'); calcTax(); }
  }

  function pmt(principalMan, annualRatePct, years) {
    const P = principalMan * 10000;
    const r = (annualRatePct / 100) / 12;
    const n = years * 12;
    if (r === 0) return P / n;
    return (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  }

  function calcMortgage() {
    let loan = Number(document.getElementById('m-loan').value);
    const years = Number(document.getElementById('m-years').value);
    let rate = Number(document.getElementById('m-rate').value);
    const income = Number(document.getElementById('m-income').value);

    document.getElementById('m-loan-val').textContent = `${loan.toLocaleString()}万円`;
    document.getElementById('m-years-val').textContent = `${years}年`;
    document.getElementById('m-rate-val').textContent = `${rate.toFixed(2)}%`;
    document.getElementById('m-income-val').textContent = `${income.toLocaleString()}万円`;

    // スキル効果適用
    const sk = activeSkills.mortgage;
    let rateShock = 1.0;
    if (sk.has('refinance')) rate = Math.max(0.2, rate - 0.25);
    if (sk.has('prepay')) loan = Math.max(500, loan - 300);
    if (sk.has('fixed')) rateShock = 0.0; // 固定金利化で金利上昇を無効化

    const curMonthly = Math.round(pmt(loan, rate, years));
    const up10Monthly = Math.round(pmt(loan, rate + rateShock, years));
    const diff10TotalMan = Math.round(((up10Monthly - curMonthly) * years * 12) / 10000);
    const up15Monthly = Math.round(pmt(loan, rate + (rateShock === 0 ? 0 : 1.5), years));
    const diff15TotalMan = Math.round(((up15Monthly - curMonthly) * years * 12) / 10000);

    const burdenPct = ((up10Monthly * 12) / (income * 10000)) * 100;
    const hp = Math.max(0, Math.min(100, Math.round(105 - burdenPct * 2.1)));

    document.getElementById('m-hp-text').textContent = `${hp} / 100`;
    const bar = document.getElementById('m-hp-bar');
    bar.style.width = `${hp}%`;
    bar.className = `bar-fill ${hpClass(hp)}`;

    document.getElementById('m-cur-monthly').textContent = `${curMonthly.toLocaleString()}円`;
    document.getElementById('m-up10-monthly').textContent = `${up10Monthly.toLocaleString()}円`;
    document.getElementById('m-diff10-total').textContent = `+${diff10TotalMan.toLocaleString()}万円`;
    document.getElementById('m-diff15-total').textContent = `+${diff15TotalMan.toLocaleString()}万円`;

    let title = '金利魔王を退けた堅実勇者';
    let msg = `金利上昇時の返済負担率は ${burdenPct.toFixed(1)}%。安全圏を維持している！`;
    if (hp < 35) {
      title = '金利上昇で瀕死の勇者';
      msg = `【GAME OVER寸前】返済負担率 ${burdenPct.toFixed(1)}%！手取りの大部分がローンに消える危険水域だ。下の対策コマンドを発動して反撃せよ！`;
    } else if (hp < 65) {
      title = '金利の波に揺れる戦士';
      msg = `【WARNING】返済負担率 ${burdenPct.toFixed(1)}%。教育費やインフレと重なると家計HPが一気に削られる。`;
    }
    document.getElementById('m-title').textContent = title;
    document.getElementById('m-dialogue').textContent = msg;
  }

  // =========================
  // 2. 生涯年収インフレクエスト
  // =========================
  function calcIncome() {
    const age = Number(document.getElementById('i-age').value);
    let salary = Number(document.getElementById('i-salary').value);
    const infl = Number(document.getElementById('i-infl').value) / 100;
    let invest = Number(document.getElementById('i-invest').value);

    document.getElementById('i-age-val').textContent = `${age}歳`;
    document.getElementById('i-salary-val').textContent = `${salary.toLocaleString()}万円`;
    document.getElementById('i-infl-val').textContent = `${(infl * 100).toFixed(1)}%`;
    document.getElementById('i-invest-val').textContent = `${invest}万円/月`;

    const sk = activeSkills.income;
    if (sk.has('career')) salary += 80;
    if (sk.has('sidejob')) salary += 50;
    if (sk.has('nisa')) invest += 3;

    const yearsLeft = Math.max(1, 65 - age);
    let nominalTotal = 0;
    let realTotal = 0;
    for (let y = 0; y < yearsLeft; y++) {
      const s = salary * Math.pow(1.01, y);
      nominalTotal += s;
      realTotal += s / Math.pow(1 + infl, y);
    }
    const loss = Math.round(nominalTotal - realTotal);

    // 積立投資の将来価値（年利4%実質ベース簡易計算）
    const r = 0.04 / 12;
    const months = yearsLeft * 12;
    const investFuture = Math.round((invest * ((Math.pow(1 + r, months) - 1) / r)));

    const lossRatio = loss / Math.max(1, nominalTotal);
    const shieldBonus = Math.min(35, Math.round(investFuture / 100));
    const hp = Math.max(5, Math.min(100, Math.round(80 - lossRatio * 140 + shieldBonus)));

    document.getElementById('i-hp-text').textContent = `${hp} / 100`;
    const bar = document.getElementById('i-hp-bar');
    bar.style.width = `${hp}%`;
    bar.className = `bar-fill ${hpClass(hp)}`;

    document.getElementById('i-nominal').textContent = `${Math.round(nominalTotal).toLocaleString()}万円`;
    document.getElementById('i-loss').textContent = `-${loss.toLocaleString()}万円`;
    document.getElementById('i-invest-future').textContent = `+${investFuture.toLocaleString()}万円`;
    document.getElementById('i-vs-avg').textContent = salary >= 478 ? `全国平均+${salary - 478}万円` : `全国平均-${478 - salary}万円`;

    let title = 'インフレを乗りこなす資産賢者';
    let msg = `インフレによる目減り -${loss.toLocaleString()}万円に対し、投資と収入UPで十分に防衛できている！`;
    if (hp < 40) {
      title = '現金が目減りし続ける給与戦士';
      msg = `【DANGER】何もしないと実質価値が ${loss.toLocaleString()}万円も吹き飛ぶ！対策スキルをONにして反撃しよう。`;
    } else if (hp < 70) {
      title = 'じわじわ削られる給与戦士';
      msg = `【WARNING】名目年収は増えても、物価上昇で購買力が削られている。積立投資か年収UPの併用がカギ。`;
    }
    document.getElementById('i-title').textContent = title;
    document.getElementById('i-dialogue').textContent = msg;
  }

  // =========================
  // 3. 固定費討伐クエスト（既存バグ修正済）
  // =========================
  function calcFixed() {
    let mobile = Number(document.getElementById('f-mobile').value);
    let wifi = Number(document.getElementById('f-wifi').value);
    let sub = Number(document.getElementById('f-sub').value);
    let ins = Number(document.getElementById('f-ins').value);
    let other = Number(document.getElementById('f-other').value);

    document.getElementById('f-mobile-val').textContent = `${mobile.toLocaleString()}円`;
    document.getElementById('f-wifi-val').textContent = `${wifi.toLocaleString()}円`;
    document.getElementById('f-sub-val').textContent = `${sub.toLocaleString()}円`;
    document.getElementById('f-ins-val').textContent = `${ins.toLocaleString()}円`;
    document.getElementById('f-other-val').textContent = `${other.toLocaleString()}円`;

    const sk = activeSkills.fixed;
    let savedMonthly = 0;
    if (sk.has('sim')) { const cut = Math.min(mobile, 5000); mobile -= cut; savedMonthly += cut; }
    if (sk.has('sub')) { const cut = Math.min(sub, 2500); sub -= cut; savedMonthly += cut; }
    if (sk.has('ins')) { const cut = Math.min(ins, 8000); ins -= cut; savedMonthly += cut; }

    const monthlyTotal = mobile + wifi + sub + ins + other;
    const yearly = monthlyTotal * 12;
    const tenYear = yearly * 10;

    const enemies = [
      { name: 'スマホ通信費', val: mobile },
      { name: '光回線・Wi-Fi', val: wifi },
      { name: 'サブスク軍団', val: sub },
      { name: '保険料ゴーレム', val: ins },
      { name: 'その他固定費', val: other }
    ].sort((a, b) => b.val - a.val);

    const hp = Math.max(0, Math.min(100, Math.round(100 - (monthlyTotal / 650))));
    document.getElementById('f-hp-text').textContent = `${hp} / 100`;
    const bar = document.getElementById('f-hp-bar');
    bar.style.width = `${hp}%`;
    bar.className = `bar-fill ${hpClass(hp)}`;

    document.getElementById('f-monthly').textContent = `${monthlyTotal.toLocaleString()}円`;
    document.getElementById('f-yearly').textContent = `${yearly.toLocaleString()}円`;
    document.getElementById('f-10yr').textContent = `${Math.round(tenYear / 10000).toLocaleString()}万円`;
    document.getElementById('f-boss').textContent = `${enemies[0].name} (${enemies[0].val.toLocaleString()}円)`;

    // 統計比較（既存サイトの矛盾バグを完全修正）
    const commTotal = mobile + wifi;
    const avgComm = 11780;
    const diffComm = commTotal - avgComm;
    const statNote = diffComm > 0
      ? `通信費合計は ${commTotal.toLocaleString()}円で、総務省「家計調査」の全国平均（11,780円）より ${diffComm.toLocaleString()}円高い。格安SIM等で討伐の余地あり！`
      : `通信費合計は ${commTotal.toLocaleString()}円で、全国平均（11,780円）より ${Math.abs(diffComm).toLocaleString()}円低い。見事に討伐できている！`;
    document.getElementById('f-stat-compare').textContent = statNote;

    const saveMsg = savedMonthly > 0
      ? `⚔ 装備効果発動！月 ${savedMonthly.toLocaleString()}円（10年で ${Math.round(savedMonthly * 120 / 10000).toLocaleString()}万円）のダメージをカット中！`
      : `最大の敵は「${enemies[0].name}」。下の討伐装備をONにして固定費モンスターを撃破しよう！`;
    document.getElementById('f-dialogue').textContent = saveMsg;
    document.getElementById('f-title').textContent = hp >= 70 ? '固定費スレイヤー（優秀）' : hp >= 40 ? 'モンスターに囲まれ中（要注意）' : '固定費にHPを吸われ続ける旅人';
  }

  // =========================
  // 4. 老後資金ダンジョン（Canvasグラフ付）
  // =========================
  function calcRetirement() {
    const age = Number(document.getElementById('r-age').value);
    const asset = Number(document.getElementById('r-asset').value);
    const monthly = Number(document.getElementById('r-monthly').value);
    const yieldPct = Number(document.getElementById('r-yield').value) / 100;
    const withdraw = Number(document.getElementById('r-withdraw').value);

    document.getElementById('r-age-val').textContent = `${age}歳`;
    document.getElementById('r-asset-val').textContent = `${asset.toLocaleString()}万円`;
    document.getElementById('r-monthly-val').textContent = `${monthly}万円/月`;
    document.getElementById('r-yield-val').textContent = `${(yieldPct * 100).toFixed(1)}%`;
    document.getElementById('r-withdraw-val').textContent = `${withdraw}万円/月`;

    const points = [];
    let bal = asset;
    let at65 = asset;
    let at90 = 0;
    let zeroAge = null;

    for (let a = age; a <= 95; a++) {
      points.push({ age: a, val: Math.round(bal) });
      if (a === 65) at65 = Math.round(bal);
      if (a === 90) at90 = Math.round(bal);
      if (bal < 0 && zeroAge === null) zeroAge = a;

      if (a < 65) {
        bal = bal * (1 + yieldPct) + monthly * 12;
      } else {
        bal = bal * (1 + yieldPct * 0.5) - withdraw * 12;
      }
    }

    const hp = zeroAge === null ? 90 : zeroAge >= 90 ? 75 : Math.max(0, Math.min(70, Math.round((zeroAge - 65) * 2.5)));
    document.getElementById('r-hp-text').textContent = `${hp} / 100`;
    const bar = document.getElementById('r-hp-bar');
    bar.style.width = `${hp}%`;
    bar.className = `bar-fill ${hpClass(hp)}`;

    document.getElementById('r-at65').textContent = `${at65.toLocaleString()}万円`;
    document.getElementById('r-at90').textContent = `${at90.toLocaleString()}万円`;
    document.getElementById('r-zero-age').textContent = zeroAge === null ? '95歳でも残る' : `${zeroAge}歳ごろ`;

    document.getElementById('r-title').textContent = hp >= 75 ? '老後ダンジョン完全攻略（盤石）' : hp >= 40 ? '老後サバイバー（要対策）' : '老後破綻ルート突入中（危険）';
    document.getElementById('r-dialogue').textContent = zeroAge === null
      ? `95歳時点でも資産が残る盤石の布陣！長寿リスクを完全に攻略している。`
      : `【警告】このペースだと ${zeroAge}歳ごろに資産が尽きる見込み。積立額を増やすか、65歳以降の取り崩し額を調整しよう。`;

    drawRetirementChart(points);
  }

  function drawRetirementChart(points) {
    const canvas = document.getElementById('retirement-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 56, padR = 16, padT = 18, padB = 30;
    const vals = points.map(p => p.val);
    const maxV = Math.max(1000, ...vals);
    const minV = Math.min(0, ...vals);
    const rangeV = Math.max(1, maxV - minV);

    const toX = idx => padL + (idx / Math.max(1, points.length - 1)) * (w - padL - padR);
    const toY = val => padT + ((maxV - val) / rangeV) * (h - padT - padB);

    // Zero line
    const zeroY = toY(0);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.5)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, zeroY);
    ctx.lineTo(w - padR, zeroY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Area & Line
    ctx.beginPath();
    points.forEach((p, i) => {
      const x = toX(i), y = toY(p.val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText(`${maxV.toLocaleString()}万`, 4, padT + 6);
    ctx.fillText('0万', 22, zeroY + 4);
    ctx.fillText(`${points[0].age}歳`, padL, h - 8);
    ctx.fillText('65歳', toX(points.findIndex(p => p.age === 65) >= 0 ? points.findIndex(p => p.age === 65) : 0), h - 8);
    ctx.fillText('95歳', w - padR - 28, h - 8);
  }

  // =========================
  // 5. 新規：子育て・教育費クエスト
  // =========================
  function calcEducation() {
    const kids = Number(document.getElementById('e-kids').value);
    const k = document.getElementById('e-kinder').value === 'private' ? 165 : 53;
    const elem = document.getElementById('e-elem').value === 'private' ? 999 : 211;
    const mid = document.getElementById('e-mid').value === 'private' ? 431 : 161;
    const high = document.getElementById('e-high').value === 'private' ? 316 : 154;
    const uniMap = { pub: 250, priv_art: 410, priv_sci: 550 };
    const uni = uniMap[document.getElementById('e-uni').value] || 410;
    const away = document.getElementById('e-away').checked ? 420 : 0;

    document.getElementById('e-kids-val').textContent = `${kids}人`;
    const perKid = k + elem + mid + high + uni + away;
    const total = perKid * kids;
    const monthlySave = Math.round((total * 10000) / (18 * 12));

    const hp = Math.max(10, Math.min(100, Math.round(105 - total / 48)));
    document.getElementById('e-hp-text').textContent = `${hp} / 100`;
    const bar = document.getElementById('e-hp-bar');
    bar.style.width = `${hp}%`;
    bar.className = `bar-fill ${hpClass(hp)}`;

    document.getElementById('e-per-kid').textContent = `${perKid.toLocaleString()}万円`;
    document.getElementById('e-total').textContent = `${total.toLocaleString()}万円`;
    document.getElementById('e-monthly-need').textContent = `${monthlySave.toLocaleString()}円/月`;

    document.getElementById('e-title').textContent = total > 2500 ? '教育費ドラゴン・超ハードモード' : total > 1400 ? 'バランス進路の保護者勇者' : '公立中心の堅実育成ルート';
    document.getElementById('e-dialogue').textContent = `子ども ${kids}人・選択進路の推定総額は ${total.toLocaleString()}万円（1人あたり ${perKid.toLocaleString()}万円）。児童手当（約200万円/人）とNISA積立を組み合わせて攻略しよう！`;
  }

  // =========================
  // 共通：SNSシェア用PNGカード生成
  // =========================
  function generateResultCard({ questName, title, hp, metrics }) {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');

    // Background
    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, '#0b1121');
    grad.addColorStop(1, '#162244');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // RPG Frame
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 912, 492);
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, 892, 472);

    // Header
    ctx.fillStyle = '#f5c542';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`⚔ 現実直視RPG ｜ ${questName}`, 60, 86);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(title, 60, 142);

    // HP Bar
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`SURVIVAL SCORE / HP : ${hp} / 100`, 60, 194);
    ctx.fillStyle = '#060913';
    ctx.fillRect(60, 210, 840, 24);
    ctx.fillStyle = hp >= 65 ? '#34d399' : hp >= 35 ? '#f5c542' : '#f87171';
    ctx.fillRect(60, 210, Math.round(8.4 * Math.max(0, Math.min(100, hp))), 24);

    // Metrics
    metrics.slice(0, 4).forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 60 + col * 430;
      const y = 270 + row * 95;
      ctx.fillStyle = 'rgba(10, 15, 30, 0.85)';
      ctx.fillRect(x, y, 405, 78);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, 405, 78);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px sans-serif';
      ctx.fillText(m.label, x + 18, y + 28);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(m.value, x + 18, y + 60);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px sans-serif';
    ctx.fillText('https://realityrpg.pages.dev/  #現実直視RPG', 60, 492);

    const link = document.createElement('a');
    link.download = `realityrpg-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function downloadQuestCard(quest) {
    if (quest === 'mortgage') {
      generateResultCard({
        questName: '住宅ローン耐久クエスト',
        title: document.getElementById('m-title').textContent,
        hp: parseInt(document.getElementById('m-hp-text').textContent, 10),
        metrics: [
          { label: '現在の毎月返済', value: document.getElementById('m-cur-monthly').textContent },
          { label: '金利上昇時の毎月返済', value: document.getElementById('m-up10-monthly').textContent },
          { label: '+1.0%時の総返済増額', value: document.getElementById('m-diff10-total').textContent },
          { label: '+1.5%時の総返済増額', value: document.getElementById('m-diff15-total').textContent }
        ]
      });
    } else if (quest === 'income') {
      generateResultCard({
        questName: '生涯年収＆インフレクエスト',
        title: document.getElementById('i-title').textContent,
        hp: parseInt(document.getElementById('i-hp-text').textContent, 10),
        metrics: [
          { label: '65歳までの名目生涯年収', value: document.getElementById('i-nominal').textContent },
          { label: 'インフレ実質目減り額', value: document.getElementById('i-loss').textContent },
          { label: '積立投資の将来価値', value: document.getElementById('i-invest-future').textContent },
          { label: '国税庁平均との差', value: document.getElementById('i-vs-avg').textContent }
        ]
      });
    } else if (quest === 'fixed') {
      generateResultCard({
        questName: '固定費討伐クエスト',
        title: document.getElementById('f-title').textContent,
        hp: parseInt(document.getElementById('f-hp-text').textContent, 10),
        metrics: [
          { label: '固定費合計（月額）', value: document.getElementById('f-monthly').textContent },
          { label: '年間ダメージ', value: document.getElementById('f-yearly').textContent },
          { label: '10年間の総ダメージ', value: document.getElementById('f-10yr').textContent },
          { label: '最大の敵', value: document.getElementById('f-boss').textContent }
        ]
      });
    } else if (quest === 'retirement') {
      generateResultCard({
        questName: '老後資金ダンジョン',
        title: document.getElementById('r-title').textContent,
        hp: parseInt(document.getElementById('r-hp-text').textContent, 10),
        metrics: [
          { label: '65歳時点の資産', value: document.getElementById('r-at65').textContent },
          { label: '90歳時点の資産', value: document.getElementById('r-at90').textContent },
          { label: '資産が尽きる年齢', value: document.getElementById('r-zero-age').textContent },
          { label: '想定利回り', value: document.getElementById('r-yield-val').textContent }
        ]
      });
    } else if (quest === 'education') {
      generateResultCard({
        questName: '子育て・教育費クエスト',
        title: document.getElementById('e-title').textContent,
        hp: parseInt(document.getElementById('e-hp-text').textContent, 10),
        metrics: [
          { label: '子ども1人あたり総額', value: document.getElementById('e-per-kid').textContent },
          { label: '全子ども合計教育費', value: document.getElementById('e-total').textContent },
          { label: '18年間の月間必要積立', value: document.getElementById('e-monthly-need').textContent },
          { label: '子どもの人数', value: document.getElementById('e-kids-val').textContent }
        ]
      });
    }
  }

  function renderCodex() {
    const grid = document.getElementById('codex-grid');
    if (!grid) return;
    grid.innerHTML = window.REALITY_STATS.codex.map(item => `
      <article class="rpg-card">
        <span class="tag tag-cyan" style="margin-bottom:10px;">${item.category}</span>
        <h3 style="margin:0 0 8px; font-size:1.05rem;">${item.title}</h3>
        <p style="margin:0 0 12px; font-size:0.88rem; color:var(--text-secondary);">${item.summary}</p>
        <div style="font-size:0.78rem; color:var(--gold);">出典：${item.source}</div>
      </article>
    `).join('');
  }

  function init() {
    updateAdventurerStatus();
    renderCodex();
    drawDailyEvent();
    rollQuickGacha();
    calcTax();
    calcMortgage();
    calcIncome();
    calcFixed();
    calcRetirement();
    calcEducation();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    navigate,
    toggleMobileMenu,
    drawDailyEvent,
    rollQuickGacha,
    shareQuickGacha,
    calcTax,
    toggleSkill,
    calcMortgage,
    calcIncome,
    calcFixed,
    calcRetirement,
    calcEducation,
    markQuestCleared,
    generateResultCard,
    downloadQuestCard
  };
})();
