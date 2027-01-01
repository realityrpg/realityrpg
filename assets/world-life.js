// 🇯🇵 日本47都道府県×世帯×職業 人生サバイバルRPG エンジン（v3.0）
window.WorldLifeGame = (() => {
  const RECORD_KEY = 'realityrpg_v3_life_records';
  const STAGES = [
    { age: 10, era: '小学生・基礎形成期', prompt: '小学生時代。習い事・塾・スポーツなど、親の世帯年収と地域の環境が影響する。' },
    { age: 18, era: '進路・上京か地元かの分岐点', prompt: '18歳になった！大学進学・上京・地元就職のどれを選ぶ？（生涯年収と奨学金に直結）' },
    { age: 25, era: '20代・キャリア＆新NISA開始', prompt: '社会人として本格的に稼ぐフェーズ。転職・新NISA・リモート移住のどれで攻める？' },
    { age: 35, era: '30代・マイホーム＆結婚の決断', prompt: '住宅購入・結婚・子育て・車維持費など、日本家計の最大イベントが襲来！' },
    { age: 45, era: '40代・教育費＆社会保険料の壁', prompt: '年収のピークが近づく一方、物価高（インフレ）・住宅ローン・教育費・健康リスクが重なる！' },
    { age: 58, era: '50代・老後資金ラストスパート', prompt: '退職金・iDeCo・NISAの出口戦略と、65歳以降の働き方を決める最終フェーズ。' },
    { age: 72, era: '老後サバイバル（年金＋資産）', prompt: '平均寿命84歳超の長寿国・日本。年金と築いた資産で最後まで生き抜けるか？' }
  ];

  let state = null;
  let vsTarget = parseVsParam();

  function parseVsParam() {
    try {
      const p = new URLSearchParams(location.search);
      if (p.get('vs') === '1') {
        return {
          pref: p.get('pref') || '日本',
          hs: parseFloat(p.get('hs') || '55'),
          asset: parseInt(p.get('asset') || '2000', 10)
        };
      }
    } catch (_) {}
    return null;
  }

  function loadRecords() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECORD_KEY) || '{}');
      return {
        bestHs: Number(raw.bestHs) || 0,
        plays: Number(raw.plays) || 0,
        unlockedTitles: Array.isArray(raw.unlockedTitles) ? raw.unlockedTitles : []
      };
    } catch (_) {
      return { bestHs: 0, plays: 0, unlockedTitles: [] };
    }
  }

  function saveRecord(res) {
    const rec = loadRecords();
    rec.plays += 1;
    if (parseFloat(res.hensachi) > rec.bestHs) rec.bestHs = parseFloat(res.hensachi);
    if (!rec.unlockedTitles.includes(res.rareTitle)) rec.unlockedTitles.push(res.rareTitle);
    try { localStorage.setItem(RECORD_KEY, JSON.stringify(rec)); } catch (_) {}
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

  function start(prefName = null) {
    const regions = window.REALITY_STATS.regions;
    const region = prefName
      ? (regions.find(r => r.name === prefName) || regions[Math.floor(Math.random() * regions.length)])
      : regions[Math.floor(Math.random() * regions.length)];
    const family = weightedPick(window.REALITY_STATS.familyTiers);
    const jobs = window.REALITY_STATS.jobs;
    const job = jobs[Math.floor(Math.random() * jobs.length)];
    initGame(region, family, job);
  }

  function startWithPreset(prefName, familyId, jobId) {
    const regions = window.REALITY_STATS.regions;
    const region = regions.find(r => r.name === prefName) || regions[0];
    const family = window.REALITY_STATS.familyTiers.find(f => f.id === familyId) || window.REALITY_STATS.familyTiers[2];
    const job = window.REALITY_STATS.jobs.find(j => j.id === jobId) || window.REALITY_STATS.jobs[0];
    initGame(region, family, job);
    window.RealityApp.navigate('world-life');
  }

  function initGame(region, family, job) {
    const eras = window.REALITY_STATS.eras;
    const era = eras[Math.floor(Math.random() * eras.length)];
    const baseHp = clamp(82 + family.hpBonus, 55, 100);
    const baseInt = clamp(Math.round(region.collegeRate * 0.75 + 15 + family.intBonus), 25, 100);
    const startMoney = family.startMoney;

    state = {
      region,
      family,
      job,
      era,
      movedToTokyo: region.name === '東京都',
      carHitCount: 0,
      boughtHome: false,
      nisaStarted: false,
      stageIdx: 0,
      age: 0,
      money: startMoney,
      hp: baseHp,
      mental: 75,
      intel: baseInt,
      income: Math.round(region.avgSalary * job.mult),
      lastDelta: '',
      finished: false,
      dead: false,
      logs: [
        { type: 'gold', text: `【0歳】${region.icon} ${region.name}（${family.label}）に誕生！適性：${job.icon}${job.name}` },
        { type: 'info', text: `時代ルール：${era.icon} ${era.name}（${era.desc}）` }
      ]
    };

    render();
  }

  function getChoicesForStage(idx, s) {
    const r = s.region;
    switch (idx) {
      case 0:
        return [
          {
            title: '📚 進学塾・中学受験にチャレンジ',
            sub: 'INT大幅UP / メンタル少し減少',
            run: () => {
              s.intel = clamp(s.intel + 16, 0, 100);
              s.mental = clamp(s.mental - 6, 0, 100);
              return { type: 'good', delta: 'INT +16 / メンタル -6', text: '受験勉強で基礎学力を鍛え上げた！' };
            }
          },
          {
            title: '⚽ 部活・スポーツ・地元の友達と全力で遊ぶ',
            sub: 'HP・メンタル大幅UP / 体力資本を築く',
            run: () => {
              s.hp = clamp(s.hp + 12, 0, 100);
              s.mental = clamp(s.mental + 14, 0, 100);
              return { type: 'good', delta: 'HP +12 / メンタル +14', text: '頑丈な体と一生の地元仲間を得た！' };
            }
          },
          {
            title: '💻 プログラミング・英語を独学で始める',
            sub: 'INT中UP / AIバブル時代に超有利',
            run: () => {
              const bonus = s.era.id === 'ai_boom' ? 20 : 13;
              s.intel = clamp(s.intel + bonus, 0, 100);
              s.money += 15;
              return { type: 'good', delta: `INT +${bonus} / 資産 +15万`, text: 'デジタルスキルを早期習得！' };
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
              const cost = s.family.id === 'wealthy' ? 50 : s.family.id === 'upper' ? 180 : 320;
              s.money -= cost;
              s.intel = clamp(s.intel + 18, 0, 100);
              s.movedToTokyo = true;
              s.income = Math.round((520 + (s.intel - 60) * 1.8) * s.job.mult);
              return { type: 'good', delta: `資産 -${cost}万 / 年収 ${s.income}万`, text: `${s.job.icon}${s.job.name}として首都圏で就職！` };
            }
          },
          {
            title: `🏫 ${r.name}の地元大学・専門学校へ進学`,
            sub: 'コスパ重視 / 奨学金を最小限に抑える',
            run: () => {
              const cost = s.family.id === 'wealthy' ? 0 : 120;
              s.money -= cost;
              s.intel = clamp(s.intel + 12, 0, 100);
              s.income = Math.round(r.avgSalary * s.job.mult * 0.92);
              return { type: 'info', delta: `資産 -${cost}万 / 年収 ${s.income}万`, text: '地元で堅実に進学・就職！' };
            }
          },
          {
            title: '🛠️ 高卒ですぐ就職（現場職・大手工場・公務員）',
            sub: '借金ゼロ＆4年早く稼ぐ / 資産先行ルート',
            run: () => {
              s.money += 180;
              s.income = Math.round(r.avgSalary * 0.85);
              s.hp = clamp(s.hp - 4, 0, 100);
              return { type: 'good', delta: '資産 +180万 / HP -4', text: '18歳から働き始め、同世代より先に貯蓄を形成！' };
            }
          }
        ];

      case 2:
        return [
          {
            title: '📈 新NISAで毎月5万円を全世界インデックス積立',
            sub: '20代からの複利エンジンを起動（インフレ時代に強い）',
            run: () => {
              s.nisaStarted = true;
              const mult = s.era.id === 'inflation' ? 1.35 : 1.22;
              const gain = Math.round(s.income * 0.22 * 8 * mult);
              s.money += gain;
              s.income = Math.round(s.income * 1.15);
              return { type: 'good', delta: `資産 +${gain}万`, text: '新NISAの長期積立が複利で成長！' };
            }
          },
          {
            title: '🚀 IT・外資・成長企業へ転職して年収を叩き上げる',
            sub: 'INTが高いほど成功 / 大幅昇給か激務消耗か',
            run: () => {
              const rate = 0.48 + (s.intel - 55) * 0.008 + (s.era.id === 'ai_boom' ? 0.12 : 0);
              if (Math.random() < rate) {
                const bonus = Math.round(s.income * 1.8);
                s.money += bonus;
                s.income = Math.round(s.income * 1.5);
                s.hp = clamp(s.hp - 8, 0, 100);
                return { type: 'gold', delta: `資産 +${bonus}万 / 年収 ${s.income}万`, text: '転職大成功！年収が一気に跳ね上がった！' };
              } else {
                s.hp = clamp(s.hp - 14, 0, 100);
                s.mental = clamp(s.mental - 12, 0, 100);
                s.money += Math.round(s.income * 0.35);
                return { type: 'bad', delta: 'HP -14 / メンタル -12', text: 'ブラック激務職場に当たり消耗…。' };
              }
            }
          },
          {
            title: '🏡 フルリモート×低物価エリアで固定費圧縮',
            sub: '家賃を極限まで下げて貯蓄＆メンタル回復',
            run: () => {
              const gain = Math.round(s.income * 0.3 * 7);
              s.money += gain;
              s.hp = clamp(s.hp + 8, 0, 100);
              s.mental = clamp(s.mental + 12, 0, 100);
              return { type: 'good', delta: `資産 +${gain}万 / メンタル +12`, text: '低コスト生活で心身も資産も充実！' };
            }
          },
          {
            title: '🎰 仮想通貨＆レバレッジ投資に全ツッパ',
            sub: '億り人か退場か！究極のハイリスク・ハイリターン',
            run: () => {
              if (Math.random() < 0.28) {
                s.money += 2800;
                s.mental = clamp(s.mental + 15, 0, 100);
                return { type: 'gold', delta: '資産 +2,800万 / メンタル +15', text: '草コインが大暴騰！20代で一気に億り人ルートへ突入！' };
              } else {
                s.money -= 450;
                s.mental = clamp(s.mental - 20, 0, 100);
                return { type: 'bad', delta: '資産 -450万 / メンタル -20', text: '強制ロスカットで全損…SNSで「退場」と呟いた夜。' };
              }
            }
          }
        ];

      case 3:
        const homeCost = Math.round((s.movedToTokyo ? 450 : 250 * r.costIndex) * (s.era.id === 'rate_hike' ? 1.25 : 1));
        return [
          {
            title: `🏠 住宅ローンでマイホーム購入＆結婚（頭金等 -${homeCost}万円）`,
            sub: 'メンタル大幅UP / 金利急騰時代は負担増',
            run: () => {
              s.boughtHome = true;
              s.money -= homeCost;
              s.money += Math.round(s.income * 0.16 * 10);
              s.mental = clamp(s.mental + 18, 0, 100);
              return { type: 'info', delta: `頭金 -${homeCost}万 / メンタル +18`, text: 'マイホームと家族を手に入れた！' };
            }
          },
          {
            title: '💰 賃貸＆格安SIM＆車なしで資産形成に全振り',
            sub: '固定費モンスター完全討伐 / 資産大幅UP',
            run: () => {
              const gain = Math.round(s.income * 0.34 * 10 * 1.18);
              s.money += gain;
              s.mental = clamp(s.mental - 3, 0, 100);
              return { type: 'good', delta: `資産 +${gain}万`, text: '徹底した固定費最適化＋新NISAで資産激増！' };
            }
          },
          {
            title: '💼 副業・資格（FP/IT/宅建等）で収入の柱を増やす',
            sub: '年収ベースを引き上げつつ手堅く貯蓄',
            run: () => {
              s.income = Math.round(s.income * 1.25);
              s.intel = clamp(s.intel + 8, 0, 100);
              s.money += Math.round(s.income * 0.22 * 8);
              return { type: 'gold', delta: `年収 ${s.income}万 / INT +8`, text: '本業＋副業の二刀流が完成！' };
            }
          },
          {
            title: '💍 マッチングアプリでハイスペ婚を狙う',
            sub: '成功で世帯資産ブースト / 失敗で婚活疲れ',
            run: () => {
              if (Math.random() < 0.45) {
                s.money += 1200;
                s.mental = clamp(s.mental + 16, 0, 100);
                return { type: 'gold', delta: '資産 +1,200万 / メンタル +16', text: '奇跡のハイスペ婚成立！最強のパワーカップル誕生！' };
              } else {
                s.money -= 150;
                s.mental = clamp(s.mental - 14, 0, 100);
                return { type: 'bad', delta: '資産 -150万 / メンタル -14', text: 'デート代と課金だけが消えた…婚活疲れでHPと心が削られた。' };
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
              const saved = Math.round(s.income * 0.24 * 10);
              s.money += saved;
              s.mental = clamp(s.mental + 6, 0, 100);
              return { type: 'good', delta: `資産 +${saved}万`, text: '家計防衛術が発動！インフレの波をしのいだ！' };
            }
          },
          {
            title: '🔥 管理職・残業で収入のピークを取りにいく',
            sub: '資産大幅UP / HPに強い負荷（過労リスク）',
            run: () => {
              const gain = Math.round(s.income * 0.35 * 10);
              s.money += gain;
              s.hp = clamp(s.hp - 18, 0, 100);
              s.mental = clamp(s.mental - 8, 0, 100);
              return { type: 'info', delta: `資産 +${gain}万 / HP -18`, text: '40代を全力疾走！ただし疲労が深刻に…。' };
            }
          },
          {
            title: '🏥 人間ドック・筋トレ・睡眠に投資する',
            sub: 'HP大幅回復 / 50代以降の医療費リスク回避',
            run: () => {
              s.money += Math.round(s.income * 0.18 * 10) - 80;
              s.hp = clamp(s.hp + 16, 0, 100);
              return { type: 'good', delta: 'HP +16', text: '健康資本を守り抜いた！' };
            }
          }
        ];

      case 5:
        return [
          {
            title: '⚖️ 退職金＋NISAを安全資産と株式に分散（出口戦略）',
            sub: '暴落耐性UP / 盤石な状態で65歳へ',
            run: () => {
              const growth = Math.round(Math.max(0, s.money) * 0.2 + s.income * 0.2 * 7 + 800);
              s.money += growth;
              s.mental = clamp(s.mental + 10, 0, 100);
              return { type: 'good', delta: `資産 +${growth}万`, text: '退職金と堅実運用で老後の土台が完成！' };
            }
          },
          {
            title: '🕰️ 65歳以降も週3ワーク＆年金繰下げ受給を狙う',
            sub: '老後の赤字（月3.4万円）を完全攻略',
            run: () => {
              const extra = Math.round(s.income * 0.25 * 7 + 600);
              s.money += extra;
              s.hp = clamp(s.hp + 4, 0, 100);
              s.mental = clamp(s.mental + 8, 0, 100);
              return { type: 'gold', delta: `資産 +${extra}万 / メンタル +8`, text: '社会との接点と年金増額を確保！' };
            }
          },
          {
            title: '🎲 退職金で高リスクな集中投資に一発勝負',
            sub: '成功で資産1.5倍 / 失敗で老後破綻リスク',
            run: () => {
              if (Math.random() < 0.4) {
                const win = Math.round(Math.max(300, s.money * 0.45));
                s.money += win;
                return { type: 'gold', delta: `資産 +${win}万`, text: '相場が味方し資産が急増！' };
              } else {
                const loss = Math.round(Math.max(250, s.money * 0.4));
                s.money -= loss;
                s.mental = clamp(s.mental - 18, 0, 100);
                return { type: 'bad', delta: `資産 -${loss}万 / メンタル -18`, text: '退職金投資で大爆死…老後直前の大ダメージ！' };
              }
            }
          }
        ];

      default:
        return [
          {
            title: '♨️ 築いた資産で日本全国温泉めぐり＆趣味を満喫',
            sub: 'メンタル最高潮 / お金を思い出に変える',
            run: () => {
              s.money -= 350;
              s.mental = clamp(s.mental + 20, 0, 100);
              return { type: 'gold', delta: '資産 -350万 / メンタル +20', text: '最高のセカンドライフを満喫！' };
            }
          },
          {
            title: '🏡 医療・介護の備えを万全にして90歳超えに備える',
            sub: '長寿リスクに完全対応',
            run: () => {
              s.hp = clamp(s.hp + 8, 0, 100);
              s.mental = clamp(s.mental + 10, 0, 100);
              return { type: 'good', delta: 'HP +8 / メンタル +10', text: '高額療養費制度と貯蓄で盤石な長寿ルートを完走！' };
            }
          }
        ];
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
    state.lastDelta = `${res.delta} — ${res.text}`;
    state.logs.unshift({ type: res.type, text: `【${stage.age}歳・${stage.era}】${res.text}（${res.delta}）` });

    // 波乱のランダムイベント（ローグライク性）
    const roll = Math.random();
    if (state.region.carRequired && !state.movedToTokyo && (state.stageIdx === 2 || state.stageIdx === 4)) {
      state.money -= 120;
      state.carHitCount += 1;
      state.logs.unshift({ type: 'bad', text: `🚗 地域イベント：${state.region.name}は車必須エリアのため、買い替え＆車検維持費で -120万円！` });
    } else if (state.stageIdx === 3 && roll < 0.35) {
      const bonus = 450;
      state.money += bonus;
      state.mental = clamp(state.mental + 8, 0, 100);
      state.logs.unshift({ type: 'gold', text: `💍 波乱イベント：価値観の合うパートナーと共働き（パワーカップル化）！世帯資産 +${bonus}万円！` });
    } else if (state.stageIdx === 4 && roll < 0.30) {
      const drop = Math.round(Math.max(150, state.money * 0.2));
      state.money -= drop;
      state.logs.unshift({ type: 'bad', text: `📉 波乱イベント：〇〇ショック大暴落！一時的に評価額 -${drop}万円（長期ホールドで耐えろ！）` });
    }

    if (state.hp <= 0) {
      state.dead = true;
      state.finished = true;
      state.logs.unshift({ type: 'bad', text: `💀 ${state.age}歳でHPが尽きてしまった…。` });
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

  function calcResult(s) {
    const moneyScore = Math.min(45, Math.max(0, Math.round((s.money / 2600) * 35)));
    const hpScore = Math.round(s.hp * 0.25);
    const mentalScore = Math.round(s.mental * 0.25);
    const intScore = Math.round(s.intel * 0.15);
    const total = s.dead ? Math.min(45, moneyScore + mentalScore) : Math.min(100, moneyScore + hpScore + mentalScore + intScore);

    const hensachi = (32 + total * 0.44).toFixed(1);
    const topPct = total >= 90 ? '0.8%' : total >= 80 ? '3.5%' : total >= 70 ? '11.2%' : total >= 60 ? '24.8%' : total >= 50 ? '45.0%' : '72.0%';

    let rank = 'C', rareTitle = 'ステルス値上げを生き延びた令和の民';
    if (s.dead) { rank = 'D'; rareTitle = '【BAD】社畜の果てに散った戦士'; }
    else if (s.family.id === 'hard' && total >= 72) { rank = 'SSS'; rareTitle = '【SSR】親ガチャ破壊者（令和の下剋上マスター）'; }
    else if (s.money >= 5000 && s.mental >= 75) { rank = 'SSS'; rareTitle = '【UR】親ガチャも相場も超越せしFIRE神'; }
    else if (s.carHitCount >= 2 && s.money < 1500) { rank = 'B'; rareTitle = '【R】車検に魂を奪われた地方民'; }
    else if (s.nisaStarted && !s.boughtHome && s.money >= 3000) { rank = 'S'; rareTitle = '【SR】複利の鬼・令和のインデックス仙人'; }
    else if (s.region.realPower >= 510 && total >= 70) { rank = 'S'; rareTitle = '【UR】政府統計が認めた隠れ最強県民'; }
    else if (total >= 80) { rank = 'S'; rareTitle = '自由と資産を掴んだ令和の勇者'; }
    else if (total >= 62) { rank = 'A'; rareTitle = '堅実に日本を攻略した冒険者'; }
    else if (total >= 48) { rank = 'B'; rareTitle = '物価高と増税を耐え抜いた市民'; }
    return { total, rank, rareTitle, hensachi, topPct };
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function render() {
    const root = document.getElementById('world-life-root');
    if (!root) return;
    const rec = loadRecords();

    const vsBanner = vsTarget
      ? `<div class="rpg-card" style="margin-bottom:16px; border-color:var(--crimson); background:rgba(248,113,113,0.08);">
           <strong>⚔ 友達からの挑戦状：</strong> ${vsTarget.pref}・偏差値 <strong>${vsTarget.hs}</strong>（最終資産 ${vsTarget.asset.toLocaleString()}万円）の記録を超えろ！
         </div>`
      : '';

    if (!state) {
      const prefOptions = window.REALITY_STATS.regions
        .map(r => `<option value="${r.name}">${r.icon} ${r.name}（平均${r.avgSalary}万 / 実質力${r.realPower}）</option>`)
        .join('');

      root.innerHTML = `
        ${vsBanner}
        <div class="rpg-window" style="text-align:center; padding: 32px 20px;">
          <div style="font-size: 3.2rem; margin-bottom: 8px;">🇯🇵</div>
          <h2 class="pixel-title" style="font-size: 1.5rem; margin: 0 0 10px; color: var(--gold);">日本47都道府県×世帯×職業 人生サバイバルRPG</h2>
          <p style="max-width: 650px; margin: 0 auto 20px; color: var(--text-secondary); font-size:0.92rem;">
            厚労省・総務省の47都道府県統計＋ランダム時代トレンド（超インフレ／金利急騰／AIバブル）で人生を攻略！<br>
            自己最高偏差値：<strong>${rec.bestHs > 0 ? rec.bestHs : '未記録'}</strong> ／ 獲得称号図鑑：<strong>${rec.unlockedTitles.length}種</strong>
          </p>
          <div class="hero-actions" style="justify-content:center; margin-bottom: 16px;">
            <button class="btn btn-primary" onclick="WorldLifeGame.start(null)">🎲 47都道府県ランダムガチャで開始</button>
          </div>
          <div style="max-width: 420px; margin: 0 auto; display:flex; gap:8px;">
            <select id="pref-select" aria-label="都道府県を選ぶ">${prefOptions}</select>
            <button class="btn btn-secondary" style="white-space:nowrap;" onclick="WorldLifeGame.start(document.getElementById('pref-select').value)">この県で開始</button>
          </div>
        </div>
      `;
      return;
    }

    const s = state;
    const r = s.region;

    let bodyHtml = '';
    if (!s.finished) {
      const stage = STAGES[s.stageIdx];
      const choices = getChoicesForStage(s.stageIdx, s);
      bodyHtml = `
        <div class="rpg-card" style="margin-bottom: 16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <span class="tag tag-gold">TURN ${s.stageIdx + 1} / ${STAGES.length}</span>
            <span class="tag tag-cyan">${stage.age}歳・${stage.era}</span>
            <span class="tag">${s.era.icon} ${s.era.name}</span>
          </div>
          ${s.lastDelta ? `<div style="font-size:0.82rem; color:var(--emerald); margin-bottom:10px; padding:6px 10px; background:rgba(52,211,153,0.1); border-radius:6px;">▶ 直前の結果：${s.lastDelta}</div>` : ''}
          <p style="margin:0 0 12px; font-size:0.98rem; font-weight:600;">${stage.prompt}</p>
          <div class="choice-list">
            ${choices.map((ch, idx) => `
              <button class="choice-btn" onclick="WorldLifeGame.choose(${idx})">
                <div>
                  <div style="font-weight:700; margin-bottom:2px;">${ch.title}</div>
                  <div style="font-size:0.8rem; color:var(--text-muted);">${ch.sub}</div>
                </div>
                <span style="color:var(--gold); font-weight:700;">▶</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    } else {
      const res = calcResult(s);
      const vsResultHtml = vsTarget
        ? `<div style="margin:10px 0; padding:10px; border-radius:8px; background:rgba(245,197,66,0.12); font-weight:700;">
             ${parseFloat(res.hensachi) >= vsTarget.hs ? `🏆 挑戦状に勝利！（+${(parseFloat(res.hensachi) - vsTarget.hs).toFixed(1)}pt差）` : `💀 挑戦状に敗北…（あと ${(vsTarget.hs - parseFloat(res.hensachi)).toFixed(1)}pt）`}
           </div>`
        : '';

      const nextQuest = s.boughtHome
        ? { id: 'mortgage', label: '🏠 住宅ローン耐久クエストで現実の金利を試算する' }
        : s.money < 2000
          ? { id: 'fixed', label: '👾 固定費討伐クエストで毎月の出血を止める' }
          : { id: 'retirement', label: '🕳️ 老後資金ダンジョンで95歳まで検証する' };

      const offer = s.money < 2000 ? window.REALITY_STATS.affiliateOffers.fp_consult : window.REALITY_STATS.affiliateOffers.nisa_account;

      bodyHtml = `
        <div class="rpg-window" style="margin-bottom: 16px; text-align:center;">
          <span class="tag tag-gold">JAPAN LIFE QUEST RESULT</span>
          <div style="font-family:var(--font-pixel); font-size:2.2rem; color:var(--gold); margin:10px 0 4px;">RANK ${res.rank} ／ 偏差値 ${res.hensachi}</div>
          <div style="font-size:1.1rem; font-weight:700; margin-bottom:8px;">${res.rareTitle}（全国上位 ${res.topPct}）</div>
          ${vsResultHtml}
          <p style="color:var(--text-secondary); margin:0 0 16px; font-size:0.92rem;">
            ${r.icon} ${r.name}（${s.family.label} / ${s.job.icon}${s.job.name}）で ${s.age}歳までサバイバル！<br>
            最終資産：<strong>${s.money.toLocaleString()}万円</strong> ／ 人生スコア：<strong>${res.total} / 100</strong>
          </p>
          <div class="hero-actions" style="justify-content:center; margin-bottom:18px;">
            <button class="btn btn-primary" onclick="WorldLifeGame.start(null)">🎲 もう一度生まれ直す</button>
            <button class="btn btn-cyan" onclick="WorldLifeGame.downloadCard()">📤 画像つきでシェア</button>
            <button class="btn btn-secondary" onclick="WorldLifeGame.shareX()">𝕏 挑戦状をポスト</button>
          </div>
          <div class="dialogue-box" style="border-color:var(--gold); position:relative; text-align:left;">
            <div style="font-size:0.82rem; color:var(--gold); font-weight:700; margin-bottom:8px;">🎯 現実世界であなたの人生を攻略する次の一手</div>
            <button class="btn btn-secondary btn-sm" style="width:100%; margin-bottom:10px;" onclick="RealityApp.navigate('${nextQuest.id}')">${nextQuest.label}</button>
            ${window.RealityApp && window.RealityApp.renderOfferCard ? window.RealityApp.renderOfferCard(offer) : `<a class="btn btn-emerald btn-sm" href="${offer.url}" target="_blank" rel="noopener noreferrer">⚔ ${offer.cta}</a>`}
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

        <div class="life-header-stats" style="margin-bottom:0;">
          <div class="stat-pill"><span class="stat-pill-label">年齢</span><span class="stat-pill-val">${s.age}歳</span></div>
          <div class="stat-pill"><span class="stat-pill-label">資産</span><span class="stat-pill-val" style="color:${s.money >= 0 ? 'var(--gold)' : 'var(--crimson)'};">${s.money.toLocaleString()}万</span></div>
          <div class="stat-pill"><span class="stat-pill-label">HP</span><span class="stat-pill-val" style="color:${s.hp > 40 ? 'var(--emerald)' : 'var(--crimson)'};">${s.hp}</span></div>
          <div class="stat-pill"><span class="stat-pill-label">メンタル</span><span class="stat-pill-val" style="color:var(--cyan);">${s.mental}</span></div>
          <div class="stat-pill"><span class="stat-pill-label">知識</span><span class="stat-pill-val">${s.intel}</span></div>
        </div>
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
    window.RealityApp.generateResultCard({
      questName: '日本47都道府県×世帯×職業 人生RPG',
      title: `RANK ${res.rank}（偏差値${res.hensachi}）｜${res.rareTitle}`,
      hp: res.total,
      icon: state.region.icon,
      shareUrl: `https://okanerpg.com/japan-life/?vs=1&pref=${encodeURIComponent(state.region.name)}&hs=${res.hensachi}&asset=${state.money}`,
      metrics: [
        { label: '出生県・職業', value: `${state.region.name} / ${state.job.name}` },
        { label: '全国順位目安', value: `上位 ${res.topPct}` },
        { label: '最終資産', value: `${state.money.toLocaleString()}万円` },
        { label: '健康 / メンタル', value: `HP ${state.hp} / 幸福 ${state.mental}` }
      ]
    });
  }

  function shareX() {
    if (!state) return;
    const res = calcResult(state);
    const comment = parseFloat(res.hensachi) >= 65
      ? '完全に勝ち組ルート引いたわ、誰かこの記録超えてみろ👇'
      : state.dead
        ? '過労でHP0になって草…みんな自分の出身県で生き残れる？👇'
        : '令和の日本サバイバルきつすぎない？あなたの県は何モード？👇';
    const vsUrl = `https://okanerpg.com/japan-life/?vs=1&pref=${encodeURIComponent(state.region.name)}&hs=${res.hensachi}&asset=${state.money}`;
    const text = `【現実直視RPG｜日本47都道府県・人生ガチャ】\n${state.region.icon}${state.region.name}×${state.job.icon}${state.job.name}で最終資産${state.money.toLocaleString()}万円！\n結果：RANK ${res.rank}（偏差値${res.hensachi} / ${res.rareTitle}）\n${comment}\n#現実直視RPG #日本人生ガチャ`;
    window.open(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(vsUrl)}`, '_blank', 'noopener,noreferrer');
  }

  return { start, startWithPreset, choose, render, downloadCard, shareX };
})();
