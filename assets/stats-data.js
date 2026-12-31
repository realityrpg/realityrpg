// 日本政府統計データ定義（現実直視RPG v2.0）
window.REALITY_STATS = {
  // 厚労省「賃金構造基本統計調査」・総務省「家計調査」・文科省「学校基本調査」に基づく日本の地域データ
  regions: [
    {
      id: 'tokyo',
      name: '東京都（23区）',
      icon: '🗼',
      area: '関東・首都圏',
      weight: 16,
      avgSalary: 615, // 万円（厚労省 賃金構造基本統計調査ベース概算）
      costIndex: 1.38, // 家賃・物価・住宅価格の高さ
      carRequired: false,
      collegeRate: 74, // 文科省 学校基本調査
      lifeExpectancy: 84.8,
      rarity: 'UR（高収入・超高物価）',
      desc: '年収とキャリア機会は全国トップクラス。だが家賃・住宅価格・私立中学受験など「固定費の魔物」が最強クラスのハイリスク都市。'
    },
    {
      id: 'kanagawa',
      name: '神奈川県（横浜・川崎）',
      icon: '⚓',
      area: '関東・首都圏',
      weight: 11,
      avgSalary: 545,
      costIndex: 1.18,
      carRequired: false,
      collegeRate: 67,
      lifeExpectancy: 84.9,
      rarity: 'SSR（東京通勤・バランス型）',
      desc: '東京へのアクセスと住環境のバランスが優秀。ただし通勤時間という名のHP消費と、人気エリアの住宅高騰が課題。'
    },
    {
      id: 'osaka',
      name: '大阪府',
      icon: '🏯',
      area: '関西圏',
      weight: 11,
      avgSalary: 515,
      costIndex: 1.05,
      carRequired: false,
      collegeRate: 64,
      lifeExpectancy: 84.1,
      rarity: 'SR（商人の街・コスパ良好）',
      desc: '西日本最大の経済圏。東京より家賃・物価が抑えめながら求人が豊富で、コスパよく資産形成しやすい。'
    },
    {
      id: 'aichi',
      name: '愛知県（名古屋圏）',
      icon: '🏭',
      area: '中部圏',
      weight: 10,
      avgSalary: 535,
      costIndex: 0.98,
      carRequired: true,
      collegeRate: 61,
      lifeExpectancy: 84.6,
      rarity: 'SSR（最強の貯蓄エリア）',
      desc: '製造業を中心に賃金水準が高く、住宅費も東京より大幅に安い。自動車維持費はかかるが、実は全国屈指の資産形成向きエリア。'
    },
    {
      id: 'fukuoka',
      name: '福岡県',
      icon: '🍜',
      area: '九州',
      weight: 9,
      avgSalary: 465,
      costIndex: 0.92,
      carRequired: false,
      collegeRate: 57,
      lifeExpectancy: 84.4,
      rarity: 'SR（成長都市・移住人気No.1）',
      desc: 'コンパクトシティで食と住環境が抜群。若年人口が増えており、リモートワーク×低物価のコンボが決まると最強。'
    },
    {
      id: 'hokkaido',
      name: '北海道（札幌圏）',
      icon: '❄️',
      area: '北海道',
      weight: 8,
      avgSalary: 435,
      costIndex: 0.88,
      carRequired: true,
      collegeRate: 51,
      lifeExpectancy: 84.0,
      rarity: 'R（広大な大地・冬光熱費ボス）',
      desc: '家賃が安く自然豊かだが、冬の暖房費・除雪・スタッドレスタイヤなど「冬季固定費」が毎年確実にHPを削る。'
    },
    {
      id: 'miyagi',
      name: '宮城県（仙台圏）',
      icon: '🌲',
      area: '東北',
      weight: 7,
      avgSalary: 455,
      costIndex: 0.90,
      carRequired: true,
      collegeRate: 52,
      lifeExpectancy: 84.3,
      rarity: 'R（杜の都・堅実エリア）',
      desc: '東北の拠点都市。東京へ新幹線で1時間半とアクセスも良く、都会と地方のいいとこ取りがしやすい。'
    },
    {
      id: 'okinawa',
      name: '沖縄県',
      icon: '🌺',
      area: '九州・沖縄',
      weight: 7,
      avgSalary: 385,
      costIndex: 0.86,
      carRequired: true,
      collegeRate: 44,
      lifeExpectancy: 84.2,
      rarity: 'R（癒やしと低賃金のジレンマ）',
      desc: '温暖な気候と地域のつながりでメンタル回復力が高い。一方、平均賃金は全国下位水準のため、IT・リモート等で稼ぐ戦略がカギ。'
    },
    {
      id: 'rural',
      name: '地方・人口減少エリア',
      icon: '🌾',
      area: '全国地方圏',
      weight: 21,
      avgSalary: 410,
      costIndex: 0.78,
      carRequired: true,
      collegeRate: 47,
      lifeExpectancy: 84.1,
      rarity: 'HARD（車必須・上京分岐あり）',
      desc: '住居費は圧倒的に安いが、1人1台の自動車維持費と地元求人の少なさが壁。18歳での「上京」か「地元で公務員・リモート」かが運命を分ける。'
    }
  ],

  // 厚労省「国民生活基礎調査」の所得分布を簡略モデル化
  familyTiers: [
    { id: 'wealthy', label: '富裕世帯（世帯年収1,200万〜）', weight: 10, startMoney: 250, intBonus: 14, hpBonus: 8, badge: 'tag-gold' },
    { id: 'upper', label: 'ゆとり世帯（世帯年収800〜1,199万）', weight: 22, startMoney: 100, intBonus: 7, hpBonus: 4, badge: 'tag-cyan' },
    { id: 'middle', label: '平均的世帯（世帯年収450〜799万）', weight: 43, startMoney: 30, intBonus: 0, hpBonus: 0, badge: 'tag-emerald' },
    { id: 'hard', label: 'やりくり世帯（世帯年収〜449万）', weight: 25, startMoney: 0, intBonus: -4, hpBonus: -4, badge: 'tag-crimson' }
  ],

  // 今日の現実イベントガチャ（統計・リアル家計ベース）
  dailyEvents: [
    { icon: '🌡️', title: '猛暑日にエアコンが故障', impact: '-12万円', type: 'bad', detail: '真夏の38℃。命には代えられず即日買い替え。家電の寿命は平均10年（内閣府 消費動向調査）。' },
    { icon: '🦷', title: '奥歯のセラミック治療', impact: '-9万円', type: 'bad', detail: '保険適用外の治療を選択。定期検診をサボったツケが回ってきた。' },
    { icon: '📈', title: '新NISAの積立が好調', impact: '+18万円', type: 'good', detail: '全世界株式インデックスが上昇。長期・積立・分散の魔法が発動した！' },
    { icon: '🧾', title: 'ふるさと納税の返礼品が到着', impact: '+3万円相当', type: 'good', detail: '実質2,000円負担でお米と日用品を大量確保。食費ダメージを軽減！' },
    { icon: '🚗', title: '車検＋タイヤ交換のダブルパンチ', impact: '-16万円', type: 'bad', detail: '2年に一度の固定費ボスが襲来。自動車維持費は平均月3万円超。' },
    { icon: '💼', title: 'スキルアップで昇給・資格手当', impact: '年収+24万円', type: 'good', detail: 'FP・IT系資格の取得が評価された。人的資本への投資は裏切らない。' },
    { icon: '📱', title: '格安SIM＆サブスク見直し成功', impact: '年間+9.6万円', type: 'good', detail: '使っていない動画・ジムを解約。固定費モンスターに大ダメージ！' },
    { icon: '💒', title: '同僚・友人の結婚式ラッシュ', impact: '-9万円', type: 'bad', detail: 'ご祝儀3万円×3回。おめでたいが財布のHPがゴリゴリ削られる。' },
    { icon: '⚡', title: '電気代・食料品の値上げ波', impact: '年間-7万円', type: 'bad', detail: '消費者物価指数（CPI）上昇の影響。同じ生活をしているのに現金が減る。' },
    { icon: '🏥', title: '高額療養費制度に救われる', impact: '負担軽減', type: 'good', detail: '急な入院で医療費80万円かかったが、公的保険の上限で約9万円に圧縮！' }
  ],

  // 公的統計データ図鑑（出典一覧）
  codex: [
    {
      category: '所得・賃金',
      title: '日本の平均給与は478万円（正社員545万円）',
      source: '国税庁「令和6年分 民間給与実態統計調査」',
      summary: '1年を通じて勤務した給与所得者の平均給与は478万円。中央値は約400〜420万円付近に分布しており、平均値より低い層が多いのが現実。'
    },
    {
      category: '地域格差・賃金',
      title: '都道府県別の平均賃金は東京と地方で約1.5倍の差',
      source: '厚生労働省「賃金構造基本統計調査」',
      summary: '東京都の賃金水準は全国トップだが、家賃・住宅費も圧倒的に高い。愛知・大阪・福岡など「賃金と物価のバランス」で手残り資産は大きく変わる。'
    },
    {
      category: '家計・固定費',
      title: '二人以上世帯の消費支出は月300,243円・通信費は11,780円',
      source: '総務省統計局「家計調査（2024年）」',
      summary: '携帯電話通信料だけで月約9,182円。格安SIMへの乗り換えやサブスク整理だけで年間6〜12万円の差がつく。'
    },
    {
      category: '住宅ローン',
      title: '土地付注文住宅の借入平均は4,251万円・年収倍率7.5倍',
      source: '住宅金融支援機構「2024年度 フラット35利用者調査」',
      summary: '利用者の平均世帯年収は669万円。変動金利が+1.0%〜+1.5%上昇すると、3,500万円・30年ローンで総返済額は580万〜900万円増加する。'
    },
    {
      category: '老後・年金',
      title: '65歳以上夫婦無職世帯は毎月34,058円の赤字',
      source: '総務省統計局「家計調査（2024年）」',
      summary: '可処分所得約22.2万円に対し消費支出は約25.6万円。30年間（95歳まで）で単純計算約1,226万円＋医療・介護予備費が必要になる。'
    },
    {
      category: '教育・子育て',
      title: '幼稚園〜大学までオール公立で約800万円、オール私立で約2,300万円',
      source: '文部科学省「子供の学習費調査」／日本政策金融公庫「教育費負担の実態調査」',
      summary: '進路選択（公立・私立・理系・一人暮らし）によって子ども1人あたりの教育費は1,500万円以上変動する。'
    }
  ]
};
