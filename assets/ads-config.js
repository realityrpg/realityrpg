// =========================================================================
// 💰 現実直視RPG 広告・アフィリエイト一元管理ファイル
// =========================================================================
// 【使い方】
// 1. A8.net      : 各案件の url と impPixel（1x1計測タグのsrc）を差し替え
// 2. Google AdSense : clientId と各 slots のIDを入力（独自ドメイン取得後）
// 3. Amazonアソシエイト : associateTag（例: realityrpg-22）を入力
// 4. お問い合わせ先 : contact.email または contact.formUrl を入力
// =========================================================================

window.REALITY_ADS_CONFIG = {
  // -----------------------------------------------------------------------
  // 1位（メイン収益）：A8.net アフィリエイト設定
  // ※ A8.net管理画面で取得したリンクURLと、1×1計測画像(img src)を貼り付けてください。
  //   url が空文字の場合は stats-data.js のデフォルトURLが使われます。
  // -----------------------------------------------------------------------
  a8Offers: {
    mortgage_refinance: {
      // 推奨案件例：モゲチェック（住宅ローン借り換え診断）など ※url設定で自動的にPR表記＆sponsored有効化
      url: '',       // 例: 'https://px.a8.net/svt/ejp?a8mat=XXXXXXXX'
      impPixel: ''   // 例: 'https://www10.a8.net/0.gif?a8mat=XXXXXXXX'
    },
    fp_consult: {
      // バリューコマース みんなの生命保険アドバイザー（提携完了）
      url: 'https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=3796464&pid=892796149',
      impPixel: 'https://ad.jp.ap.valuecommerce.com/servlet/gifbanner?sid=3796464&pid=892796149',
      serviceName: 'みんなの生命保険アドバイザー',
      badge: '何度でも相談無料',
      equipName: '🧙 ギルドの賢者（無料FP・保険見直し相談）',
      cta: 'みんなの生命保険アドバイザーで無料相談する',
      desc: '保険料の見直し・老後資金・教育費の悩みをプロのFPに無料で相談。無理な勧誘を防ぐストップコール制度あり。',
      benefits: ['何度相談しても完全無料', 'オンライン・対面どちらもOK', 'しつこい勧誘を防ぐ安心制度あり']
    },
    nisa_account: {
      // 推奨案件例：SBI証券、松井証券、マネックス証券、DMM株 など
      url: '',
      impPixel: ''
    },
    career_change: {
      // バリューコマース ユメキャリ転職エージェント（提携完了）。※ミイダス等へ差し替え時は文言も変更してください
      url: 'https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=3796464&pid=892796151',
      impPixel: 'https://ad.jp.ap.valuecommerce.com/servlet/gifbanner?sid=3796464&pid=892796151',
      serviceName: 'ユメキャリ転職エージェント',
      badge: '20代・未経験歓迎',
      equipName: '🚀 キャリアアップの翼（無料転職相談）',
      cta: 'ユメキャリ転職エージェントで無料相談する',
      desc: 'インフレに負けない収入アップを狙うなら環境を変えるのが最短ルート。20代・未経験からの正社員・年収アップを専任アドバイザーが無料サポート。',
      benefits: ['完全無料でキャリア相談・求人紹介', '20代・未経験からの年収アップに強い', '履歴書・面接対策までマンツーマン支援']
    },
    cheap_sim: {
      // A8.net 即モバ（提携完了）。※楽天モバイル・LINEMO・IIJmio等の王道格安SIM承認後に差し替え推奨
      url: 'https://px.a8.net/svt/ejp?a8mat=4GT7ZQ+7JHPEI+5XO8+5ZMCI',
      impPixel: 'https://www10.a8.net/0.gif?a8mat=4GT7ZQ+7JHPEI+5XO8+5ZMCI',
      serviceName: '即モバ（格安スマホ契約）',
      badge: '審査不安でもOK',
      equipName: '📱 格安スマホの衣（通信見直し）',
      cta: '即モバの料金プラン・詳細を見る',
      desc: '大手キャリアの契約や審査に不安がある方でも申し込みやすい格安SIMサービス。通信費の見直しやサブ回線の確保に。',
      benefits: ['最短即日発送でスピード開通', 'クレカなし・口座振替にも対応', 'まずは月額プランと条件を公式で確認']
    },
    furusato: {
      // 推奨案件例：ふるなび、さとふる、ふるさとチョイス など
      url: '',
      impPixel: ''
    }
  },

  // -----------------------------------------------------------------------
  // 2位（PV収益）：Google AdSense 設定
  // ※ 独自ドメインでAdSense審査通過後、ca-pub-〜 とスロットIDを入力してください。
  //   clientId を入力すると自動でAdSenseスクリプトが読み込まれます。
  // -----------------------------------------------------------------------
  adsense: {
    clientId: 'ca-pub-5606649479155485', // 例: 'ca-pub-1234567890123456'
    slots: {
      homeBottom: '',   // ホーム画面・クエスト一覧の下
      shopBottom: '',   // 武器屋の下
      codexBottom: ''   // 統計図鑑の下
    },
    // true にすると、ID未設定時でも広告枠の配置イメージ（開発用プレースホルダー）を表示します
    showDevPlaceholder: false
  },

  // -----------------------------------------------------------------------
  // 3位（サブ収益）：Amazonアソシエイト設定（攻略本＆節約グッズ）
  // ※ associateTag にご自身のトラッキングID（例: realityrpg-22）を入れるだけで
  //   全商品のリンクに自動でアフィリエイトタグが付与されます。
  //   個別リンク（amzn.to/...等）を使いたい場合は各商品の customUrl に貼ってください。
  // -----------------------------------------------------------------------
  amazon: {
    associateTag: '', // 例: 'realityrpg-22'
    books: [
      {
        id: 'book-money-univ',
        badge: '総合攻略本',
        title: '改訂版 本当の自由を手に入れる お金の大学',
        author: '両＠リベ大学長',
        desc: '貯める・稼ぐ・増やす・守る・使うの5大スキルを完全網羅。固定費討伐から新NISAまで最初の一冊に最適。',
        query: '本当の自由を手に入れる お金の大学 改訂版',
        asin: '',       // ASINを入れると商品ページ直リンクになります（空ならAmazon検索リンク）
        customUrl: ''   // amzn.to等の短縮リンクを直接貼る場合はこちら
      },
      {
        id: 'book-hottarakashi',
        badge: '新NISA必携',
        title: '全面改訂 第3版 ほったらかし投資術',
        author: '山崎 元・水瀬 ケンイチ',
        desc: '全世界株式インデックス投資のバイブル。インフレ魔王に勝つための最も再現性が高い資産防衛マニュアル。',
        query: 'ほったらかし投資術 第3版',
        asin: '',
        customUrl: ''
      },
      {
        id: 'book-die-with-zero',
        badge: '人生設計の名著',
        title: 'DIE WITH ZERO 人生が豊かになりすぎる究極のルール',
        author: 'ビル・パーキンス',
        desc: '「老後資金を貯めすぎて死ぬ」バグを防ぐ一冊。お金を経験に変えるタイミングを科学的に解説。',
        query: 'DIE WITH ZERO ビル・パーキンス',
        asin: '',
        customUrl: ''
      }
    ],
    goods: [
      {
        id: 'goods-showerhead',
        badge: '水道・ガス代カット',
        title: '🚿 節水シャワーヘッド（最大50%節水モデル）',
        desc: '取り替えるだけで毎月の水道代・ガス代を自動軽減。数年単位で数万円の固定費ダメージを削る定番装備。',
        query: '節水 シャワーヘッド ランキング',
        asin: '',
        customUrl: ''
      },
      {
        id: 'goods-smartplug',
        badge: '電気代・待機電力対策',
        title: '🔌 電力計測つきスマートプラグ',
        desc: '家電の消費電力をスマホで可視化し、消し忘れや待機電力を自動でカットする電気代討伐ガジェット。',
        query: 'スマートプラグ 電力計測 SwitchBot Tapo',
        asin: '',
        customUrl: ''
      },
      {
        id: 'goods-emergency-food',
        badge: 'インフレ・防災備蓄',
        title: '📦 長期保存できるローリングストック備蓄食・飲料水',
        desc: '物価高騰と災害リスクに同時対策。Amazon定期おトク便やセール時にまとめ買いして食費を防衛。',
        query: '防災 非常食 セット 長期保存 水',
        asin: '',
        customUrl: ''
      }
    ]
  },

  // -----------------------------------------------------------------------
  // 📊 アクセス解析・行動計測設定（GA4 / Microsoft Clarity）
  // ※ ga4MeasurementId に 'G-XXXXXXXXXX' を入力するだけで、
  //   PV・ガチャ・診断完了・シェア・アフィリエイトクリック(案件別)を自動計測します。
  // -----------------------------------------------------------------------
  analytics: {
    ga4MeasurementId: '',   // 例: 'G-XXXXXXXXXX'
    clarityProjectId: '',   // 任意: Microsoft Clarity のプロジェクトID
    debugLog: false
  },

  // -----------------------------------------------------------------------
  // 運営者情報・お問い合わせ先（AdSense審査対策ページに表示）
  // -----------------------------------------------------------------------
  siteInfo: {
    siteName: '現実直視RPG',
    operatorName: '現実直視RPG 運営事務局',
    contactEmail: '',    // 例: 'contact@example.com'
    contactFormUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSdF7BLHEbeEM3_n72hwdx_g8uHRDB4mzcT9I2f7Gpu80Qld1A/viewform'   // Googleフォーム等のURLがあれば設定
  }
};
