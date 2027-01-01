// 🇯🇵 日本47都道府県×世帯×職業 人生サバイバルRPG エンジン（v4.0 ローグライク拡張版）
window.WorldLifeGame = (() => {
  const RECORD_KEY = 'realityrpg_v3_life_records';
  const TOTAL_TITLES = 14;

  const TITLE_CATALOG = [
    { name: '【UR】親ガチャ破壊者（令和の下剋上神）', rarity: 'UR', hint: 'やりくり世帯から大逆転でRANK SSS達成' },
    { name: '【UR】親ガチャも相場も超越せしFIRE神', rarity: 'UR', hint: '出現率数%のRANK SSSに到達する' },
    { name: '【SSR】複利の永久機関マスター', rarity: 'SSR', hint: 'NISA複利×固定費結界コンボで高スコア完走' },
    { name: '【SSR】AIバブルの覇者・DX億り人', rarity: 'SSR', hint: 'AI適性×副業二刀流コンボで高スコア完走' },
    { name: '【SSR】日本政府統計を超越した勝ち組', rarity: 'SSR', hint: '圧倒的な資産を築いて完走する' },
    { name: '【SR】複利の鬼・令和のインデックス仙人', rarity: 'SR', hint: 'NISA複利を活かして堅実に資産形成' },
    { name: '【SR】政府統計が認めた隠れ最強県民', rarity: 'SR', hint: '実質購買力の高い地方県で高スコア達成' },
    { name: '【R】車検に魂を奪われた地方民', rarity: 'R', hint: '車必須エリアで維持費ダメージを2回受ける' },
    { name: '自由と資産を掴んだ令和の勇者', rarity: 'S', hint: 'RANK Sで人生を完走する' },
    { name: '堅実に日本を攻略した冒険者', rarity: 'A', hint: 'RANK Aで人生を完走する' },
    { name: '物価高と増税を耐え抜いた市民', rarity: 'B', hint: 'RANK Bで人生を完走する' },
    { name: 'ステルス値上げに翻弄された令和の民', rarity: 'C', hint: 'RANK Cで人生を完走する' },
    { name: '【BAD】社畜の果てに散った戦士', rarity: 'BAD', hint: 'HPが0になって倒れる' },
    { name: '【BAD】令和の多重債務・破産王', rarity: 'BAD', hint: '資産が-900万円以下で破産する' }
  ];

  const STAGES = [
    { age: 10, era: '小学生・基礎形成期', prompt: '小学生時代。習い事・塾・スポーツなど、親の世帯年収と地域の環境が影響する。' },
    { age: 18, era: '進路・上京か地元かの分岐点', prompt: '18歳になった！大学進学・上京・地元就職のどれを選ぶ？（生涯年収と奨学金に直結）' },
    { age: 25, era: '20代・キャリア＆新NISA開始', prompt: '社会人として本格的に稼ぐフェーズ。転職・新NISA・固定費圧縮のどれで攻める？' },
    { age: 35, era: '30代・マイホーム＆結婚の決断', prompt: '住宅購入・結婚・子育て・副業など、日本家計の最大分岐点が襲来！' },
    { age: 45, era: '40代・教育費＆社会保険料の壁', prompt: '年収ピークが近づく一方、物価高・社会保険料・住宅ローン・加齢リスクが重なる！' },
    { age: 58, era: '50代・老後資金ラストスパート', prompt: '退職金・iDeCo・NISAの出口戦略と、65歳以降の働き方を決める最終フェーズ。' },
    { age: 72, era: '老後サバイバル（年金＋資産）', prompt: '平均寿命84歳超の長寿国・日本。年金と築いた資産で最後まで生き抜けるか？' }
  ];

  const SKILL_META = {
    nisa: { icon: '📈', label: 'NISA複利', desc: '毎ターン資産が自動で複利成長' },
    frugality: { icon: '🛡️', label: '固定費結界', desc: '毎ターンの物価高・増税ダメージ軽減' },
    sidejob: { icon: '💼', label: '副業二刀流', desc: '毎ターン追加収入＆リストラ耐性' },
    ironbody: { icon: '🏥', label: '鉄人ボディ', desc: '加齢・過労・病気のHPダメージ軽減' },
    home: { icon: '🏠', label: 'マイホーム', desc: 'メンタル安定（金利上昇時は維持費増）' },
    digital: { icon: '💻', label: 'AI・DX適性', desc: 'AIイベント＆転職成功率が大幅UP' }
  };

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
    if (!str) return '';
    const regions = (window.REALITY_STATS && window.REALITY_STATS.regions) || [];
    if (regions.some(r => r.name === str)) return str;
    return '';
  }

  function getTodayJst() {
    const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  }

  function createSeededRng(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return function rng() {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDailyChallenge(dateStr) {
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || '')) ? dateStr : getTodayJst();
    const rng = createSeededRng(`realityrpg-daily-${safeDate}`);
    const regions = window.REALITY_STATS.regions;
    const families = window.REALITY_STATS.familyTiers;
    const jobs = window.REALITY_STATS.jobs;
    const eras = window.REALITY_STATS.eras;
    const region = regions[Math.floor(rng() * regions.length)];
    const family = families[Math.floor(rng() * families.length)];
    const job = jobs[Math.floor(rng() * jobs.length)];
    const era = eras[Math.floor(rng() * eras.length)];
    return { date: safeDate, region, family, job, era, rng };
  }

  function parseDailyParam() {
    try {
      const p = new URLSearchParams(location.search);
      const d = p.get('daily');
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
    } catch (_) {}
    return '';
  }

  let state = null;
  let defaultPref = '';
  let vsTarget = parseVsParam();
  let dailyParamDate = parseDailyParam();

  function setDefaultPref(prefName) {
    defaultPref = sanitizePrefName(prefName);
  }

  function parseVsParam() {
    try {
      const p = new URLSearchParams(location.search);
      if (p.get('vs') === '1') {
        const rawPref = p.get('pref') || '';
        const safePref = sanitizePrefName(rawPref) || '日本';
        const parsedHs = parseFloat(p.get('hs') || '55');
        const parsedAsset = parseInt(p.get('asset') || '2000', 10);
        return {
          pref: safePref,
          hs: Number.isFinite(parsedHs) ? clamp(parsedHs, 20, 99) : 55,
          asset: Number.isFinite(parsedAsset) ? clamp(parsedAsset, -5000, 999999) : 2000
        };
      }
    } catch (_) {}
    return null;
  }

  function loadRecords() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECORD_KEY) || '{}');
      const bestHs = Number(raw.bestHs);
      const plays = Number(raw.plays);
      return {
        bestHs: Number.isFinite(bestHs) && bestHs >= 0 && bestHs <= 100 ? bestHs : 0,
        plays: Number.isFinite(plays) && plays >= 0 ? Math.floor(plays) : 0,
        unlockedTitles: Array.isArray(raw.unlockedTitles) ? raw.unlockedTitles.filter(t => typeof t === 'string').slice(0, 30) : [],
        dailyBest: (raw.dailyBest && typeof raw.dailyBest === 'object' && !Array.isArray(raw.dailyBest)) ? raw.dailyBest : {}
      };
    } catch (_) {
      return { bestHs: 0, plays: 0, unlockedTitles: [], dailyBest: {} };
    }
  }

  function saveRecord(res) {
    const rec = loadRecords();
    rec.plays += 1;
    const hsVal = parseFloat(res.hensachi);
    if (Number.isFinite(hsVal) && hsVal > rec.bestHs) rec.bestHs = hsVal;
    if (!rec.unlockedTitles.includes(res.rareTitle)) rec.unlockedTitles.push(res.rareTitle);
    if (state && state.dailyDate && Number.isFinite(hsVal)) {
      const prev = Number(rec.dailyBest[state.dailyDate]) || 0;
      if (hsVal > prev) rec.dailyBest[state.dailyDate] = hsVal;
    }
    try { localStorage.setItem(RECORD_KEY, JSON.stringify(rec)); } catch (_) {}
    if (window.RealityApp && typeof window.RealityApp.trackEvent === 'function') {
      window.RealityApp.trackEvent('life_game_complete', {
        pref: state && state.region ? state.region.name : '',
        rank: res.rank,
        hensachi: Number(res.hensachi),
        asset: state ? state.money : 0,
        daily: Boolean(state && state.dailyDate)
      });
    }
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

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function addSkill(s, skillId) {
    if (!s.skills.includes(skillId)) {
      s.skills.push(skillId);
      const m = SKILL_META[skillId];
      if (m) {
        s.logs.unshift({ type: 'gold', text: `✨ スキル習得：【${m.icon}${m.label}】（${m.desc}）` });
      }
    }
  }

  function hasSkill(s, skillId) {
    return s.skills.includes(skillId);
  }

  function start(prefName = null) {
    const regions = window.REALITY_STATS.regions;
    const region = prefName
      ? (regions.find(r => r.name === prefName) || regions[Math.floor(Math.random() * regions.length)])
      : regions[Math.floor(Math.random() * regions.length)];
    const family = weightedPick(window.REALITY_STATS.familyTiers);
    const jobs = window.REALITY_STATS.jobs;
    const job = jobs[Math.floor(Math.random() * jobs.length)];
    if (window.RealityApp && typeof window.RealityApp.trackEvent === 'function') {
      window.RealityApp.trackEvent('life_game_start', { pref: region.name, preset: Boolean(prefName) });
    }
    initGame(region, family, job);
  }

  function startDaily(dateStr = null, navigateToGame = false) {
    const daily = getDailyChallenge(dateStr || dailyParamDate || getTodayJst());
    if (window.RealityApp && typeof window.RealityApp.trackEvent === 'function') {
      window.RealityApp.trackEvent('life_game_start', { pref: daily.region.name, daily: true, date: daily.date });
    }
    if (navigateToGame && !document.getElementById('view-world-life')) {
      window.location.href = `/japan-life/?daily=${encodeURIComponent(daily.date)}&autostart=daily`;
      return;
    }
    initGame(daily.region, daily.family, daily.job, !navigateToGame, {
      eraOverride: daily.era,
      dailyDate: daily.date,
      rng: daily.rng
    });
    if (navigateToGame && window.RealityApp) {
      window.RealityApp.navigate('world-life');
    }
  }

  function startWithPreset(prefName, familyId, jobId) {
    const regions = window.REALITY_STATS.regions;
    const region = regions.find(r => r.name === prefName) || regions[0];
    const family = window.REALITY_STATS.familyTiers.find(f => f.id === familyId) || window.REALITY_STATS.familyTiers[2];
    const job = window.REALITY_STATS.jobs.find(j => j.id === jobId) || window.REALITY_STATS.jobs[0];
    if (window.RealityApp && typeof window.RealityApp.trackEvent === 'function') {
      window.RealityApp.trackEvent('life_game_start', { pref: region.name, preset: true, from: 'quick_gacha' });
    }
    if (!document.getElementById('view-world-life')) {
      const qs = new URLSearchParams({ pref: region.name, family: family.id, job: job.id, autostart: 'preset' });
      window.location.href = `/japan-life/?${qs.toString()}`;
      return;
    }
    initGame(region, family, job, false);
    window.RealityApp.navigate('world-life');
  }

  function initGame(region, family, job, shouldRender = true, opts = {}) {
    const eras = window.REALITY_STATS.eras;
    const era = opts.eraOverride || eras[Math.floor(Math.random() * eras.length)];
    const baseHp = clamp(72 + family.hpBonus, 50, 90);
    const baseInt = clamp(Math.round(region.collegeRate * 0.65 + 10 + family.intBonus), 22, 85);
    const startMoney = family.startMoney;

    state = {
      region,
      family,
      job,
      era,
      dailyDate: opts.dailyDate || '',
      rng: opts.rng || null,
      movedToTokyo: region.name === '東京都',
      carHitCount: 0,
      boughtHome: false,
      nisaStarted: false,
      skills: [],
      combos: [],
      trumpUsed: false,
      studyBoostPending: false,
      bankrupt: false,
      stageIdx: 0,
      age: 0,
      money: startMoney,
      hp: baseHp,
      mental: clamp(66 + Math.round(family.hpBonus * 0.6), 48, 82),
      intel: baseInt,
      income: Math.round(region.avgSalary * job.mult),
      lastDelta: '',
      finished: false,
      dead: false,
      logs: [
        { type: 'gold', text: `${opts.dailyDate ? `【📅 デイリーお題 ${opts.dailyDate}】` : '【0歳】'}${region.icon} ${region.name}（${family.label}）に誕生！適性：${job.icon}${job.name}` },
        { type: 'info', text: `時代ルール：${era.icon} ${era.name}（${era.desc}）` }
      ]
    };

    if (shouldRender) render();
  }

  // ⚡ 1プレイ1回限定の「奥義（切り札）」コマンド
  function useTrump(type) {
    if (!state || state.finished || state.trumpUsed) return;
    state.trumpUsed = true;

    if (type === 'heal') {
      const cost = 90;
      state.money -= cost;
      state.hp = clamp(state.hp + 24, 0, 100);
      state.mental = clamp(state.mental + 16, 0, 100);
      state.lastDelta = `⚡ 奥義発動！有給＆長期療養で HP +24 / メンタル +16（費用 -${cost}万）`;
      state.logs.unshift({ type: 'good', text: `⚡ 奥義【有給＆長期療養】発動！HP +24 / メンタル +16 / 資産 -${cost}万` });
      if (window.RealityApp) window.RealityApp.playSfx('heal');
    } else if (type === 'hustle') {
      const gain = Math.round(140 + state.intel * 3.2);
      state.money += gain;
      state.hp = clamp(state.hp - 12, 0, 100);
      state.mental = clamp(state.mental - 6, 0, 100);
      state.lastDelta = `⚡ 奥義発動！限界突破プロジェクトで 資産 +${gain}万（HP -12 / メンタル -6）`;
      state.logs.unshift({ type: 'gold', text: `⚡ 奥義【限界突破副業】発動！資産 +${gain}万 / HP -12 / メンタル -6` });
      if (window.RealityApp) window.RealityApp.playSfx('click');
    } else if (type === 'study') {
      state.intel = clamp(state.intel + 18, 0, 100);
      state.income = Math.round(state.income * 1.12);
      if (state.stageIdx < 2) state.studyBoostPending = true;
      state.money -= 60;
      addSkill(state, 'digital');
      state.lastDelta = `⚡ 奥義発動！リスキリング覚醒で INT +18 / 年収 +12%（費用 -60万）`;
      state.logs.unshift({ type: 'gold', text: `⚡ 奥義【リスキリング覚醒】発動！INT +18 / 年収 ${state.income}万 / 資産 -60万` });
      if (window.RealityApp) window.RealityApp.playSfx('heal');
    }

    if (state.hp <= 0) {
      state.dead = true;
      state.finished = true;
      state.logs.unshift({ type: 'bad', text: `💀 奥義の反動でHPが尽きてしまった…。` });
      saveRecord(calcResult(state));
      if (window.RealityApp) window.RealityApp.markQuestCleared('world-life');
    } else if (state.money <= -900) {
      state.bankrupt = true;
      state.finished = true;
      state.logs.unshift({ type: 'bad', text: `💸 奥義費用の負担で債務超過（資産 ${state.money}万円）…破産エンド！` });
      saveRecord(calcResult(state));
      if (window.RealityApp) window.RealityApp.markQuestCleared('world-life');
    }
    render();
  }

  function getChoicesForStage(idx, s) {
    const r = s.region;
    switch (idx) {
      case 0:
        return [
          {
            title: '📚 進学塾・中学受験にチャレンジ',
            sub: 'INT大幅UP / メンタル減少＆教育費負担',
            run: () => {
              s.intel = clamp(s.intel + 15, 0, 100);
              s.mental = clamp(s.mental - 8, 0, 100);
              s.money -= 40;
              return { type: 'good', delta: 'INT +15 / メンタル -8 / 資産 -40万', text: '受験勉強で基礎学力を鍛え上げた！' };
            }
          },
          {
            title: '⚽ 部活・スポーツ・地元の友達と全力で遊ぶ',
            sub: 'HP・メンタルUP / スキル【🏥鉄人ボディ】習得',
            run: () => {
              s.hp = clamp(s.hp + 12, 0, 100);
              s.mental = clamp(s.mental + 12, 0, 100);
              addSkill(s, 'ironbody');
              return { type: 'good', delta: 'HP +12 / メンタル +12', text: '頑丈な体と一生の地元仲間を得た！' };
            }
          },
          {
            title: '💻 プログラミング・英語を独学で始める',
            sub: 'INT中UP / スキル【💻AI・DX適性】習得',
            run: () => {
              const bonus = s.era.id === 'ai_boom' ? 18 : 11;
              s.intel = clamp(s.intel + bonus, 0, 100);
              s.hp = clamp(s.hp - 4, 0, 100);
              addSkill(s, 'digital');
              return { type: 'good', delta: `INT +${bonus} / HP -4`, text: 'デジタルスキルを早期習得！' };
            }
          }
        ];

      case 1:
        const isTokyo = r.name === '東京都';
        return [
          {
            title: isTokyo ? '🎓 都内の大学へ進学する（学費目安400万円）' : '🚄 東京の大学へ上京して進学する（学費＋仕送り）',
            sub: '高収入・首都圏キャリア解放 / 奨学金リスクあり',
            run: () => {
              const cost = s.family.id === 'wealthy' ? 80 : s.family.id === 'upper' ? 220 : 380;
              s.money -= cost;
              s.intel = clamp(s.intel + 15, 0, 100);
              s.movedToTokyo = true;
              s.income = Math.round((470 + (s.intel - 60) * 1.6) * s.job.mult);
              return { type: 'good', delta: `資産 -${cost}万 / 年収 ${s.income}万`, text: `${s.job.icon}${s.job.name}として首都圏で就職！` };
            }
          },
          {
            title: `🏫 ${r.name}の地元大学・専門学校へ進学`,
            sub: 'コスパ重視 / 奨学金を最小限に抑える',
            run: () => {
              const cost = s.family.id === 'wealthy' ? 20 : 150;
              s.money -= cost;
              s.intel = clamp(s.intel + 10, 0, 100);
              s.income = Math.round(r.avgSalary * s.job.mult * 0.88);
              return { type: 'info', delta: `資産 -${cost}万 / 年収 ${s.income}万`, text: '地元で堅実に進学・就職！' };
            }
          },
          {
            title: '🛠️ 高卒ですぐ就職（現場職・大手工場・公務員）',
            sub: '借金ゼロ＆4年早く稼ぐ / 資産先行ルート',
            run: () => {
              s.money += 160;
              s.income = Math.round(r.avgSalary * 0.82);
              s.hp = clamp(s.hp - 8, 0, 100);
              return { type: 'good', delta: '資産 +160万 / HP -8', text: '18歳から働き始め、同世代より先に貯蓄を形成！' };
            }
          }
        ];

      case 2:
        return [
          {
            title: '📈 新NISAで毎月5万円を全世界インデックス積立',
            sub: 'スキル【📈NISA複利】習得（毎ターン自動成長）',
            run: () => {
              s.nisaStarted = true;
              addSkill(s, 'nisa');
              const mult = s.era.id === 'inflation' ? 1.18 : 1.05;
              const gain = Math.round(s.income * 0.16 * 7 * mult);
              s.money += gain;
              s.income = Math.round(s.income * 1.10);
              return { type: 'good', delta: `資産 +${gain}万`, text: '新NISAの長期積立エンジンを起動！' };
            }
          },
          {
            title: '🚀 IT・外資・成長企業へ転職して年収を叩き上げる',
            sub: `成功率はINT＆DX適性依存（失敗でブラック消耗）`,
            run: () => {
              const rate = 0.42 + (s.intel - 55) * 0.008 + (s.era.id === 'ai_boom' ? 0.10 : 0) + (hasSkill(s, 'digital') ? 0.14 : 0);
              if (Math.random() < clamp(rate, 0.2, 0.85)) {
                const bonus = Math.round(s.income * 1.35);
                s.money += bonus;
                s.income = Math.round(s.income * 1.38);
                s.hp = clamp(s.hp - 12, 0, 100);
                return { type: 'gold', delta: `資産 +${bonus}万 / 年収 ${s.income}万 / HP -12`, text: '転職大成功！年収が一気に跳ね上がった！' };
              } else {
                s.hp = clamp(s.hp - 22, 0, 100);
                s.mental = clamp(s.mental - 16, 0, 100);
                s.money += Math.round(s.income * 0.2);
                return { type: 'bad', delta: 'HP -22 / メンタル -16', text: 'ブラック激務職場に当たり大きく消耗…。' };
              }
            }
          },
          {
            title: '🏡 格安SIM＆低家賃エリアで固定費を極限圧縮',
            sub: 'スキル【🛡️固定費結界】習得＆メンタル回復',
            run: () => {
              addSkill(s, 'frugality');
              const gain = Math.round(s.income * 0.21 * 6);
              s.money += gain;
              s.hp = clamp(s.hp + 6, 0, 100);
              s.mental = clamp(s.mental + 10, 0, 100);
              return { type: 'good', delta: `資産 +${gain}万 / メンタル +10`, text: '低コスト生活で固定費ダメージを封印！' };
            }
          },
          {
            title: '🎰 仮想通貨＆レバレッジ投資に全ツッパ',
            sub: '成功率22%！一撃億り人ルートか強制退場か',
            run: () => {
              if (Math.random() < 0.22) {
                s.money += 2400;
                s.mental = clamp(s.mental + 14, 0, 100);
                return { type: 'gold', delta: '資産 +2,400万 / メンタル +14', text: 'アルトコインが大暴騰！20代で一気に大金を手にした！' };
              } else {
                s.money -= 550;
                s.mental = clamp(s.mental - 22, 0, 100);
                s.hp = clamp(s.hp - 8, 0, 100);
                return { type: 'bad', delta: '資産 -550万 / メンタル -22', text: '強制ロスカットで全損…SNSで「退場」と呟いた夜。' };
              }
            }
          }
        ];

      case 3:
        const homeCost = Math.round((s.movedToTokyo ? 520 : 280 * r.costIndex) * (s.era.id === 'rate_hike' ? 1.3 : 1));
        return [
          {
            title: `🏠 住宅ローンでマイホーム購入＆結婚（頭金等 -${homeCost}万円）`,
            sub: 'メンタル大幅UP / スキル【🏠マイホーム】習得',
            run: () => {
              s.boughtHome = true;
              addSkill(s, 'home');
              s.money -= homeCost;
              s.money += Math.round(s.income * 0.12 * 8);
              s.mental = clamp(s.mental + 16, 0, 100);
              return { type: 'info', delta: `頭金 -${homeCost}万 / メンタル +16`, text: 'マイホームと家族を手に入れた！' };
            }
          },
          {
            title: '💰 賃貸＆格安SIM＆車なしで資産形成に全振り',
            sub: 'スキル【🛡️固定費結界】習得 / 資産UP・孤独リスク',
            run: () => {
              addSkill(s, 'frugality');
              const gain = Math.round(s.income * 0.24 * 8);
              s.money += gain;
              s.mental = clamp(s.mental - 7, 0, 100);
              return { type: 'good', delta: `資産 +${gain}万 / メンタル -7`, text: '徹底した固定費最適化で資産を積み上げた！' };
            }
          },
          {
            title: '💼 副業・資格（FP/IT/宅建等）で収入の柱を増やす',
            sub: 'スキル【💼副業二刀流】習得 / HP消費あり',
            run: () => {
              addSkill(s, 'sidejob');
              s.income = Math.round(s.income * 1.18);
              s.intel = clamp(s.intel + 7, 0, 100);
              s.hp = clamp(s.hp - 10, 0, 100);
              s.money += Math.round(s.income * 0.16 * 7);
              return { type: 'gold', delta: `年収 ${s.income}万 / HP -10`, text: '本業＋副業の二刀流が完成！' };
            }
          },
          {
            title: '💍 マッチングアプリでハイスペ婚を狙う',
            sub: '成功率38%！成功で世帯資産ブースト / 失敗で消耗',
            run: () => {
              if (Math.random() < 0.38) {
                s.money += 1100;
                s.mental = clamp(s.mental + 14, 0, 100);
                return { type: 'gold', delta: '資産 +1,100万 / メンタル +14', text: '奇跡のハイスペ婚成立！最強のパワーカップル誕生！' };
              } else {
                s.money -= 220;
                s.mental = clamp(s.mental - 16, 0, 100);
                s.hp = clamp(s.hp - 6, 0, 100);
                return { type: 'bad', delta: '資産 -220万 / メンタル -16', text: 'デート代と課金だけが消えた…婚活疲れで心身が削られた。' };
              }
            }
          }
        ];

      case 4:
        return [
          {
            title: '🛡️ 保険・住宅ローン借り換え・固定費を総点検',
            sub: 'インフレ＆社会保険料増のダメージを最小化',
            run: () => {
              addSkill(s, 'frugality');
              const saved = Math.round(s.income * 0.18 * 8);
              s.money += saved;
              s.mental = clamp(s.mental + 6, 0, 100);
              return { type: 'good', delta: `資産 +${saved}万 / メンタル +6`, text: '家計防衛術が発動！40代の出費ピークをしのいだ！' };
            }
          },
          {
            title: '🔥 管理職・残業で収入のピークを取りにいく',
            sub: '資産大幅UP / 深刻な過労リスク（HP -24）',
            run: () => {
              const gain = Math.round(s.income * 0.28 * 9);
              const hpLoss = hasSkill(s, 'ironbody') ? 14 : 24;
              s.money += gain;
              s.hp = clamp(s.hp - hpLoss, 0, 100);
              s.mental = clamp(s.mental - 12, 0, 100);
              return { type: 'info', delta: `資産 +${gain}万 / HP -${hpLoss} / メンタル -12`, text: '40代を全力疾走！ただし疲労が限界に近づく…。' };
            }
          },
          {
            title: '🏥 人間ドック・筋トレ・睡眠に投資する',
            sub: 'HP大幅回復＆【🏥鉄人ボディ】習得',
            run: () => {
              addSkill(s, 'ironbody');
              s.money += Math.round(s.income * 0.12 * 8) - 120;
              s.hp = clamp(s.hp + 18, 0, 100);
              s.mental = clamp(s.mental + 8, 0, 100);
              return { type: 'good', delta: 'HP +18 / メンタル +8', text: '健康資本を守り抜き、50代以降に備えた！' };
            }
          }
        ];

      case 5:
        return [
          {
            title: '⚖️ 退職金＋NISAを安全資産と株式に分散（出口戦略）',
            sub: '暴落耐性UP / 盤石な状態で65歳へ',
            run: () => {
              const growth = Math.round(Math.max(0, s.money) * 0.14 + s.income * 0.14 * 6 + 550);
              s.money += growth;
              s.mental = clamp(s.mental + 8, 0, 100);
              return { type: 'good', delta: `資産 +${growth}万 / メンタル +8`, text: '退職金と堅実運用で老後の土台を固めた！' };
            }
          },
          {
            title: '🕰️ 65歳以降も週3ワーク＆年金繰下げ受給を狙う',
            sub: '老後の赤字（月3.4万円）を完全攻略 / HP少し消費',
            run: () => {
              const extra = Math.round(s.income * 0.18 * 6 + 420);
              const hpLoss = hasSkill(s, 'ironbody') ? 4 : 9;
              s.money += extra;
              s.hp = clamp(s.hp - hpLoss, 0, 100);
              s.mental = clamp(s.mental + 7, 0, 100);
              return { type: 'gold', delta: `資産 +${extra}万 / HP -${hpLoss}`, text: '社会との接点と年金増額を確保！' };
            }
          },
          {
            title: '🎲 退職金で高リスクな集中投資に一発勝負',
            sub: '成功率34%！成功で資産1.5倍 / 失敗で老後破綻',
            run: () => {
              if (Math.random() < 0.34) {
                const win = Math.round(Math.max(400, s.money * 0.5));
                s.money += win;
                s.mental = clamp(s.mental + 10, 0, 100);
                return { type: 'gold', delta: `資産 +${win}万`, text: '相場が味方し資産が爆発的に増加！' };
              } else {
                const loss = Math.round(Math.max(350, s.money * 0.45));
                s.money -= loss;
                s.mental = clamp(s.mental - 22, 0, 100);
                s.hp = clamp(s.hp - 10, 0, 100);
                return { type: 'bad', delta: `資産 -${loss}万 / メンタル -22`, text: '退職金投資で大爆死…老後直前の致命傷！' };
              }
            }
          }
        ];

      default:
        return [
          {
            title: '♨️ 築いた資産で日本全国温泉めぐり＆趣味を満喫',
            sub: 'メンタル最高潮 / 資産 -450万で思い出を作る',
            run: () => {
              s.money -= 450;
              s.mental = clamp(s.mental + 18, 0, 100);
              return { type: 'gold', delta: '資産 -450万 / メンタル +18', text: 'DIE WITH ZERO！最高のセカンドライフを満喫！' };
            }
          },
          {
            title: '🏡 医療・介護の備えを万全にして90歳超えに備える',
            sub: '長寿リスクに完全対応 / HP・メンタル安定',
            run: () => {
              s.money -= 150;
              s.hp = clamp(s.hp + 8, 0, 100);
              s.mental = clamp(s.mental + 8, 0, 100);
              return { type: 'good', delta: '資産 -150万 / HP +8 / メンタル +8', text: '高額療養費制度と貯蓄で盤石な長寿ルートを完走！' };
            }
          }
        ];
    }
  }

  // 🔥 毎ターンのパッシブ効果・コンボ・現実ドレイン＆12種の日本リアル波乱イベント
  function applyTurnEffects(s) {
    // 1. パッシブスキル＆シナジーコンボ
    if (hasSkill(s, 'nisa') && s.stageIdx >= 3 && s.money > 0) {
      const rate = s.era.id === 'inflation' ? 0.14 : 0.10;
      const comp = Math.round(Math.min(900, s.money * rate));
      s.money += comp;
      s.logs.unshift({ type: 'good', text: `📈 パッシブ【NISA複利】発動！資産が自動で +${comp}万円成長！` });
    }
    if (hasSkill(s, 'sidejob') && s.stageIdx >= 4 && s.stageIdx <= 5) {
      const subGain = Math.round(140 + s.intel * 1.5);
      s.money += subGain;
      s.logs.unshift({ type: 'good', text: `💼 パッシブ【副業二刀流】発動！追加キャッシュフロー +${subGain}万円！` });
    }
    if (hasSkill(s, 'nisa') && hasSkill(s, 'frugality') && !s.combos.includes('perpetual')) {
      s.combos.push('perpetual');
      s.money += 380;
      s.mental = clamp(s.mental + 8, 0, 100);
      s.logs.unshift({ type: 'gold', text: `🔥 コンボ発動【複利の永久機関】（NISA×固定費結界）！資産 +380万 / メンタル +8！` });
    }
    if (hasSkill(s, 'digital') && hasSkill(s, 'sidejob') && !s.combos.includes('ai_tycoon')) {
      s.combos.push('ai_tycoon');
      s.income = Math.round(s.income * 1.15);
      s.money += 300;
      s.logs.unshift({ type: 'gold', text: `🔥 コンボ発動【令和のDX錬金術】（AI適性×副業）！年収+15%＆資産 +300万！` });
    }

    // 2. 現実ドレイン（物価高・社会保険料・加齢HP減少）
    if (s.stageIdx >= 2) {
      const effectiveCostIndex = s.movedToTokyo ? 1.38 : s.region.costIndex;
      let drainMoney = Math.round((95 + s.stageIdx * 28) * effectiveCostIndex);
      if (s.era.id === 'inflation') drainMoney = Math.round(drainMoney * 1.22);
      if (hasSkill(s, 'home') && s.era.id === 'rate_hike') drainMoney += 150;
      if (hasSkill(s, 'frugality')) drainMoney = Math.round(drainMoney * 0.62);
      s.money -= drainMoney;

      const baseHpDrain = s.stageIdx >= 4 ? 8 : s.stageIdx >= 3 ? 5 : 3;
      const hpDrain = hasSkill(s, 'ironbody') ? Math.max(2, Math.round(baseHpDrain * 0.55)) : baseHpDrain;
      s.hp = clamp(s.hp - hpDrain, 0, 100);
      s.logs.unshift({ type: 'info', text: `🧾 現実の維持コスト：物価・社保・生活費で -${drainMoney}万円 ／ 加齢疲労 HP -${hpDrain}` });
    }

    // 3. 地域固有イベント（車必須エリア）を波乱イベントと独立実行
    if (s.region.carRequired && !s.movedToTokyo && (s.stageIdx === 2 || s.stageIdx === 4)) {
      s.money -= 150;
      s.carHitCount += 1;
      s.logs.unshift({ type: 'bad', text: `🚗 地域イベント：${s.region.name}は車必須エリア！買い替え＆車検維持費で -150万円！` });
    }

    // 4. 波乱のランダムイベント（12種からステージ・確率に応じて発生）
    const roll = s.rng ? s.rng() : Math.random();
    if (s.stageIdx === 2 && roll < 0.35) {
      if (hasSkill(s, 'digital') || s.intel >= 68) {
        const gain = 260;
        s.money += gain;
        s.logs.unshift({ type: 'gold', text: `🤖 波乱イベント：AI導入プロジェクトを主導し特別賞与 +${gain}万円！` });
      } else {
        s.income = Math.round(s.income * 0.90);
        s.mental = clamp(s.mental - 10, 0, 100);
        s.logs.unshift({ type: 'bad', text: `🤖 波乱イベント：AI自動化で業務縮小…年収 -10% / メンタル -10！` });
      }
    } else if (s.stageIdx === 3 && roll < 0.35) {
      const bonus = 420;
      s.money += bonus;
      s.mental = clamp(s.mental + 8, 0, 100);
      s.logs.unshift({ type: 'gold', text: `💍 波乱イベント：価値観の合うパートナーと共働き（パワーカップル化）！世帯資産 +${bonus}万円！` });
    } else if (s.stageIdx === 3 && roll >= 0.72) {
      const dmg = hasSkill(s, 'ironbody') ? 8 : 15;
      s.hp = clamp(s.hp - dmg, 0, 100);
      s.money -= 130;
      s.logs.unshift({ type: 'bad', text: `🦷 波乱イベント：急な入院＆歯科治療のダブルパンチ！資産 -130万 / HP -${dmg}` });
    } else if (s.stageIdx === 4 && roll < 0.35) {
      const drop = s.money > 0 ? Math.round(Math.max(200, s.money * 0.22)) : 180;
      s.money -= drop;
      s.mental = clamp(s.mental - 9, 0, 100);
      s.logs.unshift({ type: 'bad', text: `📉 波乱イベント：〇〇ショック大暴落！評価額 -${drop}万円（長期ホールドで耐えろ！）` });
    } else if (s.stageIdx === 4 && roll >= 0.68) {
      s.money -= 230;
      const hpLoss = hasSkill(s, 'ironbody') ? 6 : 11;
      s.hp = clamp(s.hp - hpLoss, 0, 100);
      s.logs.unshift({ type: 'bad', text: `🏠 波乱イベント：実家のリフォーム＆親の介護サポート発生！資産 -230万 / HP -${hpLoss}` });
    } else if (s.stageIdx === 5 && roll < 0.30) {
      const windfall = 360;
      s.money += windfall;
      s.mental = clamp(s.mental + 8, 0, 100);
      s.logs.unshift({ type: 'gold', text: `📱 波乱イベント：発信・副業・資産配当が噛み合い臨時収入 +${windfall}万円！` });
    } else if (s.stageIdx === 5 && roll >= 0.70) {
      const taxHit = hasSkill(s, 'frugality') ? 120 : 200;
      s.money -= taxHit;
      s.logs.unshift({ type: 'bad', text: `🧾 波乱イベント：社会保険料引き上げ＆物価高騰の直撃！資産 -${taxHit}万円` });
    }
  }

  function choose(choiceIdx) {
    if (!state || state.finished) return;
    const stage = STAGES[state.stageIdx];
    const choices = getChoicesForStage(state.stageIdx, state);
    const picked = choices[choiceIdx];
    if (!picked) return;

    state.age = stage.age;
    const res = picked.run();
    if (state.stageIdx === 1 && state.studyBoostPending) {
      state.income = Math.round(state.income * 1.12);
      state.studyBoostPending = false;
      state.logs.unshift({ type: 'gold', text: `⚡ 奥義【リスキリング覚醒】の年収+12%バフが進路後の年収（${state.income}万）にも反映された！` });
    }
    state.lastDelta = `${res.delta} — ${res.text}`;
    state.logs.unshift({ type: res.type, text: `【${stage.age}歳・${stage.era}】${res.text}（${res.delta}）` });

    if (window.RealityApp) {
      window.RealityApp.playSfx(res.type === 'bad' ? 'hit' : res.type === 'gold' ? 'heal' : 'click');
    }

    applyTurnEffects(state);

    if (state.hp <= 0) {
      state.dead = true;
      state.finished = true;
      state.logs.unshift({ type: 'bad', text: `💀 ${state.age}歳でHPが尽きてしまった…。` });
      saveRecord(calcResult(state));
      if (window.RealityApp) window.RealityApp.markQuestCleared('world-life');
    } else if (state.money <= -900) {
      state.bankrupt = true;
      state.finished = true;
      state.logs.unshift({ type: 'bad', text: `💸 ${state.age}歳で債務超過（資産 ${state.money}万円）…令和サバイバル破産エンド！` });
      saveRecord(calcResult(state));
      if (window.RealityApp) window.RealityApp.markQuestCleared('world-life');
    } else if (state.stageIdx >= STAGES.length - 1) {
      state.age = Math.round(state.region.lifeExpectancy);
      state.finished = true;
      const finalRes = calcResult(state);
      saveRecord(finalRes);
      state.logs.unshift({ type: 'gold', text: `🏆 ${state.age}歳で完走！隠し称号「${finalRes.rareTitle}」を獲得！` });
      if (window.RealityApp) window.RealityApp.markQuestCleared('world-life');
    } else {
      state.stageIdx++;
    }

    render();
  }

  // 🏆 黄金比チューニング済みランク計算（SSSは真の神レア：ランダム1〜3% / 戦略プレイ10〜18%）
  function calcResult(s) {
    const moneyScore = Math.min(46, Math.max(0, Math.round((s.money / 4800) * 42)));
    const hpScore = Math.round(s.hp * 0.22);
    const mentalScore = Math.round(s.mental * 0.20);
    const intScore = Math.round(s.intel * 0.12);
    const comboBonus = s.combos.length * 3;
    const total = (s.dead || s.bankrupt)
      ? Math.min(42, Math.max(10, Math.round((moneyScore + mentalScore) * 0.7)))
      : Math.min(100, moneyScore + hpScore + mentalScore + intScore + comboBonus);

    const hensachi = (30 + total * 0.48).toFixed(1);
    const topPct = total >= 88 ? '0.6%'
      : total >= 81 ? '2.4%'
      : total >= 74 ? '8.5%'
      : total >= 65 ? '22.0%'
      : total >= 54 ? '46.0%'
      : total >= 42 ? '72.0%'
      : '91.0%';

    let rank = 'C', rareTitle = 'ステルス値上げに翻弄された令和の民';
    if (s.dead) {
      rank = 'D';
      rareTitle = '【BAD】社畜の果てに散った戦士';
    } else if (s.bankrupt) {
      rank = 'D';
      rareTitle = '【BAD】令和の多重債務・破産王';
    } else if (s.family.id === 'hard' && s.money >= 2900 && total >= 77) {
      rank = 'SSS';
      rareTitle = '【UR】親ガチャ破壊者（令和の下剋上神）';
    } else if (s.money >= 4800 && s.hp >= 52 && s.mental >= 68 && total >= 82) {
      rank = 'SSS';
      rareTitle = '【UR】親ガチャも相場も超越せしFIRE神';
    } else if (s.combos.includes('perpetual') && s.money >= 3400 && total >= 72) {
      rank = 'SS';
      rareTitle = '【SSR】複利の永久機関マスター';
    } else if (s.combos.includes('ai_tycoon') && total >= 72) {
      rank = 'SS';
      rareTitle = '【SSR】AIバブルの覇者・DX億り人';
    } else if (total >= 75 && s.money >= 3200) {
      rank = 'SS';
      rareTitle = '【SSR】日本政府統計を超越した勝ち組';
    } else if (s.carHitCount >= 2 && s.money < 1500) {
      rank = 'B';
      rareTitle = '【R】車検に魂を奪われた地方民';
    } else if (s.nisaStarted && !s.boughtHome && s.money >= 2200 && total >= 65) {
      rank = 'S';
      rareTitle = '【SR】複利の鬼・令和のインデックス仙人';
    } else if (s.region.realPower >= 510 && total >= 66) {
      rank = 'S';
      rareTitle = '【SR】政府統計が認めた隠れ最強県民';
    } else if (total >= 66) {
      rank = 'S';
      rareTitle = '自由と資産を掴んだ令和の勇者';
    } else if (total >= 55) {
      rank = 'A';
      rareTitle = '堅実に日本を攻略した冒険者';
    } else if (total >= 44) {
      rank = 'B';
      rareTitle = '物価高と増税を耐え抜いた市民';
    }
    return { total, rank, rareTitle, hensachi, topPct };
  }

  function render() {
    const root = document.getElementById('world-life-root');
    if (!root) return;
    const rec = loadRecords();

    const vsBanner = vsTarget
      ? `<div class="rpg-card" style="margin-bottom:16px; border-color:var(--crimson); background:rgba(248,113,113,0.08);">
           <strong>⚔ 友達からの挑戦状：</strong> ${escHtml(vsTarget.pref)}・偏差値 <strong>${vsTarget.hs}</strong>（最終資産 ${vsTarget.asset.toLocaleString()}万円）の記録を超えろ！
         </div>`
      : '';

    if (!state) {
      const daily = getDailyChallenge(dailyParamDate || getTodayJst());
      const todayBest = rec.dailyBest && rec.dailyBest[daily.date] ? Number(rec.dailyBest[daily.date]) : 0;
      const optionsHtml = window.REALITY_STATS.regions
        .map(r => `<option value="${r.name}" ${r.name === defaultPref ? 'selected' : ''}>${r.icon} ${r.name}（平均${r.avgSalary}万 / 実質力${r.realPower}）</option>`)
        .join('');
      const presetBtnHtml = defaultPref
        ? `<button type="button" class="btn btn-primary" onclick="WorldLifeGame.start('${defaultPref}')">▶ ${defaultPref}で今すぐ人生スタート！</button>`
        : '';

      const titleCatalogHtml = TITLE_CATALOG.map(t => {
        const unlocked = rec.unlockedTitles.includes(t.name);
        return `
          <div class="title-codex-item ${unlocked ? 'unlocked' : 'locked'}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:3px;">
              <span class="tag ${unlocked ? 'tag-gold' : ''}" style="font-size:0.68rem;">${t.rarity}</span>
              <span style="font-size:0.72rem; color:${unlocked ? 'var(--emerald)' : 'var(--text-muted)'};">${unlocked ? '✅ 解放済' : '🔒 未解放'}</span>
            </div>
            <div style="font-weight:700; font-size:0.82rem; color:${unlocked ? 'var(--text-primary)' : 'var(--text-muted)'};">${unlocked ? escHtml(t.name) : '？？？'}</div>
            <div style="font-size:0.72rem; color:var(--text-muted); margin-top:2px;">ヒント：${escHtml(t.hint)}</div>
          </div>
        `;
      }).join('');

      root.innerHTML = `
        ${vsBanner}
        <div class="rpg-window" style="text-align:center; padding: 30px 22px;">
          <span class="tag tag-gold" style="margin-bottom:12px;">ローグライク v4.8・デイリーお題＆称号図鑑搭載</span>
          <h2 class="hero-title" style="font-size:clamp(1.5rem,3.6vw,2.3rem); margin-bottom:12px;">
            日本47都道府県<br><span class="accent">人生サバイバルRPG</span>
          </h2>
          <p class="hero-lead" style="margin:0 auto 18px;">
            厚労省・総務省のガチ統計で47都道府県×世帯年収×職業を生成。<br>
            スキル習得・シナジーコンボ・1回限りの奥義を駆使し、<strong>出現率3%未満の神レア「RANK SSS」</strong>を目指せ！
          </p>

          <!-- 📅 今日の全国共通デイリーチャレンジ（Wordle型リテンション） -->
          <div class="rpg-card daily-challenge-card" style="max-width:600px; margin:0 auto 18px; text-align:left; border-color:rgba(56,189,248,0.55); background:rgba(10,20,42,0.85);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <span class="tag tag-cyan">📅 今日の全国共通デイリーお題（${daily.date}）</span>
              ${todayBest > 0 ? `<span class="tag tag-gold">本日の自己ベスト：偏差値 ${todayBest.toFixed(1)}</span>` : '<span class="tag">毎日0時更新・全員同条件</span>'}
            </div>
            <div style="font-weight:700; font-size:0.98rem; margin-bottom:4px;">
              ${daily.region.icon} ${daily.region.name} × ${daily.family.label} × ${daily.job.icon}${daily.job.name}
            </div>
            <div style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:12px;">
              時代ルール：${daily.era.icon} ${daily.era.name}（日本中のプレイヤーと同じイベント順で偏差値バトル！）
            </div>
            <button type="button" class="btn btn-cyan btn-sm" style="width:100%;" onclick="WorldLifeGame.startDaily('${daily.date}')">🔥 今日のデイリーお題に挑戦する</button>
          </div>

          ${rec.plays > 0 ? `
            <div class="rpg-card" style="max-width:600px; margin:0 auto 18px; padding:12px 16px; background:rgba(6,9,19,0.65);">
              <div style="font-size:0.84rem; color:var(--text-secondary);">
                🏆 最高偏差値：<strong style="color:var(--gold); font-family:var(--font-mono);">${rec.bestHs.toFixed(1)}</strong> ／
                プレイ回数：<strong>${rec.plays}回</strong> ／
                称号図鑑：<strong style="color:var(--cyan);">${rec.unlockedTitles.length} / ${TOTAL_TITLES}</strong>
              </div>
            </div>
          ` : ''}

          <div class="hero-actions" style="justify-content:center; margin-bottom:16px; gap:10px; display:flex; flex-wrap:wrap;">
            ${presetBtnHtml}
            <button type="button" class="btn ${defaultPref ? 'btn-cyan' : 'btn-primary'}" onclick="WorldLifeGame.start(null)">🎲 ランダム47都道府県ガチャで生まれる</button>
            <a href="/japan-life/ranking/" class="btn btn-secondary btn-sm" onclick="RealityApp.navigate('ranking'); return false;">🏆 47都道府県コスパランキングを見る</a>
          </div>
          <div style="max-width:440px; margin:0 auto 18px; display:flex; gap:8px; flex-wrap:wrap; justify-content:center;">
            <select id="wl-pref-select" style="flex:1; min-width:220px;" aria-label="出身都道府県を選ぶ">
              <option value="">自分の出身・居住県を選んでプレイ...</option>
              ${optionsHtml}
            </select>
            <button type="button" class="btn btn-cyan btn-sm" onclick="WorldLifeGame.start(document.getElementById('wl-pref-select').value || null)">この県で開始</button>
          </div>

          <details class="title-codex-details" style="max-width:640px; margin:0 auto; text-align:left;">
            <summary style="cursor:pointer; font-weight:700; font-size:0.88rem; color:var(--gold); padding:8px 12px; background:rgba(6,9,19,0.55); border-radius:var(--radius-sm); border:1px solid rgba(245,197,66,0.3);">
              📖 隠しレア称号図鑑を見る（解放済 ${rec.unlockedTitles.length} / ${TOTAL_TITLES}）
            </summary>
            <div class="title-codex-grid">${titleCatalogHtml}</div>
          </details>
        </div>
      `;
      return;
    }

    const s = state;
    const r = s.region;
    const skillsHtml = s.skills.length > 0
      ? `<div class="wl-skills-bar">${s.skills.map(id => {
          const m = SKILL_META[id];
          return m ? `<span class="wl-skill-chip" title="${m.desc}">${m.icon} ${m.label}</span>` : '';
        }).join('')}${s.combos.length > 0 ? `<span class="wl-skill-chip wl-combo-chip">🔥 コンボ×${s.combos.length}</span>` : ''}</div>`
      : `<div class="wl-skills-bar"><span class="wl-skill-empty">装備スキルなし（選択でパッシブ習得）</span></div>`;

    let bodyHtml = '';
    if (!s.finished) {
      const stage = STAGES[s.stageIdx];
      const choices = getChoicesForStage(s.stageIdx, s);
      const trumpHtml = !s.trumpUsed
        ? `
          <div class="wl-trump-box">
            <div class="wl-trump-head">⚡ 奥義コマンド（1プレイ1回限定・いつでも発動可）</div>
            <div class="wl-trump-actions">
              <button class="btn btn-secondary btn-sm" onclick="WorldLifeGame.useTrump('heal')">💊 有給＆療養<span>HP+24 / -90万</span></button>
              <button class="btn btn-secondary btn-sm" onclick="WorldLifeGame.useTrump('hustle')">🔥 限界突破副業<span>資産UP / HP-12</span></button>
              <button class="btn btn-secondary btn-sm" onclick="WorldLifeGame.useTrump('study')">💻 リスキリング<span>INT+18 / -60万</span></button>
            </div>
          </div>
        `
        : `<div class="wl-trump-used">⚡ 奥義：使用済み</div>`;

      const recentLogs = s.logs.slice(0, 2);
      const flashType = recentLogs[0] ? recentLogs[0].type : 'info';
      const turnFlashHtml = s.lastDelta
        ? `<div class="wl-turn-flash ${flashType}">
             <div><strong>▶ 前ターン結果：</strong>${s.lastDelta}</div>
             ${recentLogs[0] && !recentLogs[0].text.includes(s.lastDelta.split('—')[1]?.trim() || '__NONE__') ? `<div style="margin-top:4px; font-size:0.8rem; color:var(--text-secondary);">${recentLogs[0].text}</div>` : ''}
           </div>`
        : '';

      bodyHtml = `
        <div class="rpg-window" style="margin-bottom: 16px; padding: 20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <span class="tag tag-gold">STAGE ${s.stageIdx + 1} / ${STAGES.length} ｜ ${stage.age}歳・${stage.era}</span>
            <span class="tag tag-cyan">${s.era.icon} ${s.era.name}</span>
          </div>
          <p style="margin:0 0 12px; color:var(--text-secondary); font-size:0.93rem;">${stage.prompt}</p>
          ${turnFlashHtml}
          <div class="choice-list">
            ${choices.map((c, idx) => `
              <button class="choice-btn" onclick="WorldLifeGame.choose(${idx})">
                <span class="choice-title">${c.title}</span>
                <span class="choice-sub">${c.sub}</span>
              </button>
            `).join('')}
          </div>
          ${trumpHtml}
        </div>
      `;
    } else {
      const res = calcResult(s);
      const vsResultHtml = vsTarget
        ? `<div style="margin:10px 0; padding:10px; border-radius:8px; background:rgba(245,197,66,0.12); font-weight:700;">
             ${parseFloat(res.hensachi) >= vsTarget.hs ? `🏆 挑戦状に勝利！（+${(parseFloat(res.hensachi) - vsTarget.hs).toFixed(1)}pt差）` : `💀 挑戦状に敗北…（あと ${(vsTarget.hs - parseFloat(res.hensachi)).toFixed(1)}pt）`}
           </div>`
        : '';

      // 人生のターニングポイント（最もドラマチックなログ1件を自動抽出）
      const tpLog = s.logs.find(l => l.text.includes('コンボ発動'))
        || s.logs.find(l => l.text.includes('奥義'))
        || s.logs.find(l => l.type === 'bad' && l.text.includes('波乱イベント'))
        || s.logs.find(l => l.type === 'gold' && !l.text.includes('完走') && !l.text.includes('誕生'));
      const turningPointHtml = tpLog
        ? `<div class="wl-turn-flash ${tpLog.type}" style="text-align:left; margin:10px 0 14px;">
             <strong>⚡ 人生のターニングポイント：</strong>${tpLog.text}
           </div>`
        : '';

      const nextQuest = s.boughtHome
        ? { id: 'mortgage', label: '🏠 住宅ローン耐久クエストで現実の金利を試算する' }
        : s.money < 2000
          ? { id: 'fixed', label: '👾 固定費討伐クエストで毎月の出血を止める' }
          : { id: 'retirement', label: '🕳️ 老後資金ダンジョンで95歳まで検証する' };

      const primaryOffer = s.money < 2000 ? window.REALITY_STATS.affiliateOffers.fp_consult : window.REALITY_STATS.affiliateOffers.nisa_account;
      const secondaryOffer = s.money < 2000 ? window.REALITY_STATS.affiliateOffers.cheap_sim : window.REALITY_STATS.affiliateOffers.fp_consult;
      const rankColor = res.rank === 'SSS' ? '#f5c542' : res.rank === 'SS' ? '#38bdf8' : res.rank === 'S' ? '#34d399' : res.rank === 'D' ? '#f87171' : '#cbd5e1';

      bodyHtml = `
        <div class="rpg-window" style="margin-bottom: 16px; text-align:center;">
          <span class="tag tag-gold">JAPAN LIFE QUEST RESULT</span>
          <div style="font-family:var(--font-pixel); font-size:2.3rem; color:${rankColor}; margin:10px 0 4px;">RANK ${res.rank} ／ 偏差値 ${res.hensachi}</div>
          <div style="font-size:1.1rem; font-weight:700; margin-bottom:8px;">${res.rareTitle}（全国上位 ${res.topPct}）</div>
          ${vsResultHtml}
          <p style="color:var(--text-secondary); margin:0 0 10px; font-size:0.92rem;">
            ${r.icon} ${r.name}（${s.family.label} / ${s.job.icon}${s.job.name}）で ${s.age}歳までサバイバル！<br>
            最終資産：<strong>${s.money.toLocaleString()}万円</strong> ／ 人生スコア：<strong>${res.total} / 100</strong> ／ 称号図鑑：<strong>${rec.unlockedTitles.length}/${TOTAL_TITLES}</strong>
          </p>
          ${turningPointHtml}
          <div class="hero-actions" style="justify-content:center; margin-bottom:18px;">
            <button class="btn btn-primary" onclick="WorldLifeGame.start(null)">🎲 もう一度生まれ直す</button>
            <button class="btn btn-cyan" onclick="WorldLifeGame.downloadCard()">📤 画像つきでシェア</button>
            <button class="btn btn-secondary" onclick="WorldLifeGame.shareX()">𝕏 挑戦状をポスト</button>
            <button class="btn btn-emerald btn-sm" onclick="WorldLifeGame.shareLine()">💬 LINEで送る</button>
            <button class="btn btn-secondary btn-sm" onclick="WorldLifeGame.copyResult(this)">📋 結果コピー</button>
          </div>
          <div class="dialogue-box" style="border-color:var(--gold); position:relative; text-align:left;">
            <div style="font-size:0.82rem; color:var(--gold); font-weight:700; margin-bottom:8px;">🎯 現実世界であなたの人生を攻略する次の一手（2ルート比較・PR含む）</div>
            <button class="btn btn-secondary btn-sm" style="width:100%; margin-bottom:10px;" onclick="RealityApp.navigate('${nextQuest.id}')">${nextQuest.label}</button>
            ${window.RealityApp && window.RealityApp.renderOfferCard ? `
              <div class="offer-compare-grid">
                ${window.RealityApp.renderOfferCard(primaryOffer, { choiceLabel: 'おすすめA', contextQuest: 'world-life' })}
                ${window.RealityApp.renderOfferCard(secondaryOffer, { choiceLabel: '別ルートB', contextQuest: 'world-life' })}
              </div>
            ` : `<a class="btn btn-emerald btn-sm" href="${primaryOffer.url}" target="_blank" rel="${primaryOffer.isAffiliate ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}">⚔ ${primaryOffer.cta}${primaryOffer.isAffiliate ? '（PR）' : ''}</a>`}
          </div>
        </div>
      `;
    }

    root.innerHTML = `
      ${vsBanner}
      <div class="rpg-card" style="margin-bottom: 14px; padding: 16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:1.7rem;">${r.icon}</span>
            <div>
              <div style="font-weight:700; font-size:1rem;">${r.name} <span class="tag ${s.family.badge}">${s.family.label}</span> <span class="tag ${s.job.badge}">${s.job.icon}${s.job.name}</span></div>
            </div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="WorldLifeGame.start(null)">↻ 生まれ直す</button>
        </div>

        <div class="life-header-stats" style="margin-bottom:10px;">
          <div class="stat-pill"><span class="stat-pill-label">年齢</span><span class="stat-pill-val">${s.age}歳</span></div>
          <div class="stat-pill"><span class="stat-pill-label">資産</span><span class="stat-pill-val" style="color:${s.money >= 0 ? 'var(--gold)' : 'var(--crimson)'};">${s.money.toLocaleString()}万</span></div>
          <div class="stat-pill"><span class="stat-pill-label">HP</span><span class="stat-pill-val" style="color:${s.hp > 40 ? 'var(--emerald)' : 'var(--crimson)'};">${s.hp}</span></div>
          <div class="stat-pill"><span class="stat-pill-label">メンタル</span><span class="stat-pill-val" style="color:var(--cyan);">${s.mental}</span></div>
          <div class="stat-pill"><span class="stat-pill-label">知識</span><span class="stat-pill-val">${s.intel}</span></div>
        </div>
        ${skillsHtml}
      </div>

      ${bodyHtml}

      <div class="rpg-card">
        <div style="font-weight:700; font-size:0.88rem; margin-bottom:8px; color:var(--cyan);">📜 人生ログ</div>
        <div class="log-feed">
          ${s.logs.map(l => `<div class="log-entry ${l.type}">${l.text}</div>`).join('')}
        </div>
      </div>
    `;
  }

  function downloadCard() {
    if (!state) return;
    const res = calcResult(state);
    if (window.RealityApp && typeof window.RealityApp.trackEvent === 'function') {
      window.RealityApp.trackEvent('download_result_card', { quest: 'world-life', pref: state.region.name, rank: res.rank, daily: Boolean(state.dailyDate) });
    }
    const shareUrl = state.dailyDate
      ? `https://okanerpg.com/japan-life/?daily=${encodeURIComponent(state.dailyDate)}&vs=1&pref=${encodeURIComponent(state.region.name)}&hs=${res.hensachi}&asset=${state.money}`
      : `https://okanerpg.com/japan-life/?vs=1&pref=${encodeURIComponent(state.region.name)}&hs=${res.hensachi}&asset=${state.money}`;
    window.RealityApp.generateResultCard({
      questName: state.dailyDate ? `📅 デイリーお題(${state.dailyDate})｜日本人生RPG` : '日本47都道府県×世帯×職業 人生RPG',
      title: `RANK ${res.rank}（偏差値${res.hensachi}）｜${res.rareTitle}`,
      hp: res.total,
      rankOverride: res.rank,
      icon: state.region.icon,
      shareUrl,
      metrics: [
        { label: '出生県・職業', value: `${state.region.name} / ${state.job.name}` },
        { label: '全国順位目安', value: `上位 ${res.topPct}` },
        { label: '最終資産', value: `${state.money.toLocaleString()}万円` },
        { label: '健康 / メンタル', value: `HP ${state.hp} / 幸福 ${state.mental}` }
      ]
    });
  }

  function buildSharePayload() {
    if (!state) return null;
    const res = calcResult(state);
    const comboNote = state.combos.includes('fukuri_engine')
      ? '【複利の永久機関】コンボ発動でインフレ完全粉砕した🔥'
      : state.combos.includes('ai_tycoon')
        ? '【令和のDX錬金術】コンボでAIバブル乗れた🤖'
        : '';
    const comment = res.rank === 'SSS'
      ? '出現率数%の神レア【RANK SSS】叩き出した！！誰かこの記録超えてみろ👇'
      : state.dead
        ? `${state.region.name}で働いてたら過労でHP0になって草…みんな生き残れる？👇`
        : state.bankrupt
          ? `${state.region.name}で物価高と増税食らって破産エンドになったんだが…誰か助けて👇`
          : state.region.name === '東京都'
            ? '東京生まれなのに物価高すぎてキツいんだが…地方の方が勝ち組？👇'
            : comboNote || '令和の日本サバイバルきつすぎない？あなたの出身県は何モード？👇';
    const vsUrl = state.dailyDate
      ? `https://okanerpg.com/japan-life/?daily=${encodeURIComponent(state.dailyDate)}&vs=1&pref=${encodeURIComponent(state.region.name)}&hs=${res.hensachi}&asset=${state.money}`
      : `https://okanerpg.com/japan-life/?vs=1&pref=${encodeURIComponent(state.region.name)}&hs=${res.hensachi}&asset=${state.money}`;
    const header = state.dailyDate
      ? `【📅 デイリーお題 ${state.dailyDate}｜現実直視RPG】`
      : '【現実直視RPG｜日本47都道府県・人生ガチャ】';
    const text = `${header}\n${state.region.icon}${state.region.name}×${state.job.icon}${state.job.name}で最終資産${state.money.toLocaleString()}万円！\n結果：RANK ${res.rank}（偏差値${res.hensachi} / ${res.rareTitle}）\n${comment}\n#現実直視RPG #日本人生ガチャ`;
    return { res, text, vsUrl };
  }

  function shareX() {
    const payload = buildSharePayload();
    if (!payload) return;
    const { res, text, vsUrl } = payload;
    if (window.RealityApp && typeof window.RealityApp.trackEvent === 'function') {
      window.RealityApp.trackEvent('share_x', { quest: 'world-life', pref: state.region.name, rank: res.rank, hensachi: Number(res.hensachi), daily: Boolean(state.dailyDate) });
    }
    window.open(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(vsUrl)}`, '_blank', 'noopener,noreferrer');
  }

  function shareLine() {
    const payload = buildSharePayload();
    if (!payload) return;
    const { res, text, vsUrl } = payload;
    if (window.RealityApp && typeof window.RealityApp.trackEvent === 'function') {
      window.RealityApp.trackEvent('share_line', { quest: 'world-life', pref: state.region.name, rank: res.rank, hensachi: Number(res.hensachi), daily: Boolean(state.dailyDate) });
    }
    window.open(`https://line.me/R/share?text=${encodeURIComponent(`${text}\n${vsUrl}`)}`, '_blank', 'noopener,noreferrer');
  }

  function copyResult(btnEl) {
    const payload = buildSharePayload();
    if (!payload) return;
    const fullText = `${payload.text}\n${payload.vsUrl}`;
    if (window.RealityApp && typeof window.RealityApp.trackEvent === 'function') {
      window.RealityApp.trackEvent('copy_share', { quest: 'world-life', pref: state.region.name, rank: payload.res.rank });
    }
    const done = () => {
      if (!btnEl) return;
      const orig = btnEl.textContent;
      btnEl.textContent = '✓ コピーしました！';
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

  return { start, startDaily, getDailyChallenge, startWithPreset, setDefaultPref, choose, useTrump, render, downloadCard, shareX, shareLine, copyResult };
})();
