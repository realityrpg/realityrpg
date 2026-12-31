// 🇯🇵 日本・都道府県×世帯ガチャ 人生サバイバルRPG エンジン
window.WorldLifeGame = (() => {
  const STAGES = [
    { age: 10, era: '小学生・基礎形成期', prompt: '小学生時代。習い事・塾・スポーツなど、親の世帯年収と地域の環境が影響する。' },
    { age: 18, era: '進路・上京か地元かの分岐点', prompt: '18歳になった！大学進学・上京・地元就職のどれを選ぶ？（生涯年収と奨学金に直結）' },
    { age: 25, era: '20代・キャリア＆新NISA開始', prompt: '社会人として本格的に稼ぐフェーズ。東京転職・新NISA・安定志向のどれで攻める？' },
    { age: 35, era: '30代・マイホーム＆結婚の決断', prompt: '住宅購入・結婚・子育て・車維持費など、日本家計の最大イベントが襲来！' },
    { age: 45, era: '40代・教育費＆社会保険料の壁', prompt: '年収のピークが近づく一方、物価高（インフレ）・住宅ローン・教育費・健康リスクが重なる！' },
    { age: 58, era: '50代・老後資金ラストスパート', prompt: '退職金・iDeCo・NISAの出口戦略と、65歳以降の働き方を決める最終フェーズ。' },
    { age: 72, era: '老後サバイバル（年金＋資産）', prompt: '平均寿命84歳超の長寿国・日本。年金と築いた資産で最後まで生き抜けるか？' }
  ];

  let state = null;

  function weightedPick(list) {
    const total = list.reduce((s, x) => s + x.weight, 0);
    let r = Math.random() * total;
    for (const item of list) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return list[list.length - 1];
  }

  function start(forceTokyo = false) {
    const regions = window.REALITY_STATS.regions;
    const region = forceTokyo ? regions.find(r => r.id === 'tokyo') : weightedPick(regions);
    const family = weightedPick(window.REALITY_STATS.familyTiers);

    const baseHp = clamp(82 + family.hpBonus, 55, 100);
    const baseInt = clamp(Math.round(region.collegeRate * 0.75 + 15 + family.intBonus), 25, 100);
    const startMoney = family.startMoney;

    state = {
      region,
      family,
      movedToTokyo: region.id === 'tokyo',
      stageIdx: 0,
      age: 0,
      money: startMoney, // 万円
      hp: baseHp,
      mental: 75,
      intel: baseInt,
      income: 0, // 年収（万円）
      finished: false,
      dead: false,
      logs: [
        {
          type: 'gold',
          text: `【0歳】${region.icon} ${region.name}（${region.area}）の「${family.label}」に誕生！初期資産 ${startMoney}万円。`
        },
        {
          type: 'info',
          text: `政府統計メモ：地域平均年収 ${region.avgSalary}万円 / 物価・家賃指数 ${region.costIndex}x / 大学進学率 ${region.collegeRate}% / 車必須：${region.carRequired ? 'あり' : 'なし'}`
        }
      ]
    };

    render();
  }

  function getChoicesForStage(idx, s) {
    const r = s.region;

    switch (idx) {
      case 0: // 10歳
        return [
          {
            title: '📚 進学塾・中学受験にチャレンジ',
            sub: 'INT大幅UP / メンタル少し減少',
            run: () => {
              s.intel = clamp(s.intel + 16, 0, 100);
              s.mental = clamp(s.mental - 6, 0, 100);
              return { type: 'good', text: '受験勉強で基礎学力を鍛え上げた！（INT +16, メンタル -6）' };
            }
          },
          {
            title: '⚽ 部活・スポーツ・地元の友達と全力で遊ぶ',
            sub: 'HP・メンタル大幅UP / 体力資本を築く',
            run: () => {
              s.hp = clamp(s.hp + 12, 0, 100);
              s.mental = clamp(s.mental + 14, 0, 100);
              return { type: 'good', text: '頑丈な体と一生の地元仲間を得た！（HP +12, メンタル +14）' };
            }
          },
          {
            title: '💻 プログラミング・英語を独学で始める',
            sub: 'INT中UP / 将来のIT・リモート年収に有利',
            run: () => {
              s.intel = clamp(s.intel + 13, 0, 100);
              s.money += 15;
              return { type: 'good', text: 'デジタルスキルを早期習得！お年玉の貯金も増えた（INT +13, 資産 +15万円）' };
            }
          }
        ];

      case 1: // 18歳
        const isTokyo = r.id === 'tokyo';
        return [
          {
            title: isTokyo ? '🎓 都内の大学へ進学する（学費目安400万円）' : '🚄 東京の大学へ上京して進学する（学費＋仕送り）',
            sub: '高収入・首都圏キャリア解放 / 奨学金負担リスクあり',
            run: () => {
              const cost = s.family.id === 'wealthy' ? 50 : s.family.id === 'upper' ? 180 : 320;
              s.money -= cost;
              s.intel = clamp(s.intel + 18, 0, 100);
              s.movedToTokyo = true;
              s.income = Math.round(520 + (s.intel - 60) * 1.8);
              return { type: 'good', text: `大学卒業＆首都圏で就職！初期年収 ${s.income}万円（学費・奨学金影響 -${cost}万円）` };
            }
          },
          {
            title: '🏫 地元の国公立・短大・専門学校へ進学',
            sub: 'コスパ重視 / 奨学金を最小限に抑える',
            run: () => {
              const cost = s.family.id === 'wealthy' ? 0 : 120;
              s.money -= cost;
              s.intel = clamp(s.intel + 12, 0, 100);
              s.income = Math.round(r.avgSalary * 0.92);
              return { type: 'info', text: `地元で堅実に進学・就職！初任給ベース 年収${s.income}万円。` };
            }
          },
          {
            title: '🛠️ 高卒ですぐ就職（公務員・大手工場・現場職）',
            sub: '借金ゼロ＆4年早く稼ぐ / 資産先行ルート',
            run: () => {
              s.money += 180;
              s.income = Math.round(r.avgSalary * 0.8);
              s.hp = clamp(s.hp - 4, 0, 100);
              return { type: 'good', text: '18歳から働き始め、22歳時点で資産 +180万円を先行形成！' };
            }
          }
        ];

      case 2: // 25歳
        return [
          {
            title: '📈 新NISAで毎月5万円を全世界インデックス積立',
            sub: '20代からの複利エンジンを起動',
            run: () => {
              const gain = Math.round(s.income * 0.22 * 8 * 1.22);
              s.money += gain;
              s.income = Math.round(s.income * 1.15);
              return { type: 'good', text: `新NISAの長期積立が複利で成長！資産 +${gain}万円。` };
            }
          },
          {
            title: '🚀 IT・外資・成長企業へ転職して年収を叩き上げる',
            sub: 'INTが高いほど成功 / 大幅昇給か激務消耗か',
            run: () => {
              if (Math.random() < 0.48 + (s.intel - 55) * 0.008) {
                const bonus = Math.round(s.income * 1.8);
                s.money += bonus;
                s.income = Math.round(s.income * 1.55);
                s.hp = clamp(s.hp - 8, 0, 100);
                return { type: 'gold', text: `転職大成功！年収が ${s.income}万円へ跳ね上がり、資産 +${bonus}万円！` };
              } else {
                s.hp = clamp(s.hp - 12, 0, 100);
                s.mental = clamp(s.mental - 10, 0, 100);
                s.money += Math.round(s.income * 0.35);
                return { type: 'bad', text: '激務の職場に当たってしまい消耗…。HP・メンタルにダメージ。' };
              }
            }
          },
          {
            title: '🏡 フルリモート×地方移住（または実家）で固定費圧縮',
            sub: '家賃を極限まで下げて貯蓄＆メンタル回復',
            run: () => {
              const gain = Math.round(s.income * 0.3 * 7);
              s.money += gain;
              s.hp = clamp(s.hp + 8, 0, 100);
              s.mental = clamp(s.mental + 12, 0, 100);
              return { type: 'good', text: `低コスト生活で心身も資産も充実！（資産 +${gain}万円）` };
            }
          }
        ];

      case 3: // 35歳
        const homeCost = s.movedToTokyo ? 450 : Math.round(250 * r.costIndex);
        return [
          {
            title: `🏠 住宅ローンでマイホーム購入＆結婚（頭金等 -${homeCost}万円）`,
            sub: 'メンタル大幅UP / 金利上昇＆教育費の試練が始まる',
            run: () => {
              s.money -= homeCost;
              s.money += Math.round(s.income * 0.16 * 10);
              s.mental = clamp(s.mental + 18, 0, 100);
              return { type: 'info', text: `マイホームと家族を手に入れた！初期出費は重いが幸福度が大きく上昇。` };
            }
          },
          {
            title: '💰 賃貸＆格安SIM＆車なしで資産形成に全振り',
            sub: '固定費モンスター完全討伐 / 資産大幅UP',
            run: () => {
              const gain = Math.round(s.income * 0.34 * 10 * 1.18);
              s.money += gain;
              s.mental = clamp(s.mental - 3, 0, 100);
              return { type: 'good', text: `徹底した固定費最適化＋新NISAで30代の資産が +${gain}万円増加！` };
            }
          },
          {
            title: '💼 副業・資格（FP/IT/宅建等）で収入の柱を増やす',
            sub: '年収ベースを引き上げつつ手堅く貯蓄',
            run: () => {
              s.income = Math.round(s.income * 1.25);
              s.intel = clamp(s.intel + 8, 0, 100);
              s.money += Math.round(s.income * 0.22 * 8);
              return { type: 'gold', text: `本業＋副業の二刀流が完成！年収 ${s.income}万円へ到達。` };
            }
          }
        ];

      case 4: // 45歳
        return [
          {
            title: '🛡️ 保険・住宅ローン借り換え・固定費を総点検',
            sub: 'インフレ＆社会保険料増のダメージを最小化',
            run: () => {
              const saved = Math.round(s.income * 0.24 * 10);
              s.money += saved;
              s.mental = clamp(s.mental + 6, 0, 100);
              return { type: 'good', text: `家計防衛術が発動！インフレの波をしのぎ資産 +${saved}万円。` };
            }
          },
          {
            title: '🔥 管理職・残業で収入のピークを取りにいく',
            sub: '資産大幅UP / HPに強い負荷（過労リスク）',
            run: () => {
              const gain = Math.round(s.income * 0.35 * 10);
              s.money += gain;
              s.hp = clamp(s.hp - 16, 0, 100);
              s.mental = clamp(s.mental - 8, 0, 100);
              return { type: 'info', text: `40代を全力疾走して資産 +${gain}万円！ただし疲労が蓄積（HP -16）。` };
            }
          },
          {
            title: '🏥 人間ドック・筋トレ・睡眠に投資する',
            sub: 'HP大幅回復 / 50代以降の医療費リスク回避',
            run: () => {
              s.money += Math.round(s.income * 0.18 * 10) - 80;
              s.hp = clamp(s.hp + 16, 0, 100);
              return { type: 'good', text: '健康資本を守り抜いた！50代以降も元気に働ける体に。' };
            }
          }
        ];

      case 5: // 58歳
        return [
          {
            title: '⚖️ 退職金＋NISAを安全資産と株式に分散（出口戦略）',
            sub: '暴落耐性UP / 盤石な状態で65歳へ',
            run: () => {
              const growth = Math.round(Math.max(0, s.money) * 0.2 + s.income * 0.2 * 7 + 800);
              s.money += growth;
              s.mental = clamp(s.mental + 10, 0, 100);
              return { type: 'good', text: `退職金と堅実運用で資産 +${growth}万円！老後の土台が完成。` };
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
              return { type: 'gold', text: `社会との接点と年金増額を確保！（資産 +${extra}万円）` };
            }
          },
          {
            title: '🎲 退職金で高リスクな集中投資に一発勝負',
            sub: '成功で資産1.5倍 / 失敗で老後破綻リスク',
            run: () => {
              if (Math.random() < 0.4) {
                const win = Math.round(Math.max(300, s.money * 0.45));
                s.money += win;
                return { type: 'gold', text: `相場が味方し資産が +${win}万円に急増！` };
              } else {
                const loss = Math.round(Math.max(250, s.money * 0.4));
                s.money -= loss;
                s.mental = clamp(s.mental - 18, 0, 100);
                return { type: 'bad', text: `退職金投資で大失敗（-${loss}万円）…。老後直前の大ダメージ！` };
              }
            }
          }
        ];

      default: // 72歳
        return [
          {
            title: '♨️ 築いた資産で日本全国温泉めぐり＆趣味を満喫',
            sub: 'メンタル最高潮 / お金を思い出に変える',
            run: () => {
              s.money -= 350;
              s.mental = clamp(s.mental + 20, 0, 100);
              return { type: 'gold', text: '「お金は使ってこそ価値がある」を実践！最高のセカンドライフを満喫（-350万円）' };
            }
          },
          {
            title: '🏡 医療・介護の備えを万全にして90歳超えに備える',
            sub: '長寿リスクに完全対応',
            run: () => {
              s.hp = clamp(s.hp + 8, 0, 100);
              s.mental = clamp(s.mental + 10, 0, 100);
              return { type: 'good', text: '高額療養費制度と貯蓄のハイブリッドで、盤石な長寿ルートを完走！' };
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
    state.logs.unshift({ type: res.type, text: `【${stage.age}歳・${stage.era}】${res.text}` });

    // 日本ならではのランダム家計イベント（車必須エリアの維持費・インフレ等）
    if (state.region.carRequired && !state.movedToTokyo && (state.stageIdx === 2 || state.stageIdx === 4)) {
      state.money -= 120;
      state.logs.unshift({ type: 'bad', text: '🚗 地域イベント：地方の車必須エリアのため、買い替え＆車検維持費で -120万円！' });
    }

    if (state.hp <= 0) {
      state.dead = true;
      state.finished = true;
      state.logs.unshift({ type: 'bad', text: `💀 ${state.age}歳でHPが尽きてしまった…。` });
      if (window.RealityApp) window.RealityApp.markQuestCleared('world-life');
    } else if (state.stageIdx >= STAGES.length - 1) {
      state.age = Math.round(state.region.lifeExpectancy);
      state.finished = true;
      state.logs.unshift({ type: 'gold', text: `🏆 ${state.age}歳で日本サバイバル完走！最終リザルトを確認しよう。` });
      if (window.RealityApp) window.RealityApp.markQuestCleared('world-life');
    } else {
      state.stageIdx++;
    }

    render();
  }

  function calcResult(s) {
    const moneyScore = Math.min(45, Math.max(0, Math.round((s.money / 2500) * 35)));
    const hpScore = Math.round(s.hp * 0.25);
    const mentalScore = Math.round(s.mental * 0.25);
    const intScore = Math.round(s.intel * 0.15);
    const total = s.dead ? Math.min(45, moneyScore + mentalScore) : Math.min(100, moneyScore + hpScore + mentalScore + intScore);

    let rank = 'C', title = '令和の日本を生き抜いた旅人';
    if (s.dead) { rank = 'D'; title = '過労で倒れた挑戦者'; }
    else if (total >= 88) { rank = 'SSS'; title = '日本政府統計を超越した資産賢者'; }
    else if (total >= 75) { rank = 'S'; title = '自由と資産を掴んだ令和の勇者'; }
    else if (total >= 60) { rank = 'A'; title = '堅実に日本を攻略した冒険者'; }
    else if (total >= 45) { rank = 'B'; title = '物価高と増税を耐え抜いた市民'; }
    return { total, rank, title };
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function render() {
    const root = document.getElementById('world-life-root');
    if (!root) return;

    if (!state) {
      root.innerHTML = `
        <div class="rpg-window" style="text-align:center; padding: 38px 24px;">
          <div style="font-size: 3.4rem; margin-bottom: 10px;">🇯🇵</div>
          <h2 class="pixel-title" style="font-size: 1.6rem; margin: 0 0 12px; color: var(--gold);">日本・都道府県×世帯ガチャ 人生サバイバルRPG</h2>
          <p style="max-width: 650px; margin: 0 auto 24px; color: var(--text-secondary);">
            厚労省「賃金構造基本統計調査」・総務省「家計調査」・国民生活基礎調査のデータをもとに、日本のどこかの地域と世帯年収ランクに誕生。<br>
            0歳から老後まで、上京・新NISA・マイホーム・車維持費・教育費のリアルをコマンド選択で生き抜こう！
          </p>
          <div class="hero-actions" style="justify-content:center;">
            <button class="btn btn-primary" onclick="WorldLifeGame.start(false)">🎲 日本のどこかに生まれる（ランダム）</button>
            <button class="btn btn-secondary" onclick="WorldLifeGame.start(true)">🗼 東京23区でスタートする</button>
          </div>
          <div class="stat-source-box" style="max-width: 680px; margin: 24px auto 0; text-align: left;">
            <strong>参照政府統計：</strong>厚生労働省「賃金構造基本統計調査」「国民生活基礎調査」「簡易生命表」、総務省「家計調査」、文部科学省「学校基本調査」。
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
        <div class="rpg-card" style="margin-bottom: 18px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <span class="tag tag-gold">TURN ${s.stageIdx + 1} / ${STAGES.length}</span>
            <span class="tag tag-cyan">${stage.age}歳・${stage.era}</span>
          </div>
          <p style="margin:0 0 12px; font-size:1rem; font-weight:600;">${stage.prompt}</p>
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
      bodyHtml = `
        <div class="rpg-window" style="margin-bottom: 18px; text-align:center;">
          <span class="tag tag-gold">JAPAN LIFE QUEST RESULT</span>
          <div style="font-family:var(--font-pixel); font-size:2.4rem; color:var(--gold); margin:10px 0 4px;">RANK ${res.rank}</div>
          <div style="font-size:1.2rem; font-weight:700; margin-bottom:8px;">称号：${res.title}</div>
          <p style="color:var(--text-secondary); margin:0 0 16px;">
            ${r.icon} ${r.name}（${s.family.label}）に生まれ、${s.age}歳まで生き抜いた！<br>
            最終資産：<strong>${s.money.toLocaleString()}万円</strong> ／ 人生スコア：<strong>${res.total} / 100</strong>
          </p>
          <div class="hero-actions" style="justify-content:center;">
            <button class="btn btn-primary" onclick="WorldLifeGame.start(false)">🎲 もう一度、日本で生まれ直す</button>
            <button class="btn btn-cyan" onclick="WorldLifeGame.downloadCard()">🖼️ 結果カード(PNG)を保存</button>
            <button class="btn btn-secondary" onclick="WorldLifeGame.shareX()">𝕏 結果をシェア</button>
          </div>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="rpg-card" style="margin-bottom: 16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:2rem;">${r.icon}</span>
            <div>
              <div style="font-weight:700; font-size:1.1rem;">${r.name} <span class="tag ${s.family.badge}" style="margin-left:6px;">${s.family.label}</span></div>
              <div style="font-size:0.8rem; color:var(--text-muted);">${r.rarity} ／ 地域平均年収 ${r.avgSalary}万円</div>
            </div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="WorldLifeGame.start(false)">↻ 生まれ直す</button>
        </div>

        <div class="life-header-stats">
          <div class="stat-pill"><span class="stat-pill-label">年齢</span><span class="stat-pill-val">${s.age}歳</span></div>
          <div class="stat-pill"><span class="stat-pill-label">資産</span><span class="stat-pill-val" style="color:${s.money >= 0 ? 'var(--gold)' : 'var(--crimson)'};">${s.money.toLocaleString()}万</span></div>
          <div class="stat-pill"><span class="stat-pill-label">HP(健康)</span><span class="stat-pill-val" style="color:${s.hp > 40 ? 'var(--emerald)' : 'var(--crimson)'};">${s.hp}</span></div>
          <div class="stat-pill"><span class="stat-pill-label">メンタル</span><span class="stat-pill-val" style="color:var(--cyan);">${s.mental}</span></div>
          <div class="stat-pill"><span class="stat-pill-label">知識(INT)</span><span class="stat-pill-val">${s.intel}</span></div>
        </div>

        <p style="margin:0; font-size:0.85rem; color:var(--text-secondary);">${r.desc}</p>
      </div>

      ${bodyHtml}

      <div class="rpg-card">
        <div style="font-weight:700; font-size:0.9rem; margin-bottom:10px; color:var(--cyan);">📜 人生ログ</div>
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
      questName: '日本・都道府県×世帯ガチャ 人生RPG',
      title: `RANK ${res.rank}｜${res.title}`,
      hp: res.total,
      metrics: [
        { label: '出生地域・世帯', value: `${state.region.name}` },
        { label: '到達年齢', value: `${state.age}歳` },
        { label: '最終資産', value: `${state.money.toLocaleString()}万円` },
        { label: '健康 / メンタル', value: `HP ${state.hp} / 幸福 ${state.mental}` }
      ]
    });
  }

  function shareX() {
    if (!state) return;
    const res = calcResult(state);
    const text = `【現実直視RPG｜日本・人生サバイバル】\n${state.region.icon}${state.region.name}（${state.family.label}）に生まれ、${state.age}歳で最終資産${state.money.toLocaleString()}万円！\n結果：RANK ${res.rank}「${res.title}」\n#現実直視RPG #日本人生ガチャ`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent('https://realityrpg.pages.dev/')}`, '_blank');
  }

  return { start, choose, render, downloadCard, shareX };
})();
