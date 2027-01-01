// 現実直視RPG v4.5 メインアプリケーション（GA4計測・正規URL遷移・動的CTA・横断プロフィール統合版）
window.RealityApp = (() => {
  const STORAGE_KEY = 'realityrpg_v3_progress';
  const PROFILE_KEY = 'realityrpg_v4_profile';
  const SNAPSHOT_KEY = 'realityrpg_v4_snapshots';
  const METRICS_KEY = 'realityrpg_v4_metrics';
  const QUEST_IDS = ['world-life', 'tax', 'furusato', 'mortgage', 'income', 'fixed', 'retirement', 'education'];

  const VIEW_URL_MAP = {
    home: '/',
    'world-life': '/japan-life/',
    ranking: '/japan-life/ranking/',
    tax: '/tax/',
    furusato: '/furusato/',
    mortgage: '/mortgage/',
    income: '/income/',
    fixed: '/fixed/',
    retirement: '/retirement/',
    education: '/education/',
    report: '/#report',
    shop: '/#shop',
    codex: '/#codex',
    privacy: '/privacy/',
    terms: '/terms/',
    about: '/about/'
  };

  const VIEW_TITLE_MAP = {
    home: '現実直視RPG｜手取り・住宅ローン・47都道府県人生ガチャを政府統計で攻略',
    'world-life': '【無料】日本47都道府県×世帯年収 人生ガチャRPG｜現実直視RPG',
    ranking: '【政府統計】47都道府県 実質購買力・コスパランキング｜年収×物価比較【現実直視RPG】',
    tax: '【無料】年収別 手取り計算シミュレーション｜税金・社保を一発診断【現実直視RPG】',
    furusato: '【無料】ふるさと納税 控除上限額シミュレーション｜いくらまで得か一発計算【現実直視RPG】',
    mortgage: '【無料】住宅ローン金利上昇シミュレーション｜+1.0%・+1.5%耐久チェック【現実直視RPG】',
    income: '【無料】生涯年収・インフレ目減りシミュレーション｜国税庁統計比較【現実直視RPG】',
    fixed: '【無料】固定費見直し・10年間ダメージ診断｜通信費・保険・サブスク【現実直視RPG】',
    retirement: '【無料】老後資金シミュレーション｜何歳で貯金が尽きるかグラフ予測【現実直視RPG】',
    education: '【無料】子育て教育費シミュレーション｜幼稚園〜大学の総額計算【現実直視RPG】',
    report: '総合・家計戦闘力レポート｜現実直視RPG',
    shop: '現実の武器屋（家計防衛装備）｜現実直視RPG',
    codex: '公的統計データ図鑑｜現実直視RPG',
    privacy: 'プライバシーポリシー・広告について｜現実直視RPG',
    terms: '利用規約｜現実直視RPG',
    about: '運営者情報・お問い合わせ｜現実直視RPG'
  };

  let progress = loadProgress();
  let profile = loadProfile();
  let snapshots = loadSnapshots();
  let activeSkills = {
    mortgage: new Set(),
    income: new Set(),
    fixed: new Set(),
    tax: new Set()
  };

  // =========================
  // 📊 GA4 / Clarity / ローカルイベント計測基盤
  // =========================
  let analyticsInitialized = false;
  function initAnalytics() {
    if (analyticsInitialized) return;
    const cfg = (window.REALITY_ADS_CONFIG && window.REALITY_ADS_CONFIG.analytics) || {};
    const ga4Id = (cfg.ga4MeasurementId || '').trim();
    const clarityId = (cfg.clarityProjectId || '').trim();

    if (ga4Id && /^G-[A-Z0-9]+$/i.test(ga4Id)) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', ga4Id, { send_page_view: false });

      if (!document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${ga4Id}"]`)) {
        const s = document.createElement('script');
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
        document.head.appendChild(s);
      }
    }

    if (clarityId) {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', clarityId);
    }

    analyticsInitialized = true;
  }

  function trackEvent(eventName, params = {}) {
    try {
      const cfg = (window.REALITY_ADS_CONFIG && window.REALITY_ADS_CONFIG.analytics) || {};
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, params);
      }
      const metrics = JSON.parse(localStorage.getItem(METRICS_KEY) || '{}');
      metrics[eventName] = (metrics[eventName] || 0) + 1;
      metrics._lastEvent = { name: eventName, params, at: new Date().toISOString() };
      localStorage.setItem(METRICS_KEY, JSON.stringify(metrics));
      if (cfg.debugLog) console.info('[RealityRPG Track]', eventName, params);
    } catch (_) {}
  }

  function getMetrics() {
    try { return JSON.parse(localStorage.getItem(METRICS_KEY) || '{}'); } catch (_) { return {}; }
  }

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

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizePrefName(raw) {
    const str = String(raw || '').trim();
    const regions = (window.REALITY_STATS && window.REALITY_STATS.regions) || [];
    if (regions.some(r => r.name === str)) return str;
    return '東京都';
  }

  function loadProfile() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
      if (raw && typeof raw === 'object' && !Array.isArray(raw) && raw.saved) {
        const age = Number(raw.age);
        const gross = Number(raw.gross);
        const kids = Number(raw.kids);
        const asset = Number(raw.asset);
        return {
          age: Number.isFinite(age) ? Math.min(64, Math.max(20, Math.round(age))) : 35,
          gross: Number.isFinite(gross) ? Math.min(2000, Math.max(200, Math.round(gross))) : 500,
          pref: typeof raw.pref === 'string' && raw.pref.length <= 10 ? raw.pref : '東京都',
          kids: Number.isFinite(kids) ? Math.min(4, Math.max(0, Math.round(kids))) : 1,
          asset: Number.isFinite(asset) ? Math.min(3000, Math.max(0, Math.round(asset))) : 300,
          saved: true
        };
      }
    } catch (_) {}
    return { age: 35, gross: 500, pref: '東京都', kids: 1, asset: 300, saved: false };
  }

  function saveProfileData(next) {
    profile = { ...profile, ...next, saved: true, updatedAt: new Date().toISOString() };
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (_) {}
  }

  function loadSnapshots() {
    try {
      const raw = JSON.parse(localStorage.getItem(SNAPSHOT_KEY) || '{}');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
    } catch (_) {}
    return {};
  }

  function saveSnapshot(questKey, data) {
    snapshots[questKey] = { ...data, updatedAt: Date.now() };
    try { localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots)); } catch (_) {}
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
      'ふるさと納税マスター（節税の達人）',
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

  function resolveViewFromLocation() {
    const hash = location.hash.replace('#', '');
    if (hash && document.getElementById(`view-${hash}`)) return hash;
    const path = location.pathname.replace(/\/+$/, '') || '/';
    if (path.startsWith('/japan-life/ranking')) return 'ranking';
    if (path.startsWith('/japan-life')) return 'world-life';
    if (path.startsWith('/tax')) return 'tax';
    if (path.startsWith('/furusato')) return 'furusato';
    if (path.startsWith('/mortgage')) return 'mortgage';
    if (path.startsWith('/income')) return 'income';
    if (path.startsWith('/fixed')) return 'fixed';
    if (path.startsWith('/retirement')) return 'retirement';
    if (path.startsWith('/education')) return 'education';
    if (path.startsWith('/privacy')) return 'privacy';
    if (path.startsWith('/terms')) return 'terms';
    if (path.startsWith('/about')) return 'about';
    const pageDefaultView = (document.body && document.body.dataset && document.body.dataset.initialView) || '';
    if (pageDefaultView && document.getElementById(`view-${pageDefaultView}`)) return pageDefaultView;
    return 'home';
  }

  // 正規パス＆ハッシュ両対応ルーティング（MPAページ間遷移＋同一ページ内高速切替ハイブリッド）
  function navigate(viewId, pushUrl = true) {
    const target = document.getElementById(`view-${viewId}`);
    if (!target) {
      if (pushUrl) {
        const targetUrl = VIEW_URL_MAP[viewId] || `/#${viewId}`;
        const currentFull = location.pathname + location.hash;
        if (currentFull !== targetUrl) {
          window.location.href = targetUrl;
          return;
        }
      }
      const firstSection = document.querySelector('.view-section');
      viewId = firstSection ? firstSection.id.replace(/^view-/, '') : 'home';
    }

    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    const activeEl = document.getElementById(`view-${viewId}`);
    if (activeEl) activeEl.classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });

    const navLinks = document.getElementById('nav-links');
    if (navLinks) navLinks.classList.remove('open');

    if (pushUrl) {
      const targetUrl = VIEW_URL_MAP[viewId] || `/#${viewId}`;
      const currentFull = location.pathname + location.hash;
      if (currentFull !== targetUrl) {
        try {
          history.pushState({ viewId }, '', targetUrl);
        } catch (_) {
          if (location.hash !== `#${viewId}`) location.hash = `#${viewId}`;
        }
      }
      if (VIEW_TITLE_MAP[viewId]) document.title = VIEW_TITLE_MAP[viewId];
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });

    const hud = document.getElementById('mobile-hud');
    const simViews = ['tax', 'furusato', 'mortgage', 'income', 'fixed', 'retirement', 'education'];
    if (hud) hud.classList.toggle('visible', simViews.includes(viewId));

    if (viewId === 'world-life' && window.WorldLifeGame) window.WorldLifeGame.render();
    else if (viewId === 'ranking') renderRanking();
    else if (viewId === 'tax') calcTax();
    else if (viewId === 'furusato') calcFurusato();
    else if (viewId === 'mortgage') calcMortgage();
    else if (viewId === 'income') calcIncome();
    else if (viewId === 'fixed') calcFixed();
    else if (viewId === 'retirement') calcRetirement();
    else if (viewId === 'education') calcEducation();
    else if (viewId === 'report') renderTotalReport();
    else if (viewId === 'shop') renderShop();

    renderAdSenseSlots(activeEl);
    trackEvent('page_view', {
      page_path: location.pathname + location.hash,
      page_title: document.title,
      view_id: viewId
    });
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
      if (typeof fnName === 'function') fnName();
      else if (fnName === 'calcTax') calcTax();
      else if (fnName === 'calcFurusato') calcFurusato();
      else if (fnName === 'calcRetirement') calcRetirement();
    }
  }

  function toggleMobileMenu() {
    const navLinks = document.getElementById('nav-links');
    if (navLinks) {
      const open = navLinks.classList.toggle('open');
      const btn = document.querySelector('.mobile-menu-btn');
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
  }

  // 令和7〜8年分税制改正対応：給与所得控除（最低保障65万円・190万円以下一律65万円）
  function calcSalaryDeduction(gross) {
    if (gross <= 190) return 65;
    if (gross <= 360) return gross * 0.3 + 8;
    if (gross <= 660) return gross * 0.2 + 44;
    if (gross <= 850) return gross * 0.1 + 110;
    return 195;
  }

  // 令和7〜8年分税制改正対応：所得税の基礎控除（合計所得に応じた58万〜95万円の段階控除）
  function calcIncomeBasicDeduction(totalIncome) {
    if (totalIncome <= 132) return 95;
    if (totalIncome <= 336) return 88;
    if (totalIncome <= 489) return 68;
    if (totalIncome <= 655) return 63;
    if (totalIncome <= 2350) return 58;
    if (totalIncome <= 2400) return 48;
    if (totalIncome <= 2450) return 32;
    if (totalIncome <= 2500) return 16;
    return 0;
  }

  function calcResidentBasicDeduction(totalIncome) {
    if (totalIncome <= 2400) return 43;
    if (totalIncome <= 2450) return 29;
    if (totalIncome <= 2500) return 15;
    return 0;
  }

  function computeFurusatoLimit({ gross, familyType = 'single', idecoMonthly = 0, otherDed = 0 }) {
    const salaryDed = calcSalaryDeduction(gross);
    const totalIncome = Math.max(0, gross - salaryDed);
    const shaho = Math.min(180, gross * 0.148);
    const basicInc = calcIncomeBasicDeduction(totalIncome);
    const basicRes = calcResidentBasicDeduction(totalIncome);

    // 配偶者控除の所得制限（合計所得900万超で逓減、1,000万超で0）
    let spouseInc = 38, spouseRes = 33;
    if (totalIncome > 1000) { spouseInc = 0; spouseRes = 0; }
    else if (totalIncome > 950) { spouseInc = 13; spouseRes = 11; }
    else if (totalIncome > 900) { spouseInc = 26; spouseRes = 22; }

    const familyDedMap = {
      single: { inc: basicInc, res: basicRes, label: '独身・共働き' },
      spouse: { inc: basicInc + spouseInc, res: basicRes + spouseRes, label: '夫婦（配偶者控除あり）' },
      hs1: { inc: basicInc + 38, res: basicRes + 33, label: '共働き＋高校生1人' },
      uni1: { inc: basicInc + 63, res: basicRes + 45, label: '共働き＋大学生1人' },
      spouse_hs1: { inc: basicInc + spouseInc + 38, res: basicRes + spouseRes + 33, label: '夫婦＋高校生1人' },
      spouse_uni1: { inc: basicInc + spouseInc + 63, res: basicRes + spouseRes + 45, label: '夫婦＋大学生1人' },
      spouse_hs1_uni1: { inc: basicInc + spouseInc + 101, res: basicRes + spouseRes + 78, label: '夫婦＋高校生1人＋大学生1人' }
    };
    const fDed = familyDedMap[familyType] || familyDedMap.single;
    const idecoYearMan = (idecoMonthly * 12) / 10000;

    const taxableInc = Math.max(0, gross - salaryDed - shaho - fDed.inc - idecoYearMan - otherDed);
    const taxableRes = Math.max(0, gross - salaryDed - shaho - fDed.res - idecoYearMan - otherDed);

    let baseRate = 0.0;
    if (taxableInc > 1800) baseRate = 0.40;
    else if (taxableInc > 900) baseRate = 0.33;
    else if (taxableInc > 695) baseRate = 0.23;
    else if (taxableInc > 330) baseRate = 0.20;
    else if (taxableInc > 195) baseRate = 0.10;
    else if (taxableInc > 0) baseRate = 0.05;
    const marginalRate = baseRate * 1.021;

    const resTaxYen = taxableRes * 10000 * 0.10;
    if (resTaxYen <= 0) {
      return { limitYen: 0, safeLimitYen: 0, giftValueYen: 0, netProfitYen: 0, label: fDed.label, nonTaxable: true };
    }
    const rawLimit = Math.floor((resTaxYen * 0.2) / (0.9 - marginalRate) + 2000);
    const limitYen = rawLimit <= 2000 ? 0 : Math.floor(rawLimit / 1000) * 1000;
    const safeLimitYen = limitYen <= 2000 ? 0 : Math.max(2000, Math.floor((limitYen * 0.9) / 1000) * 1000);
    const giftValueYen = Math.round(limitYen * 0.3);
    const netProfitYen = Math.max(0, giftValueYen - 2000);
    return { limitYen, safeLimitYen, giftValueYen, netProfitYen, label: fDed.label, nonTaxable: limitYen === 0 };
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

  function isOfferLive(o) {
    if (!o || !o.url) return false;
    const vcApproved = Boolean(window.REALITY_ADS_CONFIG && window.REALITY_ADS_CONFIG.vcApproved);
    return /px\.a8\.net/.test(o.url) || (vcApproved && /ck\.jp\.ap\.valuecommerce\.com/.test(o.url));
  }

  function isOfferVcPending(o) {
    if (!o || !o.url) return false;
    const vcApproved = Boolean(window.REALITY_ADS_CONFIG && window.REALITY_ADS_CONFIG.vcApproved);
    return !vcApproved && /ck\.jp\.ap\.valuecommerce\.com/.test(o.url);
  }

  function renderOfferCard(offer, { headline, dynamicMetric = '', isUrgent = false, choiceLabel = '', contextQuest = 'unknown' } = {}) {
    if (!offer) return '';
    const isAff = isOfferLive(offer);
    const relAttr = isAff ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
    const prBadge = isAff ? '<span class="tag tag-emerald">PR</span>' : '<span class="tag">公式</span>';
    const subBadge = offer.badge ? `<span class="tag tag-cyan">${offer.badge}</span>` : '';
    const metricHtml = dynamicMetric
      ? `<div class="offer-dynamic-metric">${dynamicMetric}</div>`
      : '';
    const benefitsHtml = Array.isArray(offer.benefits) && offer.benefits.length
      ? `<ul class="offer-benefits">${offer.benefits.map(b => `<li>✔ ${b}</li>`).join('')}</ul>`
      : '';
    const pixelHtml = (isAff && offer.impPixel)
      ? `<img class="a8-imp-pixel" border="0" width="1" height="1" src="${offer.impPixel}" alt="" loading="lazy">`
      : '';
    const btnClass = isUrgent ? 'btn btn-secondary btn-sm' : (choiceLabel === '別ルートB' ? 'btn btn-cyan btn-sm' : 'btn btn-primary btn-sm');
    const btnStyle = isUrgent ? 'width:100%; border-color:var(--crimson);' : 'width:100%;';
    const baseCta = String(offer.cta || '').replace(/（PR）$/, '');
    const ctaLabel = isAff ? `${baseCta}（PR）` : baseCta;
    const kickerText = isUrgent
      ? '🆘 緊急クエスト：HP危険水域！'
      : choiceLabel
        ? `⚔ ${choiceLabel}：${offer.category}`
        : '⚔ 現実世界で装備を発動する';
    const safeOfferId = String(offer.id || 'offer').replace(/'/g, '');
    const safeQuest = String(contextQuest || 'unknown').replace(/'/g, '');

    return `
      <div class="dialogue-box offer-card ${isUrgent ? 'offer-card-urgent' : ''} ${choiceLabel === '別ルートB' ? 'offer-card-alt' : ''}" style="animation: fadeIn 0.25s ease; position:relative;">
        <div class="offer-card-head">
          <span class="offer-card-kicker">${kickerText}</span>
          <div class="offer-card-badges">${subBadge}${prBadge}</div>
        </div>
        ${offer.serviceName ? `<div class="offer-service-name">${offer.serviceName}</div>` : ''}
        ${metricHtml}
        <div class="offer-card-desc">${headline || offer.desc}</div>
        ${benefitsHtml}
        <a class="${btnClass}" style="${btnStyle}" href="${offer.url}" target="_blank" rel="${relAttr}" onclick="RealityApp.trackEvent('affiliate_click',{offer_id:'${safeOfferId}',quest:'${safeQuest}',is_affiliate:${isAff},slot:'${choiceLabel || 'single'}'})">▶ ${ctaLabel}</a>
        ${pixelHtml}
      </div>
    `;
  }

  function renderActionPanel(containerId, { offerKey, altOfferKey, customHeadline, dynamicMetric = '', altDynamicMetric = '', contextQuest = '', urgentFp = false, showMain = true }) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!showMain && !urgentFp) {
      el.innerHTML = '';
      return;
    }
    const offers = window.REALITY_STATS.affiliateOffers;
    let mainOffer = offers[offerKey];
    let usedFallbackMain = false;
    if (mainOffer && !isOfferLive(mainOffer) && offers.credit_card && isOfferLive(offers.credit_card)) {
      mainOffer = offers.credit_card;
      usedFallbackMain = true;
    }
    const vcApproved = Boolean(window.REALITY_ADS_CONFIG && window.REALITY_ADS_CONFIG.vcApproved);
    const urgentOffer = vcApproved ? offers.fp_consult : (offers.cheap_sim || offers.fp_consult);

    const resolvedAltKey = altOfferKey || (urgentFp && offerKey !== 'fp_consult' ? 'fp_consult' : ALT_OFFER_MAP[offerKey]);
    let altOffer = resolvedAltKey && resolvedAltKey !== offerKey ? offers[resolvedAltKey] : null;
    if (altOffer && !isOfferLive(altOffer)) {
      const candidates = ['cheap_sim', 'credit_card', 'furusato'].map(k => offers[k]).filter(o => o && isOfferLive(o) && (!mainOffer || o.id !== mainOffer.id));
      altOffer = candidates[0] || null;
    }
    if (altOffer && mainOffer && altOffer.id === mainOffer.id) altOffer = null;
    const questTag = contextQuest || containerId.replace('-action-panel', '');
    const mainHeadline = usedFallbackMain ? mainOffer.desc : customHeadline;

    if (showMain && mainOffer && altOffer) {
      const isAltUrgent = Boolean(urgentFp && altOffer.id === urgentOffer.id);
      el.innerHTML = `
        <div class="offer-compare-wrap">
          <div class="offer-compare-title">🎯 あなたの診断結果から導き出した「2つの現実攻略ルート」（PR含む）</div>
          <div class="offer-compare-grid">
            ${renderOfferCard(mainOffer, { headline: mainHeadline, dynamicMetric, isUrgent: false, choiceLabel: 'おすすめA', contextQuest: questTag })}
            ${renderOfferCard(altOffer, {
              headline: isAltUrgent
                ? 'このまま放置すると家計ダメージが拡大中。まずは即効性の高い固定費・家計見直しから着手しよう。'
                : altOffer.desc,
              dynamicMetric: altDynamicMetric,
              isUrgent: isAltUrgent,
              choiceLabel: isAltUrgent ? '' : '別ルートB',
              contextQuest: questTag
            })}
          </div>
        </div>
      `;
      return;
    }

    let html = '';
    if (showMain && mainOffer) {
      html += renderOfferCard(mainOffer, { headline: mainHeadline, dynamicMetric, isUrgent: false, contextQuest: questTag });
    }
    if (urgentFp && urgentOffer && (!showMain || !mainOffer || mainOffer.id !== urgentOffer.id)) {
      html += renderOfferCard(urgentOffer, {
        headline: 'このまま放置すると家計ダメージが拡大中。まずは即効性の高い固定費・家計見直しから着手しよう。',
        dynamicMetric: altDynamicMetric,
        isUrgent: true,
        contextQuest: questTag
      });
    }
    el.innerHTML = html;
  }

  // =========================
  // ⚡ 3秒・日本人生ガチャ（厚労省比率に準拠）
  // =========================
  let lastQuickGacha = null;
  function rollQuickGacha(isUserClick = false) {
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
    if (isUserClick) trackEvent('quick_gacha_roll', { pref: region.name, job: job.id, hensachi: Number(hensachi) });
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
          <button class="btn btn-cyan btn-sm" onclick="RealityApp.downloadQuickGachaCard()">📤 画像シェア</button>
          <button class="btn btn-secondary btn-sm" onclick="RealityApp.shareQuickGacha()">𝕏 ポスト</button>
          <button class="btn btn-emerald btn-sm" onclick="RealityApp.shareQuickGachaLine()">💬 LINE</button>
        </div>
      </div>
    `;
  }

  function buildQuickGachaSharePayload() {
    if (!lastQuickGacha) return null;
    const g = lastQuickGacha;
    const tsukkomi = parseFloat(g.hensachi) >= 62
      ? '完全に勝ち組スタート引いたわ、すまんな'
      : parseFloat(g.hensachi) <= 46
        ? 'これ詰んでない？誰かリセマラさせてくれ…'
        : '令和のリアルすぎて笑えないんだが';
    const text = `【3秒・日本人生ガチャ】\n${g.region.icon}${g.region.name} × ${g.family.label} × ${g.job.icon}${g.job.name} を引いた！\n推定年収 ${g.estSalary}万円 ／ スタート偏差値 ${g.hensachi}\n「${tsukkomi}」\nあなたの出身県は何モード？👇\n#現実直視RPG #日本人生ガチャ`;
    return { text, url: 'https://okanerpg.com/japan-life/' };
  }

  function shareQuickGacha() {
    const payload = buildQuickGachaSharePayload();
    if (!payload) return;
    const g = lastQuickGacha;
    trackEvent('share_x', { quest: 'quick_gacha', pref: g.region.name, hensachi: Number(g.hensachi) });
    window.open(`https://x.com/intent/tweet?text=${encodeURIComponent(payload.text)}&url=${encodeURIComponent(payload.url)}`, '_blank', 'noopener,noreferrer');
  }

  function shareQuickGachaLine() {
    const payload = buildQuickGachaSharePayload();
    if (!payload) return;
    const g = lastQuickGacha;
    trackEvent('share_line', { quest: 'quick_gacha', pref: g.region.name, hensachi: Number(g.hensachi) });
    window.open(`https://line.me/R/share?text=${encodeURIComponent(`${payload.text}\n${payload.url}`)}`, '_blank', 'noopener,noreferrer');
  }

  function downloadQuickGachaCard() {
    if (!lastQuickGacha) return;
    const g = lastQuickGacha;
    trackEvent('download_result_card', { quest: 'quick_gacha', pref: g.region.name });
    const hp = Math.min(99, Math.max(15, Math.round((parseFloat(g.hensachi) - 25) * 1.9)));
    const rank = parseFloat(g.hensachi) >= 65 ? 'SS' : parseFloat(g.hensachi) >= 58 ? 'S' : parseFloat(g.hensachi) >= 52 ? 'A' : parseFloat(g.hensachi) >= 46 ? 'B' : 'C';
    generateResultCard({
      questName: '3秒・日本47都道府県 人生ガチャ',
      title: `${g.region.name} × ${g.family.label} × ${g.job.name}`,
      hp,
      rankOverride: rank,
      icon: g.region.icon,
      shareUrl: 'https://okanerpg.com/japan-life/',
      metrics: [
        { label: 'スタート人生偏差値', value: `偏差値 ${g.hensachi}` },
        { label: '推定年収目安', value: `${g.estSalary}万円` },
        { label: '生涯手取り予測', value: `約${g.estNetLife}億円` },
        { label: '生涯天引き消滅試算', value: `約${g.estTaxLostMan.toLocaleString()}万円` }
      ]
    });
  }

  // =========================
  // 💸 手取りの現実（天引きスライム診断）
  // =========================
  function calcTax(silent = false) {
    const grossEl = document.getElementById('t-gross');
    if (!grossEl) return;
    const gross = Number(grossEl.value);
    document.getElementById('t-gross-val').textContent = `${gross.toLocaleString()}万円`;

    const shaho = Math.min(180, Math.round(gross * 0.148));
    const salaryDed = calcSalaryDeduction(gross);
    const totalIncome = Math.max(0, gross - salaryDed);
    const basicInc = calcIncomeBasicDeduction(totalIncome);
    const basicRes = calcResidentBasicDeduction(totalIncome);
    const taxable = Math.max(0, gross - shaho - salaryDed - basicInc);
    const taxableRes = Math.max(0, gross - shaho - salaryDed - basicRes);
    const calcIncomeTaxRaw = (t) => {
      if (t <= 0) return 0;
      let val = 0;
      if (t <= 195) val = t * 0.05;
      else if (t <= 330) val = t * 0.10 - 9.75;
      else if (t <= 695) val = t * 0.20 - 42.75;
      else if (t <= 900) val = t * 0.23 - 63.6;
      else if (t <= 1800) val = t * 0.33 - 153.6;
      else val = t * 0.40 - 279.6;
      return Math.max(0, val * 1.021);
    };
    const rawIncomeTax = calcIncomeTaxRaw(taxable);
    const incomeTax = Math.max(0, Math.round(rawIncomeTax));
    const rawResidentTax = taxableRes * 0.10;
    const residentTax = Math.max(0, Math.round(rawResidentTax));

    const fuRes = computeFurusatoLimit({ gross, familyType: 'single', idecoMonthly: 0, otherDed: 0 });
    const furusatoLimitMan = Math.round((fuRes.limitYen / 10000) * 10) / 10;
    // 2026年12月施行の制度改正後：企業年金なし会社員の上限（月6.2万円＝年74.4万円）
    const idecoAnnualMaxMan = 74.4;
    const rawIncomeTaxAfterIdeco = calcIncomeTaxRaw(Math.max(0, taxable - idecoAnnualMaxMan));
    const rawResidentTaxAfterIdeco = Math.max(0, taxableRes - idecoAnnualMaxMan) * 0.10;
    const idecoAnnualSave = Math.round(((rawIncomeTax + rawResidentTax) - (rawIncomeTaxAfterIdeco + rawResidentTaxAfterIdeco)) * 10) / 10;

    let totalTax = shaho + incomeTax + residentTax;
    const sk = activeSkills.tax;
    let saved = 0;
    if (sk.has('ideco')) saved += idecoAnnualSave;
    if (sk.has('furusato')) saved += Math.round(fuRes.netProfitYen / 10000 * 10) / 10;
    saved = Math.round(saved * 10) / 10;
    const displayTax = Math.max(0, Math.round(totalTax - (sk.has('ideco') ? idecoAnnualSave : 0)));

    const net = Math.max(0, Math.round(gross - displayTax + (sk.has('furusato') ? fuRes.netProfitYen / 10000 : 0)));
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
    document.getElementById('t-dialogue').textContent = `▶ 天引きスライムの先制攻撃！あなたの額面 ${gross}万円から年間 ${displayTax}万円（月約${Math.round(displayTax * 10000 / 12).toLocaleString()}円）を容赦なく吸収した！${saved > 0 ? `（節税＆返礼品魔法で年約+${saved}万円相当を奪還中！）` : '事業主負担社保や消費税を含めると実質「五公五民」…下の節税スキルで反撃せよ！'}`;

    if (!silent) updateMobileHud('🫠', takeHomePct, `手取り ${net}万`);
    saveSnapshot('tax', {
      hp: takeHomePct,
      gross,
      net,
      totalTax: displayTax,
      furusatoLimit: furusatoLimitMan,
      idecoAnnualSave,
      potentialYearlySave: Math.round(((fuRes.netProfitYen / 10000) + idecoAnnualSave) * 10) / 10
    });

    const taxOfferKey = sk.has('furusato') ? 'furusato' : (sk.has('ideco') ? 'nisa_account' : 'furusato');
    renderActionPanel('t-action-panel', {
      offerKey: taxOfferKey,
      contextQuest: 'tax',
      showMain: true,
      urgentFp: takeHomePct < 72,
      dynamicMetric: `💡 年収${gross}万円の試算：ふるさと納税 上限目安 約${fuRes.limitYen.toLocaleString()}円（返礼品 約${fuRes.giftValueYen.toLocaleString()}円相当）`,
      altDynamicMetric: `💡 iDeCo満額（月6.2万円）併用なら毎年 約${idecoAnnualSave}万円の節税ポテンシャル`,
      customHeadline: taxOfferKey === 'furusato'
        ? `年間 ${displayTax}万円の天引きに対抗！まずは実質2,000円で返礼品を奪還できる「ふるさと納税」から現実で装備しよう。`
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
    trackEvent('quest_skill_toggle', { quest, skill: skillId, active: set.has(skillId) });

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
    const loanEl = document.getElementById('m-loan');
    if (!loanEl) return;
    let loan = Number(loanEl.value);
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
    const refiSaveMan = Math.max(0, Math.round(((pmt(loan, rate, years) - pmt(loan, Math.max(0.2, rate - 0.25), years)) * years * 12) / 10000));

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

    updateMobileHud('🏠', hp, `負担率 ${burdenPct.toFixed(1)}%`);
    saveSnapshot('mortgage', { hp, loan, years, rate, burdenPct: Number(burdenPct.toFixed(1)), diff10TotalMan, refiSaveMan });

    renderActionPanel('m-action-panel', {
      offerKey: 'mortgage_refinance',
      contextQuest: 'mortgage',
      dynamicMetric: `💡 あなたの試算：金利-0.25%借り換えで総返済 約${refiSaveMan.toLocaleString()}万円削減の余地`,
      altDynamicMetric: `💡 金利+1.0%で総返済 +${diff10TotalMan.toLocaleString()}万円増 → 保険・固定費も含めて無料診断`,
      customHeadline: `金利+1.0%で総返済額が +${diff10TotalMan.toLocaleString()}万円 増える試算。まずは無料の借り換え一括比較で削減額を確認しよう！`,
      urgentFp: hp < 40
    });
  }

  // =========================
  // 2. 生涯年収インフレクエスト
  // =========================
  function calcIncome() {
    const ageEl = document.getElementById('i-age');
    if (!ageEl) return;
    const age = Number(ageEl.value);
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
    const careerGainMan = Math.round(80 * yearsLeft);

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

    updateMobileHud('📈', hp, `目減り -${loss}万`);
    saveSnapshot('income', { hp, age, salary, loss, investFuture, careerGainMan });

    renderActionPanel('i-action-panel', {
      offerKey: sk.has('career') ? 'career_change' : 'nisa_account',
      contextQuest: 'income',
      showMain: true,
      urgentFp: hp < 45,
      dynamicMetric: sk.has('career')
        ? `💡 あなたの試算：年収+80万UPで65歳までの生涯収入 約+${careerGainMan.toLocaleString()}万円`
        : `💡 あなたの試算：インフレ実質目減り -${loss.toLocaleString()}万円 ／ 積立投資の将来価値 +${investFuture.toLocaleString()}万円`,
      altDynamicMetric: `💡 キャリア見直しで年収+80万なら65歳まで累計 約+${careerGainMan.toLocaleString()}万円`,
      customHeadline: sk.has('career')
        ? `転職ブーストON！インフレに負けない年収アップに向けて、まずは無料でキャリア相談・求人をチェックしよう。`
        : `インフレ目減り -${loss.toLocaleString()}万円に対抗するには、新NISAでの長期積立が最強の盾になる！`
    });
  }

  // =========================
  // 3. 固定費討伐クエスト
  // =========================
  function calcFixed() {
    const mobileEl = document.getElementById('f-mobile');
    if (!mobileEl) return;
    let mobile = Number(mobileEl.value);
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
    const fixedSaveMonthly = Math.max(0, mobile - 2980) + Math.round(ins * 0.35);
    const fixedSave10yr = Math.round((fixedSaveMonthly * 120) / 10000);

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

    updateMobileHud('👾', hp, `10年 -${Math.round(tenYear / 10000)}万`);
    saveSnapshot('fixed', {
      hp,
      monthlyTotal,
      tenYearMan: Math.round(tenYear / 10000),
      fixedSaveYearlyMan: Math.round((fixedSaveMonthly * 12) / 10000),
      fixedSave10yr,
      topBoss: enemies[0].name
    });

    renderActionPanel('f-action-panel', {
      offerKey: enemies[0].offer,
      contextQuest: 'fixed',
      dynamicMetric: `💡 あなたの試算：通信・保険の見直しで月 約${fixedSaveMonthly.toLocaleString()}円（10年で約${fixedSave10yr.toLocaleString()}万円）削減余地`,
      altDynamicMetric: `💡 10年間の固定費総ダメージ ${Math.round(tenYear / 10000).toLocaleString()}万円を一気に圧縮`,
      customHeadline: `あなたの最優先討伐ターゲットは「${enemies[0].name}（月${enemies[0].val.toLocaleString()}円）」。ここを倒すだけで10年間の家計ダメージが激減する！`,
      urgentFp: hp < 40
    });
  }

  // =========================
  // 4. 老後資金ダンジョン（高DPI Canvas対応）
  // =========================
  function calcRetirement(silent = false) {
    const ageEl = document.getElementById('r-age');
    if (!ageEl) return;
    const age = Number(ageEl.value);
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
      if (a >= 65 && bal <= 0 && zeroAge === null) zeroAge = a;
      if (a < 65) {
        bal = (bal > 0 ? bal * (1 + yieldPct) : bal) + monthly * 12;
      } else {
        bal = (bal > 0 ? bal * (1 + yieldPct * 0.5) : bal) - withdraw * 12;
      }
    }

    let extraBal = asset;
    for (let a = age; a < 65; a++) extraBal = (extraBal > 0 ? extraBal * (1 + yieldPct) : extraBal) + (monthly + 2) * 12;
    const extraAt65Man = Math.max(0, Math.round(extraBal - at65));

    const hp = (zeroAge === null && at90 > 0)
      ? 90
      : zeroAge === null
        ? 45
        : Math.max(5, Math.min(82, Math.round((zeroAge - 65) * 2.7)));
    document.getElementById('r-hp-text').textContent = `${hp} / 100`;
    const bar = document.getElementById('r-hp-bar');
    bar.style.width = `${hp}%`;
    bar.className = `bar-fill ${hpClass(hp)}`;

    document.getElementById('r-at65').textContent = `${at65.toLocaleString()}万円`;
    document.getElementById('r-at90').textContent = `${at90.toLocaleString()}万円`;
    document.getElementById('r-zero-age').textContent = (zeroAge === null && at90 > 0) ? '95歳でも残る' : `${zeroAge ?? 65}歳ごろ`;

    document.getElementById('r-title').textContent = hp >= 75 ? '老後2000万の虚無を完全攻略' : hp >= 40 ? '老後サバイバー（要対策）' : '老後破綻ルート突入中（危険）';
    document.getElementById('r-dialogue').textContent = (zeroAge === null && at90 > 0)
      ? `▶ 予言の書：95歳時点でも資産が残る盤石の布陣！長寿リスクを完全に攻略している。`
      : `▶ 予言の書が光った…「あなたは ${zeroAge ?? 65}歳で 貯金0円になる」。平均寿命までまだ残っているのにどうする！？`;

    drawRetirementChart(points);
    if (!silent) {
      markQuestCleared('retirement');
      updateMobileHud('🕳️', hp, (zeroAge === null && at90 > 0) ? '95歳OK' : `${zeroAge ?? 65}歳枯渇`);
    }
    saveSnapshot('retirement', { hp, age, at65, at90, zeroAge: (zeroAge === null && at90 > 0) ? null : (zeroAge ?? 65), extraAt65Man });

    renderActionPanel('r-action-panel', {
      offerKey: (zeroAge === null && at90 > 0) ? 'nisa_account' : 'fp_consult',
      contextQuest: 'retirement',
      dynamicMetric: (zeroAge === null && at90 > 0)
        ? `💡 あなたの試算：65歳時点 ${at65.toLocaleString()}万円 ／ 積立+2万/月でさらに +${extraAt65Man.toLocaleString()}万円`
        : `💡 あなたの試算：${zeroAge ?? 65}歳で資金枯渇予測 ／ 積立+2万/月なら65歳資産 +${extraAt65Man.toLocaleString()}万円`,
      altDynamicMetric: `💡 65歳時点の資産 ${at65.toLocaleString()}万円を非課税枠で効率化`,
      customHeadline: (zeroAge === null && at90 > 0)
        ? `盤石な老後プラン！新NISAの非課税枠を最大限に活用してさらに盤石にしよう。`
        : `${zeroAge ?? 65}歳での資金枯渇を回避せよ！無料FP相談であなた専用の老後ライフプラン表を作成しよう。`,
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
    if (Math.abs(zeroY - padT) > 16) ctx.fillText('0万', 22, zeroY + 4);
    ctx.fillText(`${points[0].age}歳`, padL, h - 8);
    const idx65 = points.findIndex(p => p.age === 65);
    if (idx65 >= 0) ctx.fillText('65歳', toX(idx65), h - 8);
    ctx.fillText('95歳', w - padR - 28, h - 8);
  }

  // =========================
  // 5. 子育て・教育費クエスト
  // =========================
  function calcEducation(silent = false) {
    const kidsEl = document.getElementById('e-kids');
    if (!kidsEl) return;
    const kids = Number(kidsEl.value);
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
    // 拡充後児童手当目安：第1〜2子 約234万円/人、第3子以降は月3万円（約648万円/人）
    const allowanceTotal = kids <= 2 ? kids * 234 : (2 * 234 + (kids - 2) * 648);
    const netEduNeed = Math.max(0, total - allowanceTotal);

    const hp = Math.max(10, Math.min(100, Math.round(105 - total / 48)));
    document.getElementById('e-hp-text').textContent = `${hp} / 100`;
    const bar = document.getElementById('e-hp-bar');
    bar.style.width = `${hp}%`;
    bar.className = `bar-fill ${hpClass(hp)}`;

    document.getElementById('e-per-kid').textContent = `${perKid.toLocaleString()}万円`;
    document.getElementById('e-total').textContent = `${total.toLocaleString()}万円`;
    document.getElementById('e-monthly-need').textContent = `${monthlySave.toLocaleString()}円/月`;

    document.getElementById('e-title').textContent = total > 2500 ? '学費のために生きるATM勇者' : total > 1400 ? 'バランス進路の保護者勇者' : '公立中心の堅実育成ルート';
    document.getElementById('e-dialogue').textContent = `▶ 教育費ドラゴンのブレス！子ども ${kids}人の推定総額は ${total.toLocaleString()}万円（月${monthlySave.toLocaleString()}円ペース）。児童手当（計約${allowanceTotal.toLocaleString()}万円目安）と新NISAで迎撃せよ！`;
    if (!silent) {
      markQuestCleared('education');
      updateMobileHud('🐉', hp, `総額 ${total}万`);
    }
    saveSnapshot('education', { hp, kids, total, monthlySave, netEduNeed });

    renderActionPanel('e-action-panel', {
      offerKey: 'fp_consult',
      contextQuest: 'education',
      dynamicMetric: `💡 あなたの試算：総額 ${total.toLocaleString()}万円（児童手当控除後の実質目安 約${netEduNeed.toLocaleString()}万円）`,
      altDynamicMetric: `💡 月${monthlySave.toLocaleString()}円の準備を新NISA積立で効率化`,
      customHeadline: `教育費 ${total.toLocaleString()}万円＋老後資金を両立できるか？無料FP相談で家計シミュレーションを作ろう。`,
      urgentFp: hp < 45
    });
  }

  // =========================
  // 6. 🎁 ふるさと納税・上限ダンジョン（総務省計算式モデル）
  // =========================
  function calcFurusato(silent = false) {
    const grossEl = document.getElementById('fu-gross');
    if (!grossEl) return;
    const gross = Number(grossEl.value);
    const familyType = document.getElementById('fu-family')?.value || 'single';
    const idecoMonthly = Number(document.getElementById('fu-ideco')?.value || 0);
    const otherDed = Number(document.getElementById('fu-other')?.value || 0);

    const grossValEl = document.getElementById('fu-gross-val');
    const idecoValEl = document.getElementById('fu-ideco-val');
    const otherValEl = document.getElementById('fu-other-val');
    if (grossValEl) grossValEl.textContent = `${gross.toLocaleString()}万円`;
    if (idecoValEl) idecoValEl.textContent = `${idecoMonthly.toLocaleString()}円/月`;
    if (otherValEl) otherValEl.textContent = `${otherDed.toLocaleString()}万円`;

    const res = computeFurusatoLimit({ gross, familyType, idecoMonthly, otherDed });
    const { limitYen, safeLimitYen, giftValueYen, netProfitYen, label, nonTaxable } = res;

    const hp = nonTaxable ? 20 : Math.max(20, Math.min(100, Math.round(25 + Math.min(75, (limitYen / 180000) * 75))));
    document.getElementById('fu-hp-text').textContent = nonTaxable ? '控除枠なし' : `上限 ${limitYen.toLocaleString()}円`;
    const bar = document.getElementById('fu-hp-bar');
    bar.style.width = `${hp}%`;
    bar.className = `bar-fill ${hpClass(hp)}`;

    document.getElementById('fu-limit').textContent = nonTaxable ? '0円（対象外）' : `${limitYen.toLocaleString()}円`;
    document.getElementById('fu-safe').textContent = nonTaxable ? '0円' : `${safeLimitYen.toLocaleString()}円`;
    document.getElementById('fu-gift').textContent = nonTaxable ? '0円' : `約${giftValueYen.toLocaleString()}円相当`;
    document.getElementById('fu-profit').textContent = nonTaxable ? '0円' : `+${netProfitYen.toLocaleString()}円`;

    const riceKg = Math.max(5, Math.floor(limitYen / 12000) * 10);
    const title = nonTaxable ? '非課税ゾーン（今は手元資金を守る賢者）'
      : limitYen >= 150000 ? '返礼品フルコースを制する納税貴族'
      : limitYen >= 70000 ? '実質2,000円で食費を削る節税ハンター'
      : limitYen >= 30000 ? '賢く返礼品を奪還する堅実勇者'
      : '無理せず安全ラインで回収する見習い勇者';

    const lootNote = nonTaxable
      ? '各種控除により住民税所得割が0円となる試算のため、ふるさと納税の控除枠はありません（寄付すると全額自己負担になります）。'
      : limitYen >= 60000
        ? `お米なら約${riceKg}kg相当、または黒毛和牛＋日用品セットまで実質2,000円で獲得可能！`
        : `お米約${riceKg}kgやトイレットペーパー・ティッシュなど生活必需品の補填に最適！`;

    document.getElementById('fu-title').textContent = title;
    document.getElementById('fu-dialogue').textContent = nonTaxable
      ? `▶ ${lootNote}`
      : `▶ 返礼品トレジャーミミック出現！年収${gross}万円（${label}）の上限目安は ${limitYen.toLocaleString()}円（安全ライン ${safeLimitYen.toLocaleString()}円）。${lootNote}${idecoMonthly > 0 ? '（※iDeCo掛金による上限変動も反映済み）' : ''}`;

    if (!silent) {
      markQuestCleared('furusato');
      updateMobileHud('🎁', hp, nonTaxable ? '対象外' : `上限 ${(limitYen / 10000).toFixed(1)}万`);
    }
    saveSnapshot('furusato', { hp, gross, limitYen, safeLimitYen, giftValueYen, netProfitYen });

    renderActionPanel('fu-action-panel', {
      offerKey: nonTaxable ? 'nisa_account' : 'furusato',
      altOfferKey: nonTaxable ? 'fp_consult' : 'nisa_account',
      contextQuest: 'furusato',
      showMain: true,
      urgentFp: false,
      dynamicMetric: nonTaxable
        ? `💡 控除枠が小さい場合は、非課税で資産を育てられる新NISAの活用が優先度高め！`
        : `💡 あなたの控除上限目安：約${limitYen.toLocaleString()}円（実質2,000円で約${giftValueYen.toLocaleString()}円相当の返礼品！）`,
      altDynamicMetric: `💡 浮いた食費・日用品費（年約${netProfitYen.toLocaleString()}円分）を新NISA積立に回そう`,
      customHeadline: nonTaxable
        ? `現在は税負担が軽く控除枠がないため、無理に寄付せず新NISAや固定費見直しで資産を伸ばそう！`
        : `上限目安 ${limitYen.toLocaleString()}円（安全ライン ${safeLimitYen.toLocaleString()}円）の範囲内で、今年分の返礼品を忘れずに回収しよう！`
    });
  }

  function jumpToTaxFromFurusato() {
    const gross = Number(document.getElementById('fu-gross')?.value || 500);
    if (!document.getElementById('view-tax')) {
      window.location.href = `/tax/?gross=${encodeURIComponent(gross)}`;
      return;
    }
    clampRangeInput('t-gross', gross);
    navigate('tax');
  }

  // =========================
  // 🏪 現実の武器屋（A8.net公式サービス ＋ Amazon攻略本・節約アイテム）
  // =========================
  function buildAmazonUrl(item, tag) {
    if (item.customUrl) return item.customUrl;
    // 物販：楽天市場（A8楽天アフィリエイト、稼働中）
    const dest = `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(item.query || item.title)}/`;
    return `https://px.a8.net/svt/ejp?a8mat=3H7QA7+CL2WWQ+2HOM+BW8O1&a8ejpredirect=${encodeURIComponent(dest)}`;
  }

  function renderShop() {
    const grid = document.getElementById('shop-grid');
    if (grid) {
      const order = ['mortgage_refinance', 'fp_consult', 'nisa_account', 'furusato', 'cheap_sim', 'credit_card', 'career_change', 'doda_challenge'];
      const offers = Object.values(window.REALITY_STATS.affiliateOffers)
        .sort((a, b) => {
          const ia = order.indexOf(a.id);
          const ib = order.indexOf(b.id);
          return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
        });
      grid.innerHTML = offers.map(o => {
        const isAff = isOfferLive(o);
        const isPending = isOfferVcPending(o);
        const relAttr = isAff ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
        const prBadge = isAff
          ? '<span class="tag tag-emerald">PR</span>'
          : isPending
            ? '<span class="tag">⏳ 審査中</span>'
            : '<span class="tag">公式</span>';
        const subBadge = o.badge ? `<span class="tag tag-cyan">${o.badge}</span>` : '';
        const benefitsHtml = Array.isArray(o.benefits) && o.benefits.length
          ? `<ul class="offer-benefits">${o.benefits.map(b => `<li>✔ ${b}</li>`).join('')}</ul>`
          : '';
        const imp = (isAff && o.impPixel)
          ? `<img class="a8-imp-pixel" border="0" width="1" height="1" src="${o.impPixel}" alt="" loading="lazy">`
          : '';
        const baseCta = String(o.cta || '').replace(/（PR）$/, '');
        const ctaLabel = isAff ? `${baseCta}（PR）` : baseCta;
        const actionHtml = isPending
          ? `<button type="button" class="btn btn-secondary btn-sm" disabled style="opacity:0.65; cursor:not-allowed;">⏳ 提携審査中・まもなく公開</button>`
          : `<a class="btn ${isAff ? 'btn-primary' : 'btn-secondary'} btn-sm" href="${o.url}" target="_blank" rel="${relAttr}" onclick="RealityApp.trackEvent('affiliate_click',{offer_id:'${o.id}',quest:'shop',is_affiliate:${isAff},slot:'shop'})">▶ ${ctaLabel}</a>`;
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
            ${actionHtml}
            ${imp}
          </article>
        `;
      }).join('');
    }

    const adsCfg = window.REALITY_ADS_CONFIG || {};
    const amazonCfg = adsCfg.amazon || {};
    const tag = (amazonCfg.associateTag || '').trim();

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
            <a class="btn btn-amazon btn-sm" href="${url}" target="_blank" rel="noopener noreferrer sponsored" onclick="RealityApp.trackEvent('affiliate_click',{offer_id:'${book.id}',quest:'shop_book',is_affiliate:true,slot:'rakuten'})">🛒 楽天市場で見る（PR）</a>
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
            <a class="btn btn-amazon btn-sm" href="${url}" target="_blank" rel="noopener noreferrer sponsored" onclick="RealityApp.trackEvent('affiliate_click',{offer_id:'${item.id}',quest:'shop_goods',is_affiliate:true,slot:'rakuten'})">🛒 楽天市場で探す（PR）</a>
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
      furusato: 'https://okanerpg.com/furusato/',
      mortgage: 'https://okanerpg.com/mortgage/',
      income: 'https://okanerpg.com/income/',
      fixed: 'https://okanerpg.com/fixed/',
      retirement: 'https://okanerpg.com/retirement/',
      education: 'https://okanerpg.com/education/',
      report: 'https://okanerpg.com/'
    };
    return map[quest] || `https://okanerpg.com/#${quest}`;
  }

  function buildQuestShareText(quest) {
    if (quest === 'tax') {
      return `【現実直視RPG｜手取り診断】\n額面${document.getElementById('t-gross-val').textContent}なのに天引きスライムに削られて${document.getElementById('t-hp-text').textContent}（年間手取り${document.getElementById('t-net').textContent}）だった🫠\n称号：${document.getElementById('t-title').textContent}\nみんな何%残ってる？👇\n#現実直視RPG #手取りの現実`;
    } else if (quest === 'furusato') {
      return `【現実直視RPG｜ふるさと納税・上限診断】\n年収${document.getElementById('fu-gross-val').textContent}の控除上限目安は ${document.getElementById('fu-limit').textContent}（返礼品 ${document.getElementById('fu-gift').textContent}／実質おトク ${document.getElementById('fu-profit').textContent}）🎁\n称号：${document.getElementById('fu-title').textContent}\nあなたの上限はいくら？👇\n#現実直視RPG #ふるさと納税`;
    } else if (quest === 'mortgage') {
      return `【現実直視RPG｜住宅ローン耐久】\n金利+1.5%の魔王に挑んだ結果…家計耐久HP ${document.getElementById('m-hp-text').textContent}！\n称号：${document.getElementById('m-title').textContent}\n変動金利組、これ耐えられる？👇\n#現実直視RPG #住宅ローン`;
    } else if (quest === 'income') {
      return `【現実直視RPG｜生涯年収インフレ】\nステルス値上げによる実質目減り額 ${document.getElementById('i-loss').textContent}…！\n称号：${document.getElementById('i-title').textContent}\n現金貯金だけで生き残れる？👇\n#現実直視RPG #インフレ`;
    } else if (quest === 'fixed') {
      return `【現実直視RPG｜固定費討伐】\n10年間の固定費ダメージ ${document.getElementById('f-10yr').textContent}！最大の敵は「${document.getElementById('f-boss').textContent}」\nみんな固定費いくら吸われてる？👇\n#現実直視RPG #固定費削減`;
    } else if (quest === 'retirement') {
      return `【現実直視RPG｜老後資金ダンジョン】\n資産が尽きる年齢：${document.getElementById('r-zero-age').textContent}（90歳時：${document.getElementById('r-at90').textContent}）\n称号：${document.getElementById('r-title').textContent}\nあなたの老後HPは？👇\n#現実直視RPG #老後資金`;
    } else if (quest === 'education') {
      return `【現実直視RPG｜子育て教育費】\n教育費ドラゴンの総額は ${document.getElementById('e-total').textContent}！\n称号：${document.getElementById('e-title').textContent}\n私立ルートえぐすぎない？👇\n#現実直視RPG #教育費`;
    } else if (quest === 'report') {
      const summary = computeTotalReportSummary();
      return `【現実直視RPG｜総合・家計戦闘力レポート】\n総合家計HP：${summary.avgHp}/100（ランク ${summary.rank}／偏差値 ${summary.hensachi}）\n称号：${summary.title}\n最優先の弱点：${summary.weakest.label}（HP ${summary.weakest.hp}）\nあなたの家計戦闘力はいくつ？👇\n#現実直視RPG #家計診断`;
    }
    return '【現実直視RPG】政府統計で自分の家計HPを診断しよう！👇\n#現実直視RPG';
  }

  function shareQuest(quest) {
    trackEvent('share_x', { quest });
    const text = buildQuestShareText(quest);
    window.open(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(getQuestUrl(quest))}`, '_blank', 'noopener,noreferrer');
  }

  function shareQuestLine(quest) {
    trackEvent('share_line', { quest });
    const text = buildQuestShareText(quest);
    const url = getQuestUrl(quest);
    window.open(`https://line.me/R/share?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank', 'noopener,noreferrer');
  }

  function copyQuestShare(quest, btnEl) {
    trackEvent('copy_share', { quest });
    const fullText = `${buildQuestShareText(quest)}\n${getQuestUrl(quest)}`;
    const done = () => {
      if (!btnEl) return;
      const orig = btnEl.textContent;
      btnEl.textContent = '✓ コピー済';
      setTimeout(() => { btnEl.textContent = orig; }, 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(fullText).then(done).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = fullText;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (_) {}
      document.body.removeChild(ta);
    }
  }

  function generateResultCard({ questName, title, hp, metrics, icon = '⚔️', shareUrl = 'https://okanerpg.com/', rankOverride = '' }) {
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
    const rankColorMap = { SSS: '#f5c542', SS: '#f5c542', S: '#34d399', A: '#38bdf8', B: '#fb923c', C: '#f87171', D: '#ef4444', '詰': '#ef4444' };
    const defaultRank = hp >= 85 ? 'SS' : hp >= 72 ? 'S' : hp >= 58 ? 'A' : hp >= 44 ? 'B' : hp >= 30 ? 'C' : '詰';
    const finalRank = rankOverride || defaultRank;
    const rankInfo = { rank: finalRank, color: rankColorMap[finalRank] || '#f5c542' };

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
    trackEvent('download_result_card', { quest });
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
    } else if (quest === 'furusato') {
      generateResultCard({
        questName: 'ふるさと納税・上限ダンジョン',
        title: document.getElementById('fu-title').textContent,
        hp: snapshots.furusato?.hp ?? 75,
        icon: '🎁',
        shareUrl: 'https://okanerpg.com/furusato/',
        metrics: [
          { label: '控除上限額の目安', value: document.getElementById('fu-limit').textContent },
          { label: '安全ライン（90%目安）', value: document.getElementById('fu-safe').textContent },
          { label: '返礼品の価値目安（30%）', value: document.getElementById('fu-gift').textContent },
          { label: '実質おトク額目安', value: document.getElementById('fu-profit').textContent }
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
    } else if (quest === 'report') {
      const s = computeTotalReportSummary();
      generateResultCard({
        questName: '総合・家計戦闘力レポート',
        title: s.title,
        hp: s.avgHp,
        rankOverride: s.rank,
        icon: '📊',
        metrics: [
          { label: '総合家計偏差値 / RANK', value: `${s.hensachi}（RANK ${s.rank}）` },
          { label: '年間改善ポテンシャル', value: `約+${s.yearlyImproveMan.toLocaleString()}万円/年` },
          { label: '最優先の弱点', value: `${s.weakest.label}（HP ${s.weakest.hp}）` },
          { label: '最強の武器', value: `${s.strongest.label}（HP ${s.strongest.hp}）` }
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
    if (!window.REALITY_STATS || !window.REALITY_STATS.affiliateOffers) return;
    const target = window.REALITY_STATS.affiliateOffers;
    if (cfg && cfg.a8Offers) {
      Object.keys(cfg.a8Offers).forEach(key => {
        if (!target[key]) return;
        const override = cfg.a8Offers[key];
        if (override.url && override.url.trim()) {
          target[key].url = override.url.trim();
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
    Object.keys(target).forEach(key => {
      target[key].isAffiliate = isOfferLive(target[key]);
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

  // =========================
  // 🪪 冒険者プロフィール横断連携（全クエスト自動反映）
  // =========================
  function populateProfilePrefSelect() {
    const sel = document.getElementById('p-pref');
    if (!sel || sel.options.length > 0 || !window.REALITY_STATS) return;
    sel.innerHTML = window.REALITY_STATS.regions
      .map(r => `<option value="${r.name}">${r.icon} ${r.name}</option>`)
      .join('');
  }

  function clampRangeInput(id, val) {
    const el = document.getElementById(id);
    if (!el || val === undefined || val === null || Number.isNaN(Number(val))) return;
    const min = el.min !== '' ? Number(el.min) : -Infinity;
    const max = el.max !== '' ? Number(el.max) : Infinity;
    el.value = String(Math.min(max, Math.max(min, Number(val))));
  }

  function applyProfileToInputs(p = profile) {
    if (!p) return;
    clampRangeInput('t-gross', p.gross);
    clampRangeInput('fu-gross', p.gross);
    clampRangeInput('m-income', Math.max(300, Math.round(p.gross * 1.2 / 50) * 50));
    clampRangeInput('i-age', p.age);
    clampRangeInput('i-salary', p.gross);
    clampRangeInput('r-age', p.age);
    clampRangeInput('r-asset', p.asset);
    if (p.kids >= 1) clampRangeInput('e-kids', p.kids);
  }

  function updateProfileSummaryBar() {
    const badge = document.getElementById('profile-summary-text');
    if (badge) {
      badge.textContent = profile.saved
        ? `${profile.pref} ／ ${profile.age}歳 ／ 年収${profile.gross}万円 ／ 資産${profile.asset}万円 ／ 子ども${profile.kids}人（全クエストに自動反映中）`
        : '未設定（1回入力すると手取り・ふるさと納税・住宅ローン・生涯年収・老後・教育費に自動反映！）';
    }
    const ageEl = document.getElementById('p-age');
    const grossEl = document.getElementById('p-gross');
    const prefEl = document.getElementById('p-pref');
    const kidsEl = document.getElementById('p-kids');
    const assetEl = document.getElementById('p-asset');
    if (ageEl) ageEl.value = String(profile.age);
    if (grossEl) grossEl.value = String(profile.gross);
    if (prefEl) prefEl.value = profile.pref;
    if (kidsEl) kidsEl.value = String(profile.kids);
    if (assetEl) assetEl.value = String(profile.asset);
  }

  function toggleProfileEditor() {
    const panel = document.getElementById('profile-editor-panel');
    if (!panel) return;
    const isOpen = panel.style.display !== 'none';
    panel.style.display = isOpen ? 'none' : 'block';
    if (!isOpen) {
      populateProfilePrefSelect();
      updateProfileSummaryBar();
    }
  }

  function syncAllSimulatorsSilent() {
    try { calcTax(true); } catch (_) {}
    try { calcFurusato(true); } catch (_) {}
    try { calcMortgage(); } catch (_) {}
    try { calcIncome(); } catch (_) {}
    try { calcFixed(); } catch (_) {}
    try { calcRetirement(true); } catch (_) {}
    try { calcEducation(true); } catch (_) {}
  }

  function saveProfileFromForm(openReport = false) {
    const rawAge = Number(document.getElementById('p-age')?.value);
    const rawGross = Number(document.getElementById('p-gross')?.value);
    const rawKids = Number(document.getElementById('p-kids')?.value);
    const rawAsset = Number(document.getElementById('p-asset')?.value);

    const age = Number.isFinite(rawAge) ? Math.max(20, Math.min(64, Math.round(rawAge))) : 35;
    const gross = Number.isFinite(rawGross) ? Math.max(200, Math.min(2000, Math.round(rawGross))) : 500;
    const pref = sanitizePrefName(document.getElementById('p-pref')?.value || '東京都');
    const kids = Number.isFinite(rawKids) ? Math.max(0, Math.min(4, Math.round(rawKids))) : 1;
    const asset = Number.isFinite(rawAsset) ? Math.max(0, Math.min(3000, Math.round(rawAsset))) : 300;

    saveProfileData({ age, gross, pref, kids, asset });
    applyProfileToInputs(profile);
    if (window.WorldLifeGame && typeof window.WorldLifeGame.setDefaultPref === 'function') {
      window.WorldLifeGame.setDefaultPref(pref);
    }
    syncAllSimulatorsSilent();
    updateProfileSummaryBar();
    playSfx('heal');
    // プライバシーポリシー準拠：個人情報・家計生数値は解析へ送信しない
    trackEvent('profile_save', { saved: true });

    const panel = document.getElementById('profile-editor-panel');
    if (panel) panel.style.display = 'none';

    const toast = document.getElementById('profile-saved-toast');
    if (toast) {
      toast.style.display = 'block';
      setTimeout(() => { toast.style.display = 'none'; }, 3500);
    }

    if (openReport) navigate('report');
  }

  function applyPresetFromBody() {
    const ds = (document.body && document.body.dataset) || {};
    const params = new URLSearchParams(location.search || '');
    const qGross = Number(params.get('gross'));
    const qPref = params.get('pref') || '';
    const qFamily = params.get('family') || '';
    const qJob = params.get('job') || '';
    const qAutostart = params.get('autostart') || '';
    const qDaily = params.get('daily') || '';

    if (Number.isFinite(qGross) && qGross > 0) {
      clampRangeInput('t-gross', qGross);
    } else if (ds.presetGross) {
      clampRangeInput('t-gross', Number(ds.presetGross));
    }
    if (ds.presetFurusatoGross) {
      clampRangeInput('fu-gross', Number(ds.presetFurusatoGross));
    }
    if (ds.presetMortgageLoan) {
      clampRangeInput('m-loan', Number(ds.presetMortgageLoan));
    }
    if (window.WorldLifeGame) {
      const targetPref = qPref || ds.presetPref || (profile.saved ? profile.pref : '');
      if (targetPref && typeof window.WorldLifeGame.setDefaultPref === 'function') {
        window.WorldLifeGame.setDefaultPref(targetPref);
      }
      if (document.getElementById('view-world-life')) {
        if (qAutostart === 'daily' && typeof window.WorldLifeGame.startDaily === 'function') {
          window.WorldLifeGame.startDaily(qDaily || null, false);
        } else if (qAutostart === 'preset' && qPref && qFamily && qJob && typeof window.WorldLifeGame.startWithPreset === 'function') {
          window.WorldLifeGame.startWithPreset(qPref, qFamily, qJob);
        } else if (qAutostart === 'pref' && qPref && typeof window.WorldLifeGame.start === 'function') {
          window.WorldLifeGame.start(qPref);
        }
      }
    }
  }

  // =========================
  // 📊 総合・家計戦闘力レポート（全7シミュレーター統合診断）
  // =========================
  function computeTotalReportSummary() {
    if (!snapshots.tax || !snapshots.furusato || !snapshots.mortgage || !snapshots.income || !snapshots.fixed || !snapshots.retirement || !snapshots.education) {
      syncAllSimulatorsSilent();
    }
    const eduItem = profile.saved && profile.kids === 0
      ? { key: 'education', icon: '🐉', label: '教育費備え度', hp: 100, detail: '子ども0人設定（教育費負担なし）', offerKey: 'nisa_account' }
      : { key: 'education', icon: '🐉', label: '教育費備え度', hp: snapshots.education?.hp ?? 70, detail: `子ども${snapshots.education?.kids ?? 1}人 総額 ${(snapshots.education?.total ?? 0).toLocaleString()}万`, offerKey: 'fp_consult' };

    const items = [
      { key: 'tax', icon: '💸', label: '手取り防衛力', hp: snapshots.tax?.hp ?? 75, detail: `額面${snapshots.tax?.gross ?? 500}万 → 手取り${snapshots.tax?.net ?? 390}万`, offerKey: 'furusato' },
      { key: 'furusato', icon: '🎁', label: 'ふるさと納税活用', hp: snapshots.furusato?.hp ?? 65, detail: `上限目安 ${(snapshots.furusato?.limitYen ?? 0).toLocaleString()}円 / 実質おトク +${(snapshots.furusato?.netProfitYen ?? 0).toLocaleString()}円`, offerKey: 'furusato' },
      { key: 'mortgage', icon: '🏠', label: '金利上昇耐久', hp: snapshots.mortgage?.hp ?? 65, detail: `負担率 ${snapshots.mortgage?.burdenPct ?? 20}% / +1%時 +${(snapshots.mortgage?.diff10TotalMan ?? 0).toLocaleString()}万`, offerKey: 'mortgage_refinance' },
      { key: 'income', icon: '📈', label: 'インフレ耐性', hp: snapshots.income?.hp ?? 60, detail: `実質目減り -${(snapshots.income?.loss ?? 0).toLocaleString()}万 / 投資 +${(snapshots.income?.investFuture ?? 0).toLocaleString()}万`, offerKey: 'nisa_account' },
      { key: 'fixed', icon: '👾', label: '固定費効率', hp: snapshots.fixed?.hp ?? 55, detail: `月${(snapshots.fixed?.monthlyTotal ?? 0).toLocaleString()}円（10年 ${(snapshots.fixed?.tenYearMan ?? 0).toLocaleString()}万）`, offerKey: 'cheap_sim' },
      { key: 'retirement', icon: '🕳️', label: '老後サバイバル力', hp: snapshots.retirement?.hp ?? 60, detail: `65歳時 ${(snapshots.retirement?.at65 ?? 0).toLocaleString()}万 / ${snapshots.retirement?.zeroAge ? snapshots.retirement.zeroAge + '歳枯渇' : '95歳OK'}`, offerKey: 'fp_consult' },
      eduItem
    ];

    const avgHp = Math.round(items.reduce((sum, x) => sum + x.hp, 0) / items.length);
    const hensachi = Math.min(78, Math.max(32, 35 + avgHp * 0.45)).toFixed(1);
    const rank = avgHp >= 85 ? 'SS' : avgHp >= 74 ? 'S' : avgHp >= 62 ? 'A' : avgHp >= 50 ? 'B' : avgHp >= 38 ? 'C' : 'D';
    const title = avgHp >= 82 ? '令和の資本主義を攻略した伝説の家計賢者'
      : avgHp >= 68 ? '攻守バランスの整った資産防衛ナイト'
      : avgHp >= 52 ? 'インフレと税金の波に挑む現役サバイバー'
      : '固定費と税制にHPを削られ続ける要改善勇者';

    const weakest = [...items].sort((a, b) => a.hp - b.hp)[0];
    const strongest = [...items].sort((a, b) => b.hp - a.hp)[0];
    const furusatoBenefitMan = (snapshots.furusato?.netProfitYen || 0) / 10000;
    const yearlyImproveMan = Math.round(
      (furusatoBenefitMan + (snapshots.tax?.idecoAnnualSave || 0) + (snapshots.fixed?.fixedSaveYearlyMan || 0)) * 10
    ) / 10;
    const safeAge = Number.isFinite(Number(profile.age)) ? Number(profile.age) : 35;
    const lifeImproveMan = Math.round(
      yearlyImproveMan * Math.max(10, 65 - safeAge) + (snapshots.mortgage?.refiSaveMan || 0)
    );

    let lifeBestHs = 0;
    try {
      const rec = JSON.parse(localStorage.getItem('realityrpg_v3_life_records') || '{}');
      const v = Number(rec.bestHs);
      lifeBestHs = Number.isFinite(v) ? v : 0;
    } catch (_) {}

    return { items, avgHp, hensachi, rank, title, weakest, strongest, yearlyImproveMan, lifeImproveMan, lifeBestHs };
  }

  function renderTotalReport() {
    const root = document.getElementById('report-root');
    if (!root) return;
    trackEvent('total_report_open', { profile_saved: Boolean(profile.saved) });

    const s = computeTotalReportSummary();
    const barsHtml = s.items.map(item => `
      <div class="report-metric-row">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
          <strong>${item.icon} ${escHtml(item.label)}</strong>
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:0.8rem; color:var(--text-muted);">${escHtml(item.detail)}</span>
            <strong style="font-family:var(--font-mono); color:${item.hp >= 70 ? 'var(--emerald)' : item.hp >= 45 ? 'var(--gold)' : 'var(--crimson)'};">HP ${item.hp}</strong>
            <button type="button" class="btn btn-secondary btn-sm" style="padding:3px 9px; font-size:0.74rem;" onclick="RealityApp.navigate('${item.key}')">調整</button>
          </div>
        </div>
        <div class="bar-track" style="height:10px;"><div class="bar-fill ${hpClass(item.hp)}" style="width:${item.hp}%;"></div></div>
      </div>
    `).join('');

    root.innerHTML = `
      <div class="rpg-window" style="margin-bottom:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
          <div>
            <span class="tag tag-gold" style="margin-bottom:6px;">全7シミュレーター横断・総合診断</span>
            <h3 class="pixel-title" style="margin:0; font-size:1.3rem;">${escHtml(s.title)}</h3>
            <div style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">
              プロフィール：${escHtml(profile.pref)} ／ ${profile.age}歳 ／ 年収${profile.gross}万円 ／ 資産${profile.asset}万円 ／ 子ども${profile.kids}人
            </div>
          </div>
          <div class="report-rank-badge">
            <span style="font-size:0.72rem; color:var(--text-muted); display:block;">総合RANK</span>
            <strong style="font-size:2.1rem; color:var(--gold); line-height:1;">${escHtml(s.rank)}</strong>
          </div>
        </div>

        <div class="kpi-grid" style="margin-bottom:16px;">
          <div class="kpi-box"><div class="kpi-label">総合家計HP</div><div class="kpi-value val-gold">${s.avgHp} / 100</div></div>
          <div class="kpi-box"><div class="kpi-label">総合家計偏差値</div><div class="kpi-value val-cyan">${s.hensachi}</div></div>
          <div class="kpi-box"><div class="kpi-label">年間改善ポテンシャル</div><div class="kpi-value val-emerald">約+${s.yearlyImproveMan.toLocaleString()}万円/年</div></div>
          <div class="kpi-box"><div class="kpi-label">生涯インパクト目安</div><div class="kpi-value val-gold">約+${s.lifeImproveMan.toLocaleString()}万円</div></div>
        </div>

        <div class="dialogue-box" style="margin-bottom:16px;">
          ▶ <strong>最優先の弱点診断：</strong> あなたの最大のボトルネックは <strong style="color:var(--crimson);">${s.weakest.icon} ${escHtml(s.weakest.label)}（HP ${s.weakest.hp}）</strong> です。一方で最強の武器は <strong style="color:var(--emerald);">${s.strongest.icon} ${escHtml(s.strongest.label)}（HP ${s.strongest.hp}）</strong>！${s.lifeBestHs > 0 ? `（日本人生RPG 自己ベスト偏差値：${s.lifeBestHs.toFixed(1)}）` : ''}
        </div>

        <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:18px;">
          ${barsHtml}
        </div>

        <div class="share-bar">
          <button type="button" class="btn btn-primary btn-sm" onclick="RealityApp.shareQuest('report')">𝕏 総合戦闘力をポスト</button>
          <button type="button" class="btn btn-cyan btn-sm" onclick="RealityApp.downloadQuestCard('report')">📸 総合レポート画像を保存/シェア</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="RealityApp.navigate('home')">🏠 プロフィールを編集する</button>
        </div>
      </div>
      <div id="report-action-panel"></div>
    `;

    renderActionPanel('report-action-panel', {
      offerKey: s.weakest.offerKey,
      contextQuest: 'report',
      showMain: true,
      urgentFp: s.avgHp < 55,
      dynamicMetric: `💡 総合診断の結果：最弱項目「${s.weakest.label}（HP ${s.weakest.hp}）」の攻略で年間 約+${s.yearlyImproveMan.toLocaleString()}万円の改善余地`,
      altDynamicMetric: `💡 生涯インパクト目安 約+${s.lifeImproveMan.toLocaleString()}万円の防衛プランを無料で相談`,
      customHeadline: `あなたの家計で最優先にテコ入れすべきは「${s.weakest.label}」！ここを強化するだけで総合ランクが1段階アップします。`
    });
  }

  // =========================
  // 🏆 47都道府県・実質購買力コスパランキング（バズ＆SEO特化）
  // =========================
  let rankingSort = 'realPower';
  let rankingArea = 'ALL';

  function renderRanking(sortKey = rankingSort, areaFilter = rankingArea) {
    rankingSort = sortKey || 'realPower';
    rankingArea = areaFilter || 'ALL';
    const root = document.getElementById('ranking-root');
    if (!root || !window.REALITY_STATS) return;

    const all = [...window.REALITY_STATS.regions];
    const powerSorted = [...all].sort((a, b) => b.realPower - a.realPower);
    const salarySorted = [...all].sort((a, b) => b.avgSalary - a.avgSalary);
    const top1 = powerSorted[0];
    const tokyo = all.find(r => r.name === '東京都') || salarySorted[0];
    const tokyoPowerRank = powerSorted.findIndex(r => r.name === '東京都') + 1;

    const comparator = {
      realPower: (a, b) => b.realPower - a.realPower,
      avgSalary: (a, b) => b.avgSalary - a.avgSalary,
      costLow: (a, b) => a.costIndex - b.costIndex,
      collegeRate: (a, b) => b.collegeRate - a.collegeRate
    }[rankingSort] || ((a, b) => b.realPower - a.realPower);

    const filtered = all
      .filter(r => rankingArea === 'ALL' || r.area === rankingArea)
      .sort(comparator);

    const areas = ['ALL', '北海道', '東北', '関東', '中部', '近畿', '中国', '四国', '九州', '沖縄'];
    const sortButtons = [
      { key: 'realPower', label: '🔥 実質購買力順（コスパ最強）' },
      { key: 'avgSalary', label: '💰 平均年収順' },
      { key: 'costLow', label: '🏠 物価安い順' },
      { key: 'collegeRate', label: '🎓 大学進学率順' }
    ].map(s => `<button type="button" class="preset-chip ${rankingSort === s.key ? 'active' : ''}" onclick="RealityApp.renderRanking('${s.key}', '${rankingArea}')">${s.label}</button>`).join('');

    const areaButtons = areas.map(a => `<button type="button" class="preset-chip ${rankingArea === a ? 'active' : ''}" onclick="RealityApp.renderRanking('${rankingSort}', '${a}')">${a === 'ALL' ? '全国(47)' : a}</button>`).join('');

    const rowsHtml = filtered.map((r, idx) => {
      const rank = idx + 1;
      const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}位`;
      return `
        <tr>
          <td style="font-family:var(--font-mono); font-weight:700; white-space:nowrap;">${medal}</td>
          <td style="white-space:nowrap;"><strong>${r.icon} ${escHtml(r.name)}</strong> <span style="font-size:0.72rem; color:var(--text-muted);">(${r.area})</span></td>
          <td style="font-family:var(--font-mono); font-weight:700; color:var(--gold);">${r.realPower}</td>
          <td style="font-family:var(--font-mono);">${r.avgSalary}万</td>
          <td style="font-family:var(--font-mono); color:${r.costIndex >= 1.1 ? 'var(--crimson)' : r.costIndex <= 0.86 ? 'var(--emerald)' : 'var(--text-secondary)'};">${r.costIndex.toFixed(2)}倍</td>
          <td style="font-size:0.78rem;">${r.carRequired ? '🚗 車必須' : '🚆 車なしOK'}</td>
          <td><button type="button" class="btn btn-cyan btn-sm" style="padding:4px 9px; font-size:0.74rem; white-space:nowrap;" onclick="RealityApp.playPrefFromRanking('${r.name}')">▶ プレイ</button></td>
        </tr>
      `;
    }).join('');

    root.innerHTML = `
      <div class="rpg-window" style="margin-bottom:18px;">
        <div class="dialogue-box" style="margin-bottom:14px; border-color:var(--gold);">
          🔥 <strong>政府統計の衝撃：</strong>平均年収全国1位の <strong>🗼東京都（${tokyo.avgSalary}万円）</strong> は物価指数 <strong>${tokyo.costIndex}倍</strong> のため、年収÷物価の「実質購買力」ではなんと <strong>全国${tokyoPowerRank}位（${tokyo.realPower}）</strong>！一方、実質購買力1位は <strong>${top1.icon}${top1.name}（${top1.realPower}）</strong>！
        </div>

        <div class="share-bar" style="margin-bottom:16px;">
          <button type="button" class="btn btn-primary btn-sm" onclick="RealityApp.shareRanking()">𝕏 でこの衝撃データをポスト</button>
          <button type="button" class="btn btn-cyan btn-sm" onclick="RealityApp.downloadRankingCard()">📸 TOP3 vs WORST3 画像を保存/シェア</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="WorldLifeGame.startDaily(null, true)">📅 今日のデイリーお題に挑む</button>
        </div>

        <div style="margin-bottom:10px;">
          <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:4px;">並び替え：</div>
          <div class="preset-chips">${sortButtons}</div>
        </div>
        <div style="margin-bottom:14px;">
          <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:4px;">エリア絞り込み：</div>
          <div class="preset-chips">${areaButtons}</div>
        </div>

        <div class="ranking-table-wrap">
          <table class="ranking-table">
            <thead>
              <tr>
                <th>順位</th>
                <th>都道府県</th>
                <th>実質購買力</th>
                <th>平均年収</th>
                <th>物価指数</th>
                <th>車</th>
                <th>人生RPG</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function playPrefFromRanking(prefName) {
    if (!document.getElementById('view-world-life')) {
      window.location.href = `/japan-life/?pref=${encodeURIComponent(prefName)}&autostart=pref`;
      return;
    }
    if (window.WorldLifeGame) {
      window.WorldLifeGame.start(prefName);
      navigate('world-life');
    }
  }

  function shareRanking() {
    trackEvent('share_x', { quest: 'ranking', sort: rankingSort });
    const all = [...window.REALITY_STATS.regions];
    const powerSorted = [...all].sort((a, b) => b.realPower - a.realPower);
    const top3 = powerSorted.slice(0, 3).map((r, i) => `${i + 1}位 ${r.icon}${r.name}(${r.realPower})`).join(' / ');
    const tokyoRank = powerSorted.findIndex(r => r.name === '東京都') + 1;
    const text = `【衝撃の政府統計ランキング】\n平均年収1位の東京(615万)が、物価考慮の「実質購買力」だと全国${tokyoRank}位だったんだが…🗼💸\n\n🏆 コスパ最強TOP3\n${top3}\n\nあなたの出身県は何位？👇\n#現実直視RPG #47都道府県ランキング`;
    window.open(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent('https://okanerpg.com/japan-life/ranking/')}`, '_blank', 'noopener,noreferrer');
  }

  function downloadRankingCard() {
    trackEvent('download_result_card', { quest: 'ranking' });
    const powerSorted = [...window.REALITY_STATS.regions].sort((a, b) => b.realPower - a.realPower);
    const top1 = powerSorted[0];
    const top2 = powerSorted[1];
    const top3 = powerSorted[2];
    const worst1 = powerSorted[powerSorted.length - 1];
    generateResultCard({
      questName: '47都道府県 実質購買力(年収÷物価)ランキング',
      title: `1位 ${top1.icon}${top1.name} vs 最下位 ${worst1.icon}${worst1.name}！`,
      hp: 88,
      rankOverride: 'SS',
      icon: '🏆',
      shareUrl: 'https://okanerpg.com/japan-life/ranking/',
      metrics: [
        { label: '🥇 実質購買力 1位', value: `${top1.name}（${top1.realPower} / 年収${top1.avgSalary}万）` },
        { label: '🥈 実質購買力 2位', value: `${top2.name}（${top2.realPower} / 年収${top2.avgSalary}万）` },
        { label: '🥉 実質購買力 3位', value: `${top3.name}（${top3.realPower} / 年収${top3.avgSalary}万）` },
        { label: '💀 実質購買力 47位', value: `${worst1.name}（${worst1.realPower} / 物価${worst1.costIndex}倍）` }
      ]
    });
  }

  function init() {
    applyAdsConfig();
    initAnalytics();
    initAdSense();
    populateProfilePrefSelect();
    if (profile.saved) applyProfileToInputs(profile);
    applyPresetFromBody();
    updateProfileSummaryBar();
    updateAdventurerStatus();
    renderCodex();
    renderAboutContact();
    drawDailyEvent();
    rollQuickGacha(false);

    const yearEl = document.getElementById('copyright-year');
    if (yearEl) {
      const y = new Date().getFullYear();
      yearEl.textContent = y > 2026 ? `2026–${y}` : String(y);
    }

    const startView = resolveViewFromLocation();
    if (startView && startView !== 'home') {
      navigate(startView, false);
    } else {
      renderAdSenseSlots(document.getElementById('view-home'));
      trackEvent('page_view', {
        page_path: location.pathname + location.hash,
        page_title: document.title,
        view_id: 'home'
      });
    }

    window.addEventListener('popstate', () => {
      const target = resolveViewFromLocation();
      navigate(target, false);
    });
    window.addEventListener('hashchange', () => {
      const target = resolveViewFromLocation();
      navigate(target, false);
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
    shareQuickGachaLine,
    downloadQuickGachaCard,
    shareQuest,
    shareQuestLine,
    copyQuestShare,
    calcTax,
    calcFurusato,
    jumpToTaxFromFurusato,
    toggleSkill,
    calcMortgage,
    calcIncome,
    calcFixed,
    calcRetirement,
    calcEducation,
    markQuestCleared,
    generateResultCard,
    downloadQuestCard,
    renderOfferCard,
    trackEvent,
    getMetrics,
    toggleProfileEditor,
    saveProfileFromForm,
    renderTotalReport,
    renderRanking,
    playPrefFromRanking,
    shareRanking,
    downloadRankingCard
  };
})();
