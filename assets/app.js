// 現実直視RPG v3.0 メインアプリケーション（10体AI会議統合版）
window.RealityApp = (() => {
  const STORAGE_KEY = 'realityrpg_v3_progress';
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
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (raw && Array.isArray(raw.cleared)) return { cleared: raw.cleared };
    } catch (_) {}
    return { cleared: [] };
  }

  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (_) {}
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
      '現実逃避の村人（明細を見ない）',
      '見習い戦士（現実の一端を目撃）',
      'ポイ活と節約の放浪騎士',
      '家計防衛ナイト（対策スキル習得）',
      '統計の賢者（政府データを使いこなす）',
      'インフレに抗う資産戦士',
      '現実直視マスター（ほぼ制覇！）',
      '資本主義のバグを見抜いた伝説の賢者'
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
        badge.textContent = isCleared ? '✅ 攻略済' : '⚔ 未挑戦';
        badge.className = isCleared ? 'tag tag-emerald' : 'tag';
      }
    });
  }

  // URLハッシュルーティング対応
  function navigate(viewId, pushHash = true) {
    const target = document.getElementById(`view-${viewId}`);
    if (!target) viewId = 'home';

    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    const activeEl = document.getElementById(`view-${viewId}`);
    if (activeEl) activeEl.classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });

    const navLinks = document.getElementById('nav-links');
    if (navLinks) navLinks.classList.remove('open');

    if (pushHash && location.hash !== `#${viewId}`) {
      history.pushState(null, '', `#${viewId}`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });

    const hud = document.getElementById('mobile-hud');
    const simViews = ['tax', 'mortgage', 'income', 'fixed', 'retirement', 'education'];
    if (hud) hud.classList.toggle('visible', simViews.includes(viewId));

    if (viewId === 'world-life' && window.WorldLifeGame) window.WorldLifeGame.render();
    else if (viewId === 'tax') calcTax();
    else if (viewId === 'mortgage') calcMortgage();
    else if (viewId === 'income') calcIncome();
    else if (viewId === 'fixed') calcFixed();
    else if (viewId === 'retirement') calcRetirement();
    else if (viewId === 'education') calcEducation();
    else if (viewId === 'shop') renderShop();

    renderAdSenseSlots(activeEl);
  }

  // 🔊 Web Audio API 8bit効果音（デフォルトOFF・ゼロKB）
  let sfxEnabled = false;
  let audioCtx = null;
  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    const btn = document.getElementById('sfx-toggle-btn');
    if (btn) {
      btn.textContent = sfxEnabled ? '🔊 音ON' : '🔇 音OFF';
      btn.classList.toggle('on', sfxEnabled);
    }
    if (sfxEnabled) playSfx('heal');
  }

  function playSfx(type = 'click') {
    if (!sfxEnabled) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      const now = audioCtx.currentTime;
      if (type === 'hit') {
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      } else if (type === 'heal') {
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.06);
        osc.frequency.setValueAtTime(784, now + 0.12);
      } else {
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.06);
      }
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch (_) {}
  }

  function updateMobileHud(icon, hp, subText) {
    const iconEl = document.getElementById('hud-icon');
    const hpEl = document.getElementById('hud-hp');
    const barEl = document.getElementById('hud-bar');
    const subEl = document.getElementById('hud-sub');
    if (iconEl) iconEl.textContent = icon;
    if (hpEl) hpEl.textContent = `HP ${hp}`;
    if (barEl) {
      barEl.style.width = `${Math.max(0, Math.min(100, hp))}%`;
      barEl.className = `bar-fill ${hpClass(hp)}`;
    }
    if (subEl) subEl.textContent = subText;
  }

  function setVal(id, val, fnName) {
    const el = document.getElementById(id);
    if (el) {
      el.value = val;
      playSfx('click');
      if (fnName === 'calcTax') calcTax();
      else if (fnName === 'calcRetirement') calcRetirement();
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

  function weightedPick(list) {
    const total = list.reduce((s, x) => s + (x.weight || 1), 0);
    let r = Math.random() * total;
    for (const item of list) {
      r -= (item.weight || 1);
      if (r <= 0) return item;
    }
    return list[list.length - 1];
  }

  // 💰 現実の対策アクションパネル（サービス名・メリット・2択比較・自動PR判定つき）
  const ALT_OFFER_MAP = {
    mortgage_refinance: 'fp_consult',
    furusato: 'nisa_account',
    nisa_account: 'fp_consult',
    career_change: 'nisa_account',
    cheap_sim: 'fp_consult',
    fp_consult: 'nisa_account'
  };

  function renderOfferCard(offer, { headline, isUrgent = false, choiceLabel = '' } = {}) {
    if (!offer) return '';
    const isAff = Boolean(offer.isAffiliate);
    const relAttr = isAff ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
    const prBadge = isAff ? '<span class="tag tag-emerald">PR</span>' : '<span class="tag">公式</span>';
    const subBadge = offer.badge ? `<span class="tag tag-cyan">${offer.badge}</span>` : '';
    const benefitsHtml = Array.isArray(offer.benefits) && offer.benefits.length
      ? `<ul class="offer-benefits">${offer.benefits.map(b => `<li>✔ ${b}</li>`).join('')}</ul>`
      : '';
    const pixelHtml = offer.impPixel
      ? `<img class="a8-imp-pixel" border="0" width="1" height="1" src="${offer.impPixel}" alt="" loading="lazy">`
      : '';
    const btnClass = isUrgent ? 'btn btn-secondary btn-sm' : (choiceLabel === '別ルートB' ? 'btn btn-cyan btn-sm' : 'btn btn-primary btn-sm');
    const btnStyle = isUrgent ? 'width:100%; border-color:var(--crimson);' : 'width:100%;';
    const ctaLabel = isAff ? `${offer.cta}（PR）` : offer.cta;
    const kickerText = isUrgent
      ? '🆘 緊急クエスト：HP危険水域！'
      : choiceLabel
        ? `⚔ ${choiceLabel}：${offer.category}`
        : '⚔ 現実世界で装備を発動する';

    return `
      <div class="dialogue-box offer-card ${isUrgent ? 'offer-card-urgent' : ''} ${choiceLabel === '別ルートB' ? 'offer-card-alt' : ''}" style="animation: fadeIn 0.25s ease; position:relative;">
        <div class="offer-card-head">
          <span class="offer-card-kicker">${kickerText}</span>
          <div class="offer-card-badges">${subBadge}${prBadge}</div>
        </div>
        ${offer.serviceName ? `<div class="offer-service-name">${offer.serviceName}</div>` : ''}
        <div class="offer-card-desc">${headline || offer.desc}</div>
        ${benefitsHtml}
        <a class="${btnClass}" style="${btnStyle}" href="${offer.url}" target="_blank" rel="${relAttr}">▶ ${ctaLabel}</a>
        ${pixelHtml}
      </div>
    `;
  }

  function renderActionPanel(containerId, { offerKey, altOfferKey, customHeadline, urgentFp = false, showMain = true }) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!showMain && !urgentFp) {
      el.innerHTML = '';
      return;
    }
    const offers = window.REALITY_STATS.affiliateOffers;
    const mainOffer = offers[offerKey];
    const resolvedAltKey = altOfferKey || (urgentFp && offerKey !== 'fp_consult' ? 'fp_consult' : ALT_OFFER_MAP[offerKey]);
    const altOffer = resolvedAltKey && resolvedAltKey !== offerKey ? offers[resolvedAltKey] : null;

    if (showMain && mainOffer && altOffer) {
      el.innerHTML = `
        <div class="offer-compare-wrap">
          <div class="offer-compare-title">🎯 現実世界でHPを回復する「2つの攻略ルート」を比較</div>
          <div class="offer-compare-grid">
            ${renderOfferCard(mainOffer, { headline: customHeadline, isUrgent: false, choiceLabel: 'おすすめA' })}
            ${renderOfferCard(altOffer, {
              headline: urgentFp && resolvedAltKey === 'fp_consult'
                ? 'このまま放置すると家計ダメージが拡大中。プロに無料で保険・老後・家計の処方箋を作ってもらおう。'
                : altOffer.desc,
              isUrgent: Boolean(urgentFp && resolvedAltKey === 'fp_consult'),
              choiceLabel: urgentFp && resolvedAltKey === 'fp_consult' ? '' : '別ルートB'
            })}
          </div>
        </div>
      `;
      return;
    }

    let html = '';
    if (showMain && mainOffer) {
      html += renderOfferCard(mainOffer, { headline: customHeadline, isUrgent: false });
    }
    if (urgentFp && (!showMain || offerKey !== 'fp_consult')) {
      html += renderOfferCard(offers.fp_consult, {
        headline: 'このまま放置すると家計ダメージが拡大中。プロに無料で保険・老後・家計の処方箋を作ってもらおう。',
        isUrgent: true
      });
    }
    el.innerHTML = html;
  }

  // =========================
  // ⚡ 3秒・日本人生ガチャ（厚労省比率に準拠）
  // =========================
  let lastQuickGacha = null;
  function rollQuickGacha() {
    const regions = window.REALITY_STATS.regions;
    const region = regions[Math.floor(Math.random() * regions.length)];
    const family = weightedPick(window.REALITY_STATS.familyTiers);
    const jobs = window.REALITY_STATS.jobs;
    const job = jobs[Math.floor(Math.random() * jobs.length)];
    const estSalary = Math.round(region.avgSalary * job.mult);
    const estGrossLife = estSalary * 38;
    const estNetLifeMan = Math.round(estGrossLife * 0.78);
    const estTaxLostMan = estGrossLife - estNetLifeMan;
    const estNetLife = (estNetLifeMan / 10000).toFixed(2);
    const hensachi = Math.min(76, Math.max(38, (44 + (estSalary - 450) * 0.045 + (family.startMoney * 0.03) - (region.costIndex - 1) * 8))).toFixed(1);

    lastQuickGacha = { region, family, job, estSalary, estNetLife, estTaxLostMan, hensachi };
    const el = document.getElementById('quick-gacha-result');
    if (!el) return;
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <div style="font-size:1.12rem; font-weight:700; margin-bottom:4px;">
            ${region.icon} ${region.name} × ${family.label} × ${job.icon}${job.name}
          </div>
          <div style="font-size:0.86rem; color:var(--text-secondary);">
            推定年収 <strong>${estSalary}万円</strong> ／ 生涯手取り予測 <strong>約${estNetLife}億円</strong> ／ スタート偏差値 <strong style="color:var(--gold); font-size:1.05rem;">${hensachi}</strong>
          </div>
          <div style="font-size:0.78rem; color:var(--crimson); margin-top:3px;">
            ※生涯で <strong>約${estTaxLostMan.toLocaleString()}万円</strong> が税金・社会保険料として天引き消滅する試算…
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
    const tsukkomi = parseFloat(g.hensachi) >= 62
      ? '完全に勝ち組スタート引いたわ、すまんな'
      : parseFloat(g.hensachi) <= 46
        ? 'これ詰んでない？誰かリセマラさせてくれ…'
        : '令和のリアルすぎて笑えないんだが';
    const text = `【3秒・日本人生ガチャ】\n${g.region.icon}${g.region.name} × ${g.family.label} × ${g.job.icon}${g.job.name} を引いた！\n推定年収 ${g.estSalary}万円 ／ スタート偏差値 ${g.hensachi}\n「${tsukkomi}」\nあなたの出身県は何モード？👇\n#現実直視RPG #日本人生ガチャ`;
    window.open(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent('https://okanerpg.com/japan-life/')}`, '_blank', 'noopener,noreferrer');
  }

  // =========================
  // 💸 手取りの現実（天引きスライム診断）
  // =========================
  function calcTax() {
    const gross = Number(document.getElementById('t-gross').value);
    document.getElementById('t-gross-val').textContent = `${gross.toLocaleString()}万円`;

    const shaho = Math.min(135, Math.round(gross * 0.148));
    const salaryDed = gross <= 162.5 ? 55 : gross <= 360 ? gross * 0.3 + 8 : gross <= 660 ? gross * 0.2 + 44 : gross <= 850 ? gross * 0.1 + 110 : 195;
    const taxable = Math.max(0, gross - shaho - salaryDed - 48);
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

    document.getElementById('t-title').textContent = takeHomePct <= 72 ? '国庫を支える納税の聖騎士（手取りに泣く）' : takeHomePct <= 78 ? '天引きスライムに削られる現役戦士' : '手取り率を死守する堅実市民';
    document.getElementById('t-dialogue').textContent = `▶ 天引きスライムの先制攻撃！あなたの額面 ${gross}万円から年間 ${totalTax}万円（月約${Math.round(totalTax * 10000 / 12).toLocaleString()}円）を容赦なく吸収した！${saved > 0 ? `（節税魔法で年約+${saved}万円を奪還中！）` : '事業主負担社保や消費税を含めると実質「五公五民」…下の節税スキルで反撃せよ！'}`;

    updateMobileHud('🫠', takeHomePct, `手取り ${net}万`);
    const taxOfferKey = sk.has('furusato') ? 'furusato' : (sk.has('ideco') ? 'nisa_account' : 'furusato');
    renderActionPanel('t-action-panel', {
      offerKey: taxOfferKey,
      showMain: true,
      urgentFp: takeHomePct < 72,
      customHeadline: taxOfferKey === 'furusato'
        ? `年間 ${totalTax}万円の天引きに対抗！まずは実質2,000円で返礼品を奪還できる「ふるさと納税」から現実で装備しよう。`
        : `iDeCo・非課税スキル発動中！手取り防衛と将来の資産形成を同時に進めるネット証券を装備しよう。`
    });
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
        <div style="font-size:2.2rem; line-height:1;">${ev.icon}</div>
        <div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
            <strong style="font-size:1rem;">${ev.title}</strong>
            <span class="tag ${ev.type === 'good' ? 'tag-emerald' : 'tag-crimson'}">${ev.impact}</span>
          </div>
          <p style="margin:0; font-size:0.86rem; color:var(--text-secondary);">${ev.detail}</p>
        </div>
      </div>
    `;
  }

  // =========================
  // スキル発動（現実の攻略クリア判定も連動）
  // =========================
  function toggleSkill(quest, skillId, btnEl) {
    const set = activeSkills[quest];
    if (set.has(skillId)) set.delete(skillId);
    else set.add(skillId);
    if (btnEl) btnEl.classList.toggle('active', set.has(skillId));
    playSfx(set.has(skillId) ? 'hit' : 'click');
    markQuestCleared(quest);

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

  // =========================
  // 1. 住宅ローン耐久クエスト
  // =========================
  function calcMortgage() {
    let loan = Number(document.getElementById('m-loan').value);
    const years = Number(document.getElementById('m-years').value);
    let rate = Number(document.getElementById('m-rate').value);
    const income = Number(document.getElementById('m-income').value);

    document.getElementById('m-loan-val').textContent = `${loan.toLocaleString()}万円`;
    document.getElementById('m-years-val').textContent = `${years}年`;
    document.getElementById('m-rate-val').textContent = `${rate.toFixed(2)}%`;
    document.getElementById('m-income-val').textContent = `${income.toLocaleString()}万円`;

    const sk = activeSkills.mortgage;
    let rateShock = 1.0;
    if (sk.has('refinance')) rate = Math.max(0.2, rate - 0.25);
    if (sk.has('prepay')) loan = Math.max(500, loan - 300);
    if (sk.has('fixed')) { rate += 0.7; rateShock = 0.0; }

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
    let msg = `▶ 金利上昇時の返済負担率は ${burdenPct.toFixed(1)}%。安全圏を維持している！`;
    if (hp < 35) {
      title = '変動金利に震える35年ローン奴隷';
      msg = `▶ 金利魔王の「利上げメラゾーマ」！返済負担率 ${burdenPct.toFixed(1)}%…もはや「家のために働く」状態だ！今すぐ対策コマンドで反撃せよ！`;
    } else if (hp < 65) {
      title = '金利の波に揺れるマイホーム戦士';
      msg = `▶ 返済負担率 ${burdenPct.toFixed(1)}%。教育費やインフレと重なると家計HPが一気に削られる危険水域だ。`;
    }
    document.getElementById('m-title').textContent = title;
    document.getElementById('m-dialogue').textContent = msg;

    renderActionPanel('m-action-panel', {
      offerKey: 'mortgage_refinance',
      customHeadline: `金利+1.0%で総返済額が +${diff10TotalMan.toLocaleString()}万円 増える試算。まずは無料の借り換え一括比較で削減額を確認しよう！`,
      urgentFp: hp < 40
    });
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
    let msg = `▶ インフレ目減り -${loss.toLocaleString()}万円に対し、投資と収入UPで十分に防衛できている！`;
    if (hp < 40) {
      title = '銀行預金が溶け続ける給与戦士';
      msg = `▶ インフレ魔王の「ステルス値上げ」！何もしないと実質価値が ${loss.toLocaleString()}万円も吹き飛ぶ！`;
    } else if (hp < 70) {
      title = 'じわじわ削られる給与戦士';
      msg = `▶ 名目年収は増えても、物価上昇で購買力が削られている。新NISA増額か転職ブーストの併用がカギ！`;
    }
    document.getElementById('i-title').textContent = title;
    document.getElementById('i-dialogue').textContent = msg;

    renderActionPanel('i-action-panel', {
      offerKey: sk.has('career') ? 'career_change' : 'nisa_account',
      showMain: true,
      urgentFp: hp < 45,
      customHeadline: sk.has('career')
        ? `転職ブーストON！インフレに負けない年収アップに向けて、まずは無料でキャリア相談・求人をチェックしよう。`
        : `インフレ目減り -${loss.toLocaleString()}万円に対抗するには、新NISAでの長期積立が最強の盾になる！`
    });
  }

  // =========================
  // 3. 固定費討伐クエスト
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
      { name: 'スマホ通信費', val: mobile, offer: 'cheap_sim' },
      { name: '光回線・Wi-Fi', val: wifi, offer: 'cheap_sim' },
      { name: '幽霊サブスク軍団', val: sub, offer: 'cheap_sim' },
      { name: '保険料ゴーレム', val: ins, offer: 'fp_consult' },
      { name: 'その他固定費', val: other, offer: 'fp_consult' }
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

    const commTotal = mobile + wifi;
    const avgComm = 11780;
    const diffComm = commTotal - avgComm;
    document.getElementById('f-stat-compare').textContent = diffComm > 0
      ? `通信費合計は ${commTotal.toLocaleString()}円で、総務省「家計調査」の全国平均（11,780円）より ${diffComm.toLocaleString()}円高い。格安SIMで即討伐せよ！`
      : `通信費合計は ${commTotal.toLocaleString()}円で、全国平均（11,780円）より ${Math.abs(diffComm).toLocaleString()}円低い。見事に討伐できている！`;

    document.getElementById('f-dialogue').textContent = savedMonthly > 0
      ? `▶ 装備効果発動！毎月 ${savedMonthly.toLocaleString()}円（10年で ${Math.round(savedMonthly * 120 / 10000).toLocaleString()}万円）の出血を止めた！`
      : `▶ このまま放置すると毎月 -${monthlyTotal.toLocaleString()}円が消滅中！最優先ターゲット「${enemies[0].name}」を今すぐ討伐せよ！`;
    document.getElementById('f-title').textContent = hp >= 70 ? '固定費スレイヤー（優秀）' : hp >= 40 ? 'パラサイトに囲まれ中（要注意）' : '解約し忘れたサブスクと保険の養分';

    renderActionPanel('f-action-panel', {
      offerKey: enemies[0].offer,
      customHeadline: `あなたの最優先討伐ターゲットは「${enemies[0].name}（月${enemies[0].val.toLocaleString()}円）」。ここを倒すだけで10年間の家計ダメージが激減する！`,
      urgentFp: hp < 40
    });
  }

  // =========================
  // 4. 老後資金ダンジョン（高DPI Canvas対応）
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
    let bal = asset, at65 = asset, at90 = 0, zeroAge = null;
    for (let a = age; a <= 95; a++) {
      points.push({ age: a, val: Math.round(bal) });
      if (a === 65) at65 = Math.round(bal);
      if (a === 90) at90 = Math.round(bal);
      if (bal < 0 && zeroAge === null) zeroAge = a;
      bal = a < 65 ? bal * (1 + yieldPct) + monthly * 12 : bal * (1 + yieldPct * 0.5) - withdraw * 12;
    }

    const hp = zeroAge === null ? 90 : zeroAge >= 90 ? 75 : Math.max(0, Math.min(70, Math.round((zeroAge - 65) * 2.5)));
    document.getElementById('r-hp-text').textContent = `${hp} / 100`;
    const bar = document.getElementById('r-hp-bar');
    bar.style.width = `${hp}%`;
    bar.className = `bar-fill ${hpClass(hp)}`;

    document.getElementById('r-at65').textContent = `${at65.toLocaleString()}万円`;
    document.getElementById('r-at90').textContent = `${at90.toLocaleString()}万円`;
    document.getElementById('r-zero-age').textContent = zeroAge === null ? '95歳でも残る' : `${zeroAge}歳ごろ`;

    document.getElementById('r-title').textContent = hp >= 75 ? '老後2000万の虚無を完全攻略' : hp >= 40 ? '老後サバイバー（要対策）' : '老後破綻ルート突入中（危険）';
    document.getElementById('r-dialogue').textContent = zeroAge === null
      ? `▶ 予言の書：95歳時点でも資産が残る盤石の布陣！長寿リスクを完全に攻略している。`
      : `▶ 予言の書が光った…「あなたは ${zeroAge}歳で 貯金0円になる」。平均寿命までまだ残っているのにどうする！？`;

    drawRetirementChart(points);
    markQuestCleared('retirement');

    renderActionPanel('r-action-panel', {
      offerKey: zeroAge === null ? 'nisa_account' : 'fp_consult',
      customHeadline: zeroAge === null
        ? `盤石な老後プラン！新NISAの非課税枠を最大限に活用してさらに盤石にしよう。`
        : `${zeroAge}歳での資金枯渇を回避せよ！無料FP相談であなた専用の老後ライフプラン表を作成しよう。`,
      urgentFp: hp < 40
    });
  }

  function drawRetirementChart(points) {
    const canvas = document.getElementById('retirement-chart');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 520, h = 190;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const padL = 58, padR = 16, padT = 18, padB = 30;
    const vals = points.map(p => p.val);
    const maxV = Math.max(1000, ...vals);
    const minV = Math.min(0, ...vals);
    const rangeV = Math.max(1, maxV - minV);

    const toX = idx => padL + (idx / Math.max(1, points.length - 1)) * (w - padL - padR);
    const toY = val => padT + ((maxV - val) / rangeV) * (h - padT - padB);

    const zeroY = toY(0);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, zeroY);
    ctx.lineTo(w - padR, zeroY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    points.forEach((p, i) => {
      const x = toX(i), y = toY(p.val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText(`${maxV.toLocaleString()}万`, 4, padT + 6);
    ctx.fillText('0万', 22, zeroY + 4);
    ctx.fillText(`${points[0].age}歳`, padL, h - 8);
    const idx65 = points.findIndex(p => p.age === 65);
    if (idx65 >= 0) ctx.fillText('65歳', toX(idx65), h - 8);
    ctx.fillText('95歳', w - padR - 28, h - 8);
  }

  // =========================
  // 5. 子育て・教育費クエスト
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

    document.getElementById('e-title').textContent = total > 2500 ? '学費のために生きるATM勇者' : total > 1400 ? 'バランス進路の保護者勇者' : '公立中心の堅実育成ルート';
    document.getElementById('e-dialogue').textContent = `▶ 教育費ドラゴンのブレス！子ども ${kids}人の推定総額は ${total.toLocaleString()}万円（月${monthlySave.toLocaleString()}円ペース）。児童手当（約234万円/人）と新NISAで迎撃せよ！`;
    markQuestCleared('education');

    renderActionPanel('e-action-panel', {
      offerKey: 'fp_consult',
      customHeadline: `教育費 ${total.toLocaleString()}万円＋老後資金を両立できるか？無料FP相談で家計シミュレーションを作ろう。`,
      urgentFp: hp < 45
    });
  }

  // =========================
  // 🏪 現実の武器屋（A8.net公式サービス ＋ Amazon攻略本・節約アイテム）
  // =========================
  function buildAmazonUrl(item, tag) {
    if (item.customUrl) return item.customUrl;
    const cleanTag = (tag || '').trim();
    if (item.asin) {
      const base = `https://www.amazon.co.jp/dp/${encodeURIComponent(item.asin.trim())}`;
      return cleanTag ? `${base}?tag=${encodeURIComponent(cleanTag)}` : base;
    }
    const query = encodeURIComponent(item.query || item.title);
    return cleanTag
      ? `https://www.amazon.co.jp/s?k=${query}&tag=${encodeURIComponent(cleanTag)}`
      : `https://www.amazon.co.jp/s?k=${query}`;
  }

  function renderShop() {
    const grid = document.getElementById('shop-grid');
    if (grid) {
      const offers = Object.values(window.REALITY_STATS.affiliateOffers);
      grid.innerHTML = offers.map(o => {
        const isAff = Boolean(o.isAffiliate);
        const relAttr = isAff ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
        const prBadge = isAff ? '<span class="tag tag-emerald">PR</span>' : '<span class="tag">公式</span>';
        const subBadge = o.badge ? `<span class="tag tag-cyan">${o.badge}</span>` : '';
        const benefitsHtml = Array.isArray(o.benefits) && o.benefits.length
          ? `<ul class="offer-benefits">${o.benefits.map(b => `<li>✔ ${b}</li>`).join('')}</ul>`
          : '';
        const imp = o.impPixel
          ? `<img class="a8-imp-pixel" border="0" width="1" height="1" src="${o.impPixel}" alt="" loading="lazy">`
          : '';
        const ctaLabel = isAff ? `${o.cta}（PR）` : o.cta;
        return `
          <article class="rpg-card shop-offer-card" style="display:flex; flex-direction:column; justify-content:space-between; gap:12px; position:relative;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
                <span class="tag tag-gold">${o.category}</span>
                <div style="display:flex; gap:4px; align-items:center;">${subBadge}${prBadge}</div>
              </div>
              <h3 class="pixel-title" style="margin:0 0 4px; font-size:1.06rem;">${o.equipName}</h3>
              ${o.serviceName ? `<div class="offer-service-name" style="margin-bottom:6px;">${o.serviceName}</div>` : ''}
              <p style="margin:0 0 8px; font-size:0.84rem; color:var(--text-secondary);">${o.desc}</p>
              ${benefitsHtml}
            </div>
            <a class="btn ${isAff ? 'btn-primary' : 'btn-secondary'} btn-sm" href="${o.url}" target="_blank" rel="${relAttr}">▶ ${ctaLabel}</a>
            ${imp}
          </article>
        `;
      }).join('');
    }

    const adsCfg = window.REALITY_ADS_CONFIG || {};
    const amazonCfg = adsCfg.amazon || {};
    const tag = (amazonCfg.associateTag || '').trim();
    const amazonIsAff = Boolean(tag);
    const amazonRel = amazonIsAff ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
    const amazonPrText = amazonIsAff ? '（PR）' : '';

    const booksGrid = document.getElementById('shop-books-grid');
    if (booksGrid && Array.isArray(amazonCfg.books)) {
      booksGrid.innerHTML = amazonCfg.books.map(book => {
        const url = buildAmazonUrl(book, tag);
        return `
          <article class="rpg-card" style="display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
            <div>
              <span class="tag tag-cyan" style="margin-bottom:8px;">${book.badge || '攻略本'}</span>
              <h4 class="pixel-title" style="margin:0 0 4px; font-size:1.02rem;">📖 ${book.title}</h4>
              ${book.author ? `<div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:8px;">著：${book.author}</div>` : ''}
              <p style="margin:0; font-size:0.85rem; color:var(--text-secondary);">${book.desc}</p>
            </div>
            <a class="btn btn-amazon btn-sm" href="${url}" target="_blank" rel="${amazonRel}">🛒 Amazonで見る${amazonPrText}</a>
          </article>
        `;
      }).join('');
    }

    const goodsGrid = document.getElementById('shop-goods-grid');
    if (goodsGrid && Array.isArray(amazonCfg.goods)) {
      goodsGrid.innerHTML = amazonCfg.goods.map(item => {
        const url = buildAmazonUrl(item, tag);
        return `
          <article class="rpg-card" style="display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
            <div>
              <span class="tag tag-emerald" style="margin-bottom:8px;">${item.badge || '節約装備'}</span>
              <h4 class="pixel-title" style="margin:0 0 8px; font-size:1.02rem;">${item.title}</h4>
              <p style="margin:0; font-size:0.85rem; color:var(--text-secondary);">${item.desc}</p>
            </div>
            <a class="btn btn-amazon btn-sm" href="${url}" target="_blank" rel="${amazonRel}">🛒 Amazonで探す${amazonPrText}</a>
          </article>
        `;
      }).join('');
    }
  }

  // =========================
  // 共通：全クエストXシェア＆PNG結果カード生成
  // =========================
  function getQuestUrl(quest) {
    const map = {
      'world-life': 'https://okanerpg.com/japan-life/',
      tax: 'https://okanerpg.com/tax/',
      mortgage: 'https://okanerpg.com/mortgage/',
      income: 'https://okanerpg.com/income/',
      fixed: 'https://okanerpg.com/fixed/',
      retirement: 'https://okanerpg.com/retirement/',
      education: 'https://okanerpg.com/education/'
    };
    return map[quest] || `https://okanerpg.com/#${quest}`;
  }

  function shareQuest(quest) {
    let text = '';
    if (quest === 'tax') {
      text = `【現実直視RPG｜手取り診断】\n額面${document.getElementById('t-gross-val').textContent}なのに天引きスライムに削られて${document.getElementById('t-hp-text').textContent}（年間手取り${document.getElementById('t-net').textContent}）だった🫠\n称号：${document.getElementById('t-title').textContent}\nみんな何%残ってる？👇\n#現実直視RPG #手取りの現実`;
    } else if (quest === 'mortgage') {
      text = `【現実直視RPG｜住宅ローン耐久】\n金利+1.5%の魔王に挑んだ結果…家計耐久HP ${document.getElementById('m-hp-text').textContent}！\n称号：${document.getElementById('m-title').textContent}\n変動金利組、これ耐えられる？👇\n#現実直視RPG #住宅ローン`;
    } else if (quest === 'income') {
      text = `【現実直視RPG｜生涯年収インフレ】\nステルス値上げによる実質目減り額 ${document.getElementById('i-loss').textContent}…！\n称号：${document.getElementById('i-title').textContent}\n現金貯金だけで生き残れる？👇\n#現実直視RPG #インフレ`;
    } else if (quest === 'fixed') {
      text = `【現実直視RPG｜固定費討伐】\n10年間の固定費ダメージ ${document.getElementById('f-10yr').textContent}！最大の敵は「${document.getElementById('f-boss').textContent}」\nみんな固定費いくら吸われてる？👇\n#現実直視RPG #固定費削減`;
    } else if (quest === 'retirement') {
      text = `【現実直視RPG｜老後資金ダンジョン】\n資産が尽きる年齢：${document.getElementById('r-zero-age').textContent}（90歳時：${document.getElementById('r-at90').textContent}）\n称号：${document.getElementById('r-title').textContent}\nあなたの老後HPは？👇\n#現実直視RPG #老後資金`;
    } else if (quest === 'education') {
      text = `【現実直視RPG｜子育て教育費】\n教育費ドラゴンの総額は ${document.getElementById('e-total').textContent}！\n称号：${document.getElementById('e-title').textContent}\n私立ルートえぐすぎない？👇\n#現実直視RPG #教育費`;
    }
    window.open(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(getQuestUrl(quest))}`, '_blank', 'noopener,noreferrer');
  }

  function generateResultCard({ questName, title, hp, metrics, icon = '⚔️', shareUrl = 'https://okanerpg.com/' }) {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');

    // Deep RPG gradient background
    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, '#070c18');
    grad.addColorStop(0.55, '#101c3a');
    grad.addColorStop(1, '#18284e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // Subtle radial glow behind rank stamp
    const rankInfo = hp >= 85 ? { rank: 'SS', color: '#f5c542' }
      : hp >= 72 ? { rank: 'S', color: '#34d399' }
      : hp >= 58 ? { rank: 'A', color: '#38bdf8' }
      : hp >= 44 ? { rank: 'B', color: '#fb923c' }
      : hp >= 30 ? { rank: 'C', color: '#f87171' }
      : { rank: '詰', color: '#ef4444' };

    const glow = ctx.createRadialGradient(820, 115, 10, 820, 115, 140);
    glow.addColorStop(0, 'rgba(245, 197, 66, 0.22)');
    glow.addColorStop(1, 'rgba(245, 197, 66, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(650, 0, 310, 260);

    // RPG double frame
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 920, 500);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(30, 30, 900, 480);

    // Header badge
    ctx.fillStyle = '#f5c542';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText(`${icon} 現実直視RPG ｜ ${questName}`, 56, 80);

    // Title
    ctx.fillStyle = '#f8fafc';
    let fontSize = 32;
    ctx.font = `bold ${fontSize}px sans-serif`;
    while (ctx.measureText(title).width > 680 && fontSize > 17) {
      fontSize -= 2;
      ctx.font = `bold ${fontSize}px sans-serif`;
    }
    ctx.fillText(title, 56, 134);

    // Diagonal Rank Stamp (top-right)
    ctx.save();
    ctx.translate(825, 112);
    ctx.rotate(-0.16);
    ctx.strokeStyle = rankInfo.color;
    ctx.lineWidth = 4;
    ctx.strokeRect(-58, -46, 116, 92);
    ctx.fillStyle = 'rgba(6, 9, 19, 0.78)';
    ctx.fillRect(-54, -42, 108, 84);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RANK', 0, -20);
    ctx.fillStyle = rankInfo.color;
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText(rankInfo.rank, 0, 28);
    ctx.restore();
    ctx.textAlign = 'left';

    // HP Bar
    const safeHp = Math.max(0, Math.min(100, Number(hp) || 0));
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`SURVIVAL SCORE / HP : ${safeHp} / 100`, 56, 188);
    ctx.fillStyle = '#060913';
    ctx.fillRect(56, 202, 848, 24);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 202, 848, 24);
    ctx.fillStyle = safeHp >= 65 ? '#34d399' : safeHp >= 35 ? '#f5c542' : '#f87171';
    ctx.fillRect(58, 204, Math.round(8.44 * safeHp), 20);

    // 4 Metric Cards
    metrics.slice(0, 4).forEach((m, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 56 + col * 432, y = 256 + row * 98;
      ctx.fillStyle = 'rgba(10, 15, 30, 0.88)';
      ctx.fillRect(x, y, 412, 82);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, 412, 82);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px sans-serif';
      ctx.fillText(m.label, x + 18, y + 28);
      ctx.fillStyle = '#f8fafc';
      let vSize = 22;
      ctx.font = `bold ${vSize}px monospace`;
      while (ctx.measureText(String(m.value)).width > 376 && vSize > 14) {
        vSize -= 1;
        ctx.font = `bold ${vSize}px monospace`;
      }
      ctx.fillText(String(m.value), x + 18, y + 62);
    });

    // Footer bar
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('okanerpg.com  ｜  #現実直視RPG  ｜  あなたの家計HPも3秒で診断', 56, 492);

    canvas.toBlob(async (blob) => {
      if (blob && navigator.canShare) {
        const file = new File([blob], 'realityrpg-result.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: `現実直視RPG｜${questName}`,
              text: `${title}（HP ${safeHp}/100） #現実直視RPG ${shareUrl}`
            });
            return;
          } catch (_) {}
        }
      }
      const link = document.createElement('a');
      link.download = `realityrpg-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }, 'image/png');
  }

  function downloadQuestCard(quest) {
    if (quest === 'tax') {
      generateResultCard({
        questName: '手取りの現実（天引きスライム診断）',
        title: document.getElementById('t-title').textContent,
        hp: parseInt(document.getElementById('t-hp-text').textContent.replace(/[^0-9]/g, ''), 10),
        metrics: [
          { label: '年間手取り（概算）', value: document.getElementById('t-net').textContent },
          { label: '月間手取り目安', value: document.getElementById('t-monthly').textContent },
          { label: '社会保険料ダメージ', value: document.getElementById('t-shaho').textContent },
          { label: '所得税＋住民税ダメージ', value: document.getElementById('t-tax').textContent }
        ]
      });
    } else if (quest === 'mortgage') {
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

  let adSenseScriptLoaded = false;

  function applyAdsConfig() {
    const cfg = window.REALITY_ADS_CONFIG;
    if (!cfg || !cfg.a8Offers || !window.REALITY_STATS || !window.REALITY_STATS.affiliateOffers) return;
    const target = window.REALITY_STATS.affiliateOffers;
    Object.keys(cfg.a8Offers).forEach(key => {
      if (!target[key]) return;
      const override = cfg.a8Offers[key];
      if (override.url && override.url.trim()) {
        target[key].url = override.url.trim();
        target[key].isAffiliate = true;
      }
      if (override.impPixel && override.impPixel.trim()) target[key].impPixel = override.impPixel.trim();
      if (override.serviceName && override.serviceName.trim()) target[key].serviceName = override.serviceName.trim();
      if (override.badge && override.badge.trim()) target[key].badge = override.badge.trim();
      if (override.equipName && override.equipName.trim()) target[key].equipName = override.equipName.trim();
      if (override.cta && override.cta.trim()) target[key].cta = override.cta.trim();
      if (override.desc && override.desc.trim()) target[key].desc = override.desc.trim();
      if (Array.isArray(override.benefits) && override.benefits.length) target[key].benefits = override.benefits;
    });
  }

  function initAdSense() {
    const adsCfg = (window.REALITY_ADS_CONFIG && window.REALITY_ADS_CONFIG.adsense) || {};
    const clientId = (adsCfg.clientId || '').trim();
    if (!clientId || !clientId.startsWith('ca-pub-') || adSenseScriptLoaded) return;
    if (document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
      adSenseScriptLoaded = true;
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
    adSenseScriptLoaded = true;
  }

  function renderAdSenseSlots(rootEl) {
    const scope = rootEl || document;
    const adsCfg = (window.REALITY_ADS_CONFIG && window.REALITY_ADS_CONFIG.adsense) || {};
    const clientId = (adsCfg.clientId || '').trim();
    const slots = adsCfg.slots || {};
    const showDev = Boolean(adsCfg.showDevPlaceholder);

    scope.querySelectorAll('[data-adsense-slot]').forEach(container => {
      if (container.dataset.adsRendered === '1') return;
      const slotKey = container.dataset.adsenseSlot;
      const slotId = (slots[slotKey] || '').trim();

      if (clientId && clientId.startsWith('ca-pub-') && slotId) {
        container.classList.remove('is-empty');
        container.innerHTML = `
          <div class="ad-slot-label">スポンサーリンク</div>
          <ins class="adsbygoogle"
               style="display:block"
               data-ad-client="${clientId}"
               data-ad-slot="${slotId}"
               data-ad-format="auto"
               data-full-width-responsive="true"></ins>
        `;
        container.dataset.adsRendered = '1';
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (_) {}
      } else if (showDev) {
        container.classList.remove('is-empty');
        container.innerHTML = `
          <div class="ad-slot-dev-placeholder">
            📢 Google AdSense 広告枠（<code>${slotKey}</code>）<br>
            <small>assets/ads-config.js に clientId と slots.${slotKey} を設定すると自動表示されます</small>
          </div>
        `;
        container.dataset.adsRendered = '1';
      } else {
        container.classList.add('is-empty');
      }
    });
  }

  function renderAboutContact() {
    const info = (window.REALITY_ADS_CONFIG && window.REALITY_ADS_CONFIG.siteInfo) || {};
    const siteNameEl = document.getElementById('about-site-name');
    const operatorEl = document.getElementById('about-operator-name');
    const contactEl = document.getElementById('about-contact-area');
    if (siteNameEl && info.siteName) siteNameEl.textContent = info.siteName;
    if (operatorEl && info.operatorName) operatorEl.textContent = info.operatorName;
    if (contactEl) {
      const parts = [];
      if (info.contactFormUrl && info.contactFormUrl.trim()) {
        parts.push(`<a class="btn btn-cyan btn-sm" href="${info.contactFormUrl.trim()}" target="_blank" rel="noopener noreferrer">📩 お問い合わせフォームを開く</a>`);
      }
      if (info.contactEmail && info.contactEmail.trim()) {
        const email = info.contactEmail.trim();
        parts.push(`メール：<a href="mailto:${email}">${email}</a>`);
      }
      if (parts.length > 0) {
        contactEl.innerHTML = `サイトの不具合報告、掲載データのご指摘、広告掲載に関するお問い合わせは、以下よりご連絡ください。<br><br>${parts.join('<br><br>')}`;
      } else {
        contactEl.innerHTML = 'サイトの不具合報告、掲載データのご指摘、広告掲載に関するお問い合わせ窓口は現在準備中です（<code>assets/ads-config.js</code> の <code>siteInfo</code> からメールまたはフォームURLを設定できます）。';
      }
    }
  }

  function init() {
    applyAdsConfig();
    initAdSense();
    updateAdventurerStatus();
    renderCodex();
    renderShop();
    renderAboutContact();
    drawDailyEvent();
    rollQuickGacha();

    const yearEl = document.getElementById('copyright-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    const initialHash = location.hash.replace('#', '');
    const pageDefaultView = (document.body && document.body.dataset && document.body.dataset.initialView) || '';
    const startView = (initialHash && document.getElementById(`view-${initialHash}`))
      ? initialHash
      : (pageDefaultView && document.getElementById(`view-${pageDefaultView}`) ? pageDefaultView : '');

    if (startView) {
      navigate(startView, false);
    } else {
      renderAdSenseSlots(document.getElementById('view-home'));
    }
    window.addEventListener('hashchange', () => {
      const h = location.hash.replace('#', '') || pageDefaultView || 'home';
      navigate(h, false);
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    navigate,
    toggleMobileMenu,
    toggleSfx,
    playSfx,
    setVal,
    drawDailyEvent,
    rollQuickGacha,
    shareQuickGacha,
    shareQuest,
    calcTax,
    toggleSkill,
    calcMortgage,
    calcIncome,
    calcFixed,
    calcRetirement,
    calcEducation,
    markQuestCleared,
    generateResultCard,
    downloadQuestCard,
    renderOfferCard
  };
})();
