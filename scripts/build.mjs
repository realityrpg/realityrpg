#!/usr/bin/env node
// =========================================================================
// 🛠️ 現実直視RPG 静的サイト生成＆プログラムSEOビルドスクリプト (依存ゼロ)
// 使い方: node scripts/build.mjs
// 生成物:
//   - ルート (index.html)
//   - 既存7クエストページ (/japan-life/, /tax/, /mortgage/, /income/, /fixed/, /retirement/, /education/)
//   - 年収別・手取りSEOページ 16ページ (/tax/200man/ 〜 /tax/1500man/)
//   - 47都道府県別・人生攻略SEOページ 47ページ (/japan-life/hokkaido/ 〜 /japan-life/okinawa/)
//   - sitemap.xml (全71URL自動生成)
// =========================================================================

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://okanerpg.com';
const ASSET_VERSION = '16';
const LASTMOD = new Date().toISOString().slice(0, 10);

const template = fs.readFileSync(path.join(ROOT, 'src/template.html'), 'utf8');
const basePages = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/base-pages.json'), 'utf8'));

// Load REALITY_STATS from assets/stats-data.js safely via vm
const statsCode = fs.readFileSync(path.join(ROOT, 'assets/stats-data.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(statsCode, sandbox);
const STATS = sandbox.window.REALITY_STATS;

const PREF_SLUGS = {
  '北海道': 'hokkaido', '青森県': 'aomori', '岩手県': 'iwate', '宮城県': 'miyagi',
  '秋田県': 'akita', '山形県': 'yamagata', '福島県': 'fukushima', '茨城県': 'ibaraki',
  '栃木県': 'tochigi', '群馬県': 'gunma', '埼玉県': 'saitama', '千葉県': 'chiba',
  '東京都': 'tokyo', '神奈川県': 'kanagawa', '新潟県': 'niigata', '富山県': 'toyama',
  '石川県': 'ishikawa', '福井県': 'fukui', '山梨県': 'yamanashi', '長野県': 'nagano',
  '岐阜県': 'gifu', '静岡県': 'shizuoka', '愛知県': 'aichi', '三重県': 'mie',
  '滋賀県': 'shiga', '京都府': 'kyoto', '大阪府': 'osaka', '兵庫県': 'hyogo',
  '奈良県': 'nara', '和歌山県': 'wakayama', '鳥取県': 'tottori', '島根県': 'shimane',
  '岡山県': 'okayama', '広島県': 'hiroshima', '山口県': 'yamaguchi', '徳島県': 'tokushima',
  '香川県': 'kagawa', '愛媛県': 'ehime', '高知県': 'kochi', '福岡県': 'fukuoka',
  '佐賀県': 'saga', '長崎県': 'nagasaki', '熊本県': 'kumamoto', '大分県': 'oita',
  '宮崎県': 'miyazaki', '鹿児島県': 'kagoshima', '沖縄県': 'okinawa'
};

const TAX_TIERS = [200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 800, 900, 1000, 1200, 1500];
const FURUSATO_TIERS = [300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500];
const MORTGAGE_TIERS = [2000, 2500, 3000, 3500, 4000, 4500, 5000, 6000, 7000, 8000];

const WEBSITE_LD_SNIPPET = `  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "現実直視RPG",
    "alternateName": ["お金RPG", "okanerpg"],
    "url": "https://okanerpg.com/"
  }
  </script>`;

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function calcSalaryDeductionStatic(gross) {
  if (gross <= 190) return 65;
  if (gross <= 360) return gross * 0.3 + 8;
  if (gross <= 660) return gross * 0.2 + 44;
  if (gross <= 850) return gross * 0.1 + 110;
  return 195;
}

function calcIncomeBasicDeductionStatic(totalIncome) {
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

function calcResidentBasicDeductionStatic(totalIncome) {
  if (totalIncome <= 2400) return 43;
  if (totalIncome <= 2450) return 29;
  if (totalIncome <= 2500) return 15;
  return 0;
}

function calcTaxStatic(gross) {
  const shaho = Math.min(180, Math.round(gross * 0.148));
  const salaryDed = calcSalaryDeductionStatic(gross);
  const totalIncome = Math.max(0, gross - salaryDed);
  const basicInc = calcIncomeBasicDeductionStatic(totalIncome);
  const basicRes = calcResidentBasicDeductionStatic(totalIncome);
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
  let baseRate = 0.0;
  if (taxable <= 195) baseRate = taxable > 0 ? 0.05 : 0;
  else if (taxable <= 330) baseRate = 0.10;
  else if (taxable <= 695) baseRate = 0.20;
  else if (taxable <= 900) baseRate = 0.23;
  else if (taxable <= 1800) baseRate = 0.33;
  else baseRate = 0.40;
  const incomeTax = Math.max(0, Math.round(rawIncomeTax));
  const rawResidentTax = taxableRes * 0.10;
  const residentTax = Math.max(0, Math.round(rawResidentTax));
  const totalTax = shaho + incomeTax + residentTax;
  const net = Math.max(0, gross - totalTax);
  const takeHomePct = Math.round((net / Math.max(1, gross)) * 100);
  const monthlyNet = Math.round((net * 10000) / 12);

  const resTaxYen = taxableRes * 10000 * 0.10;
  const rawFu = resTaxYen > 0 ? Math.floor((resTaxYen * 0.2) / (0.9 - baseRate * 1.021) + 2000) : 0;
  const furusatoLimitYen = rawFu <= 2000 ? 0 : Math.floor(rawFu / 1000) * 1000;
  const furusatoLimit = Math.round((furusatoLimitYen / 10000) * 10) / 10;
  // 2026年12月施行の制度改正後：企業年金なし会社員の上限（月6.2万円＝年74.4万円）
  const idecoAnnualMaxMan = 74.4;
  const rawIncomeTaxAfterIdeco = calcIncomeTaxRaw(Math.max(0, taxable - idecoAnnualMaxMan));
  const rawResidentTaxAfterIdeco = Math.max(0, taxableRes - idecoAnnualMaxMan) * 0.10;
  const idecoAnnualSave = Math.round(((rawIncomeTax + rawResidentTax) - (rawIncomeTaxAfterIdeco + rawResidentTaxAfterIdeco)) * 10) / 10;
  return { gross, shaho, incomeTax, residentTax, totalTax, net, takeHomePct, monthlyNet, furusatoLimit, furusatoLimitYen, idecoAnnualSave };
}

function buildHeadMeta({ title, desc, canonical, ogTitle, ogDesc, ogImage }) {
  return [
    `<title>${escHtml(title)}</title>`,
    `  <meta name="description" content="${escHtml(desc)}">`,
    `  <link rel="canonical" href="${escHtml(canonical)}">`,
    `  <meta property="og:title" content="${escHtml(ogTitle || title)}">`,
    `  <meta property="og:description" content="${escHtml(ogDesc || desc)}">`,
    `  <meta property="og:type" content="website">`,
    `  <meta property="og:url" content="${escHtml(canonical)}">`,
    `  <meta property="og:image" content="${escHtml(ogImage)}">`,
    `  <meta name="twitter:card" content="summary_large_image">`,
    `  <meta name="twitter:title" content="${escHtml(ogTitle || title)}">`,
    `  <meta name="twitter:description" content="${escHtml(ogDesc || desc)}">`,
    `  <meta name="twitter:image" content="${escHtml(ogImage)}">`
  ].join('\n');
}

function renderPage({
  outPath,
  initialView,
  bodyAttrs = '',
  headMeta,
  extraHead = '',
  heroByView = {},
  seoByView = {}
}) {
  let html = template;
  html = html.replace('{{HEAD_META}}', headMeta);
  html = html.replace('{{WEBSITE_LD}}', initialView === 'home' ? WEBSITE_LD_SNIPPET : '');
  html = html.replace('{{EXTRA_HEAD}}', extraHead);
  html = html.replace('{{BODY_ATTRS}}', bodyAttrs);
  html = html.replaceAll('{{ASSET_VERSION}}', ASSET_VERSION);
  html = html.replaceAll('{{HOME_H1_TAG}}', initialView === 'home' ? 'h1' : 'h2');
  html = html.replaceAll('{{PRIVACY_H_TAG}}', initialView === 'privacy' ? 'h1' : 'h2');
  html = html.replaceAll('{{TERMS_H_TAG}}', initialView === 'terms' ? 'h1' : 'h2');
  html = html.replaceAll('{{ABOUT_H_TAG}}', initialView === 'about' ? 'h1' : 'h2');

  const views = ['home', 'world-life', 'ranking', 'tax', 'furusato', 'mortgage', 'income', 'fixed', 'retirement', 'education', 'privacy', 'terms', 'about'];
  for (const v of views) {
    html = html.replace(`{{ACTIVE_${v}}}`, v === initialView ? ' active' : '');
    html = html.replace(`{{HERO_${v}}}`, heroByView[v] ? `      ${heroByView[v]}` : '');
    html = html.replace(`{{SEO_${v}}}`, seoByView[v] ? `      ${seoByView[v]}` : '');
  }

  // 真のMPA化：当該ページに必要なビューのみ残し、他ビューの重複DOMを除去（重複コンテンツ回避＆軽量化）
  const keepViews = initialView === 'home'
    ? new Set(['home', 'report', 'shop', 'codex'])
    : new Set([initialView]);

  html = html.replace(
    /\n?\s*<!-- =+[^>]*=+ -->\s*\n\s*<section id="view-([a-z0-9-]+)"[\s\S]*?<\/section>/g,
    (match, viewId) => (keepViews.has(viewId) ? match : '')
  );

  // トップページ固有の全シミュレーター解説ブロックはサブページから除外
  if (initialView !== 'home') {
    html = html.replace(/\n?\s*<section class="static-guide"[\s\S]*?<\/section>/g, '');
  }

  // 初期表示時のナビゲーション active クラスをページに合わせて正しく設定
  html = html.replace(/class="nav-btn active"/g, 'class="nav-btn"');
  html = html.replace(
    new RegExp(`class="nav-btn"( data-view="${initialView}")`),
    'class="nav-btn active"$1'
  );

  const fullPath = path.join(ROOT, outPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, html, 'utf8');
}

function buildTaxLinksHtml(currentGross = null) {
  const chips = TAX_TIERS.map(g => {
    const cls = g === currentGross ? 'seo-link-chip current' : 'seo-link-chip';
    return `<a class="${cls}" href="/tax/${g}man/">年収${g.toLocaleString()}万円の手取り</a>`;
  }).join('');
  return `
    <div class="rpg-card page-seo-card" style="margin-top:16px;">
      <h3>📊 年収別・手取り早見＆詳細シミュレーション一覧</h3>
      <p style="font-size:0.84rem; color:var(--text-secondary); margin:4px 0 8px;">気になる年収帯をタップすると、該当額面が初期セットされた状態で手取り・社会保険料・ふるさと納税上限をすぐ確認できます。</p>
      <div class="seo-links-grid">
        <a class="seo-link-chip" style="border-color:var(--emerald); color:var(--emerald);" href="/furusato/">🎁 ふるさと納税・控除上限を詳しく計算する</a>
        ${chips}
      </div>
    </div>`;
}

function buildFurusatoLinksHtml(currentGross = null) {
  const chips = FURUSATO_TIERS.map(g => {
    const cls = g === currentGross ? 'seo-link-chip current' : 'seo-link-chip';
    return `<a class="${cls}" href="/furusato/${g}man/">年収${g.toLocaleString()}万円の上限額</a>`;
  }).join('');
  return `
    <div class="rpg-card page-seo-card" style="margin-top:16px;">
      <h3>🎁 年収別・ふるさと納税 控除上限額シミュレーション一覧</h3>
      <p style="font-size:0.84rem; color:var(--text-secondary); margin:4px 0 8px;">年収帯を選ぶと初期値がセットされた状態で、家族構成やiDeCo反映後の上限額・返礼品目安を即座に診断できます。</p>
      <div class="seo-links-grid">
        <a class="seo-link-chip" style="border-color:var(--gold); color:var(--gold);" href="/furusato/">🎁 ふるさと納税シミュレーターTOP</a>
        ${chips}
      </div>
    </div>`;
}

function calcMortgageStatic(loanMan, years = 35, baseRate = 0.6) {
  const principal = loanMan * 10000;
  const n = years * 12;
  const monthly = (ratePct) => {
    const r = (ratePct / 100) / 12;
    if (r <= 0) return Math.round(principal / n);
    return Math.round((principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
  };
  const mBase = monthly(baseRate);
  const mUp10 = monthly(baseRate + 1.0);
  const mUp15 = monthly(baseRate + 1.5);
  const totalBaseMan = Math.round((mBase * n) / 10000);
  const totalUp10Man = Math.round((mUp10 * n) / 10000);
  const totalUp15Man = Math.round((mUp15 * n) / 10000);
  const diff10Man = totalUp10Man - totalBaseMan;
  const diff15Man = totalUp15Man - totalBaseMan;
  const recIncomeMan = Math.round((mBase * 12 / 0.20) / 10000 / 10) * 10;
  return { loanMan, years, baseRate, mBase, mUp10, mUp15, totalBaseMan, totalUp10Man, totalUp15Man, diff10Man, diff15Man, recIncomeMan };
}

function buildMortgageLinksHtml(currentLoan = null) {
  const chips = MORTGAGE_TIERS.map(l => {
    const cls = l === currentLoan ? 'seo-link-chip current' : 'seo-link-chip';
    return `<a class="${cls}" href="/mortgage/${l}man/">借入${l.toLocaleString()}万円の返済額</a>`;
  }).join('');
  return `
    <div class="rpg-card page-seo-card" style="margin-top:16px;">
      <h3>🏠 借入額別・住宅ローン返済＆金利上昇シミュレーション一覧</h3>
      <p style="font-size:0.84rem; color:var(--text-secondary); margin:4px 0 8px;">借入額をタップすると初期セットされた状態で、金利+1.0%・+1.5%上昇時の月々返済額と家計耐久HPを検証できます。</p>
      <div class="seo-links-grid">
        <a class="seo-link-chip" style="border-color:var(--gold); color:var(--gold);" href="/mortgage/">🏠 住宅ローン耐久TOP</a>
        ${chips}
      </div>
    </div>`;
}

function buildPrefLinksHtml(currentPrefName = null, filterArea = null, excludeArea = null) {
  const list = filterArea
    ? STATS.regions.filter(r => r.area === filterArea)
    : excludeArea
      ? STATS.regions.filter(r => r.area !== excludeArea)
      : STATS.regions;
  const chips = list.map(r => {
    const slug = PREF_SLUGS[r.name];
    const cls = r.name === currentPrefName ? 'seo-link-chip current' : 'seo-link-chip';
    return `<a class="${cls}" href="/japan-life/${slug}/">${r.icon} ${r.name}</a>`;
  }).join('');
  const heading = filterArea
    ? `🗺️ ${filterArea}エリアの都道府県別・人生攻略`
    : excludeArea
      ? '🗾 その他エリアの都道府県別・人生攻略'
      : '🗺️ 47都道府県別・平均年収＆生活コスト攻略ページ一覧';
  const rankingChip = (!filterArea && !excludeArea)
    ? `<a class="seo-link-chip" style="border-color:var(--gold); color:var(--gold);" href="/japan-life/ranking/">🏆 47都道府県コスパランキングを見る</a>`
    : '';
  return `
    <div class="rpg-card page-seo-card" style="margin-top:16px;">
      <h3>${heading}</h3>
      <p style="font-size:0.84rem; color:var(--text-secondary); margin:4px 0 8px;">各都道府県の政府統計（平均年収・物価指数・実質購買力・車必須度）と地元スタート専用ページへ移動できます。</p>
      <div class="seo-links-grid">${rankingChip}${chips}</div>
    </div>`;
}

const sitemapEntries = [];
function addSitemap(urlPath, priority) {
  sitemapEntries.push({ loc: `${SITE_URL}${urlPath}`, priority });
}

// =========================================================================
// 1. ルートページ (/)
// =========================================================================
renderPage({
  outPath: 'index.html',
  initialView: 'home',
  bodyAttrs: '',
  headMeta: buildHeadMeta({
    title: '現実直視RPG｜手取り・住宅ローン・47都道府県人生ガチャを政府統計で攻略',
    desc: 'その給料明細、HP削られてます。国税庁・総務省・厚労省の政府統計で、47都道府県人生ガチャ・手取り計算・住宅ローン金利・固定費・老後資金・教育費をRPGバトルで攻略しよう（登録不要・無料）。',
    canonical: `${SITE_URL}/`,
    ogTitle: '現実直視RPG｜その給料明細、HP削られてます。',
    ogDesc: '日本政府統計×47都道府県人生ガチャ＆マネーバトルRPG。3秒で自分の人生偏差値と手取りの現実を直視せよ！',
    ogImage: `${SITE_URL}/assets/ogp.jpg?v=2`
  })
});
addSitemap('/', '1.0');

// =========================================================================
// 2. 既存7クエストページ
// =========================================================================
for (const slug of ['japan-life', 'tax', 'mortgage', 'income', 'fixed', 'retirement', 'education']) {
  const p = basePages[slug];
  let seoExtra = p.seoHtml;
  if (slug === 'tax') seoExtra += buildTaxLinksHtml(null);
  if (slug === 'mortgage') seoExtra += buildMortgageLinksHtml(null);
  if (slug === 'japan-life') seoExtra += buildPrefLinksHtml(null, null);

  const extraHead = p.faqJsonLd
    ? `  <script type="application/ld+json">\n  ${p.faqJsonLd}\n  </script>`
    : '';

  renderPage({
    outPath: `${slug}/index.html`,
    initialView: p.viewId,
    bodyAttrs: ` data-initial-view="${p.viewId}"`,
    headMeta: buildHeadMeta({
      title: p.title,
      desc: p.desc,
      canonical: `${SITE_URL}/${slug}/`,
      ogTitle: p.ogTitle,
      ogDesc: p.ogDesc,
      ogImage: p.ogImage
    }),
    extraHead,
    heroByView: { [p.viewId]: p.heroHtml },
    seoByView: { [p.viewId]: seoExtra }
  });
  addSitemap(`/${slug}/`, '0.9');
}

// =========================================================================
// 2.5 新クエスト：🎁 ふるさと納税・控除上限シミュレーション (/furusato/)
// =========================================================================
{
  const furusatoFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: '年収500万円のふるさと納税上限額はいくらですか？',
        acceptedAnswer: {
          '@type': 'Answer',
          text: '独身・共働き（配偶者控除なし）の会社員の場合、ふるさと納税の控除上限額は約61,000円が目安です。夫婦（配偶者控除あり）の場合は約49,000円前後になります。'
        }
      },
      {
        '@type': 'Question',
        name: 'iDeCoや住宅ローン控除があるとふるさと納税の上限は下がりますか？',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'はい。iDeCoは掛金全額が所得控除となるため、課税所得と住民税所得割額が減少し、ふるさと納税の上限額もその分下がります。住宅ローン控除も住民税から控除し切れる場合は上限に影響します。'
        }
      },
      {
        '@type': 'Question',
        name: '上限額を超えて寄付するとどうなりますか？',
        acceptedAnswer: {
          '@type': 'Answer',
          text: '控除上限額を超えた分は税金の控除対象外となり、純粋な自己負担になります。当シミュレーターでは安全のため、上限の90%ラインを目安として表示しています。'
        }
      }
    ]
  };

  const furusatoHero = `<div class="rpg-card" style="margin-bottom:18px; padding:18px 20px; border-color:rgba(245,197,66,0.45);">
        <span class="tag tag-emerald" style="margin-bottom:8px;">総務省 控除計算式モデル準拠・iDeCo対応</span>
        <h1 class="pixel-title" style="margin:0 0 8px; font-size:1.35rem; color:var(--gold);">🎁 ふるさと納税 控除上限額シミュレーション（上限ダンジョン）</h1>
        <p style="margin:0; font-size:0.88rem; color:var(--text-secondary);">額面年収・家族構成・iDeCo掛金・その他控除から、実質2,000円負担でいくらまで寄付できるか（控除上限額・安全ライン・返礼品価値目安）を瞬時に計算します。</p>
      </div>`;

  const furusatoSeo = `<div class="rpg-card page-seo-card">
        <h2>📋 年収別・ふるさと納税 控除上限額の早見目安（独身・共働き）</h2>
        <div class="seo-stat-grid">
          <div class="seo-stat-card"><div class="label">年収300万円</div><div class="val">約28,000円</div></div>
          <div class="seo-stat-card"><div class="label">年収400万円</div><div class="val">約42,000円</div></div>
          <div class="seo-stat-card"><div class="label">年収500万円</div><div class="val">約61,000円</div></div>
          <div class="seo-stat-card"><div class="label">年収600万円</div><div class="val">約77,000円</div></div>
          <div class="seo-stat-card"><div class="label">年収700万円</div><div class="val">約108,000円</div></div>
          <div class="seo-stat-card"><div class="label">年収800万円</div><div class="val">約129,000円</div></div>
          <div class="seo-stat-card"><div class="label">年収1,000万円</div><div class="val">約176,000円</div></div>
        </div>
        <h2>❓ ふるさと納税の上限計算に関するよくある質問</h2>
        ${furusatoFaq.mainEntity.map(q => `<div class="faq-item"><h3>Q. ${escHtml(q.name)}</h3><p>${escHtml(q.acceptedAnswer.text)}</p></div>`).join('')}
        <h3>📚 参照している公的統計・一次ソース</h3>
        <p style="font-size:0.82rem; color:var(--text-muted);">出典：<a href="https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/furusato/mechanism/deduction.html" target="_blank" rel="noopener noreferrer">総務省「ふるさと納税のしくみ（税金の控除について）」</a>に基づく概算モデルです。正確な上限額は源泉徴収票や自治体・税理士にご確認ください。</p>
      </div>${buildFurusatoLinksHtml(null)}${buildTaxLinksHtml(null)}`;

  renderPage({
    outPath: 'furusato/index.html',
    initialView: 'furusato',
    bodyAttrs: ' data-initial-view="furusato"',
    headMeta: buildHeadMeta({
      title: '【無料】ふるさと納税 控除上限額シミュレーション｜いくらまで得か一発計算【現実直視RPG】',
      desc: '年収200万〜2,000万円・家族構成・iDeCo対応！実質2,000円でいくらまでふるさと納税できるか（上限額・安全ライン・返礼品価値目安）を総務省計算式モデルで無料診断。',
      canonical: `${SITE_URL}/furusato/`,
      ogTitle: 'ふるさと納税 控除上限額シミュレーション｜いくらまでできる？【現実直視RPG】',
      ogDesc: '年収・家族構成・iDeCoから、実質2,000円で寄付できる上限額と返礼品の価値目安を一発計算！',
      ogImage: `${SITE_URL}/assets/ogp-tax.jpg?v=2`
    }),
    extraHead: `  <script type="application/ld+json">\n  ${JSON.stringify(furusatoFaq)}\n  </script>`,
    heroByView: { furusato: furusatoHero },
    seoByView: { furusato: furusatoSeo }
  });
  addSitemap('/furusato/', '0.9');
}

// =========================================================================
// 2.6 プログラムSEO：年収別・ふるさと納税 控除上限ページ (10ページ)
// =========================================================================
for (const gross of FURUSATO_TIERS) {
  const t = calcTaxStatic(gross);
  const limitYen = t.furusatoLimitYen;
  const safeYen = Math.floor((limitYen * 0.9) / 1000) * 1000;
  const giftYen = Math.round(limitYen * 0.3);
  const netProfitYen = Math.max(0, giftYen - 2000);
  const canonical = `${SITE_URL}/furusato/${gross}man/`;
  const title = `年収${gross.toLocaleString()}万円のふるさと納税上限額はいくら？目安${limitYen.toLocaleString()}円・返礼品価値を即計算【現実直視RPG】`;
  const desc = `年収${gross.toLocaleString()}万円（独身・共働き目安）のふるさと納税控除上限額は約${limitYen.toLocaleString()}円（安全ライン${safeYen.toLocaleString()}円）。返礼品価値約${giftYen.toLocaleString()}円・実質おトク約+${netProfitYen.toLocaleString()}円。家族構成やiDeCo反映も無料で即計算。`;

  const faqObj = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `年収${gross.toLocaleString()}万円のふるさと納税上限額はいくらですか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `独身・共働き（配偶者控除なし）の会社員モデルでは、実質2,000円負担で寄付できる控除上限額の目安は約${limitYen.toLocaleString()}円です。上限超過を避ける安全ライン（90%目安）は約${safeYen.toLocaleString()}円になります。`
        }
      },
      {
        '@type': 'Question',
        name: `年収${gross.toLocaleString()}万円でふるさと納税するとどれくらいお得ですか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `上限目安の約${limitYen.toLocaleString()}円を寄付した場合、返礼品の価値目安（30%換算）は約${giftYen.toLocaleString()}円となり、自己負担2,000円を差し引いた実質おトク額は約${netProfitYen.toLocaleString()}円が目安です。`
        }
      },
      {
        '@type': 'Question',
        name: `年収${gross.toLocaleString()}万円でiDeCoや配偶者控除があると上限はどう変わりますか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `iDeCoや配偶者控除・扶養控除を適用すると課税所得が減るため、ふるさと納税の上限額も下がります。本ページのシミュレーターで家族構成とiDeCo掛金を選ぶと、その場で再計算できます。`
        }
      }
    ]
  };

  const heroHtml = `<div class="rpg-card" style="margin-bottom:18px; padding:18px 20px; border-color:rgba(52,211,153,0.45);">
        <span class="tag tag-emerald" style="margin-bottom:8px;">年収別・ふるさと納税上限ガイド（総務省モデル）</span>
        <h1 class="pixel-title" style="margin:0 0 8px; font-size:1.35rem; color:var(--gold);">🎁 年収${gross.toLocaleString()}万円のふるさと納税 控除上限シミュレーション</h1>
        <p style="margin:0 0 12px; font-size:0.88rem; color:var(--text-secondary);">額面年収${gross.toLocaleString()}万円を初期セット済み。家族構成やiDeCo・その他控除を入力すると、あなたの正確な上限目安と安全ラインをリアルタイム計算できます。</p>
        <div class="seo-stat-grid">
          <div class="seo-stat-card"><div class="label">控除上限目安（独身）</div><div class="val">約${limitYen.toLocaleString()}円</div></div>
          <div class="seo-stat-card"><div class="label">安全ライン（90%）</div><div class="val" style="color:var(--cyan);">約${safeYen.toLocaleString()}円</div></div>
          <div class="seo-stat-card"><div class="label">返礼品価値目安（30%）</div><div class="val" style="color:var(--emerald);">約${giftYen.toLocaleString()}円</div></div>
          <div class="seo-stat-card"><div class="label">実質おトク額（−2千円）</div><div class="val" style="color:var(--emerald);">+${netProfitYen.toLocaleString()}円</div></div>
        </div>
      </div>`;

  const seoHtml = `<div class="rpg-card page-seo-card">
        <h2>❓ 年収${gross.toLocaleString()}万円のふるさと納税に関するよくある質問</h2>
        ${faqObj.mainEntity.map(q => `<div class="faq-item"><h3>Q. ${escHtml(q.name)}</h3><p>${escHtml(q.acceptedAnswer.text)}</p></div>`).join('')}
        <p style="font-size:0.82rem; color:var(--text-muted); margin-top:12px;">関連：<a href="/tax/${gross}man/">年収${gross.toLocaleString()}万円の手取り・税金内訳を見る</a></p>
      </div>${buildFurusatoLinksHtml(gross)}`;

  renderPage({
    outPath: `furusato/${gross}man/index.html`,
    initialView: 'furusato',
    bodyAttrs: ` data-initial-view="furusato" data-preset-furusato-gross="${gross}"`,
    headMeta: buildHeadMeta({
      title,
      desc,
      canonical,
      ogTitle: `年収${gross.toLocaleString()}万円のふるさと納税上限は約${limitYen.toLocaleString()}円｜現実直視RPG`,
      ogDesc: desc,
      ogImage: `${SITE_URL}/assets/ogp-tax.jpg?v=2`
    }),
    extraHead: `  <script type="application/ld+json">\n  ${JSON.stringify(faqObj)}\n  </script>`,
    heroByView: { furusato: heroHtml },
    seoByView: { furusato: seoHtml }
  });
  addSitemap(`/furusato/${gross}man/`, '0.8');
}

// =========================================================================
// 2.7 プログラムSEO：借入額別・住宅ローン返済＆金利上昇ページ (10ページ)
// =========================================================================
for (const loan of MORTGAGE_TIERS) {
  const m = calcMortgageStatic(loan, 35, 0.6);
  const canonical = `${SITE_URL}/mortgage/${loan}man/`;
  const title = `住宅ローン${loan.toLocaleString()}万円の月々返済額はいくら？35年・金利上昇シミュレーション【現実直視RPG】`;
  const desc = `住宅ローン${loan.toLocaleString()}万円を35年・金利0.6%で借りた場合の月々返済額は約${m.mBase.toLocaleString()}円（無理のない世帯年収目安${m.recIncomeMan.toLocaleString()}万円〜）。金利+1.0%で月${m.mUp10.toLocaleString()}円（総返済+${m.diff10Man.toLocaleString()}万円）に増加。`;

  const faqObj = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `住宅ローン${loan.toLocaleString()}万円（35年・金利0.6%）の月々返済額はいくらですか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `元利均等返済・35年・変動金利0.6%の場合、月々の返済額は約${m.mBase.toLocaleString()}円、総返済額は約${m.totalBaseMan.toLocaleString()}万円が目安です。返済負担率20%以内を保つ世帯年収目安は約${m.recIncomeMan.toLocaleString()}万円です。`
        }
      },
      {
        '@type': 'Question',
        name: `住宅ローン${loan.toLocaleString()}万円で金利が1.0%〜1.5%上がるとどうなりますか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `金利が+1.0%（1.6%）になると月々返済は約${m.mUp10.toLocaleString()}円（総返済+${m.diff10Man.toLocaleString()}万円）、+1.5%（2.1%）になると月々返済は約${m.mUp15.toLocaleString()}円（総返済+${m.diff15Man.toLocaleString()}万円）へ増加します。`
        }
      },
      {
        '@type': 'Question',
        name: `住宅ローン${loan.toLocaleString()}万円の金利上昇リスクに備える方法は？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `金利+1.0%〜1.5%上昇時の返済額を事前にシミュレーションして家計の余力を確保するほか、複数銀行の借り換え比較や一部繰上返済用の資産運用（新NISA等）で防衛するのが有効です。`
        }
      }
    ]
  };

  const heroHtml = `<div class="rpg-card" style="margin-bottom:18px; padding:18px 20px; border-color:rgba(245,197,66,0.45);">
        <span class="tag tag-gold" style="margin-bottom:8px;">借入額別・住宅ローン耐久診断（35年・基準金利0.6%）</span>
        <h1 class="pixel-title" style="margin:0 0 8px; font-size:1.35rem; color:var(--gold);">🏠 住宅ローン${loan.toLocaleString()}万円の月々返済＆金利上昇シミュレーション</h1>
        <p style="margin:0 0 12px; font-size:0.88rem; color:var(--text-secondary);">借入額${loan.toLocaleString()}万円を初期セット済み。返済年数・現在金利・世帯年収を動かして、金利上昇時の家計耐久HPをリアルタイム検証できます。</p>
        <div class="seo-stat-grid">
          <div class="seo-stat-card"><div class="label">月々返済（0.6%・35年）</div><div class="val">約${m.mBase.toLocaleString()}円</div></div>
          <div class="seo-stat-card"><div class="label">金利+1.0%時の月々</div><div class="val" style="color:var(--crimson);">約${m.mUp10.toLocaleString()}円</div></div>
          <div class="seo-stat-card"><div class="label">+1.0%時の総返済増</div><div class="val" style="color:var(--crimson);">+${m.diff10Man.toLocaleString()}万円</div></div>
          <div class="seo-stat-card"><div class="label">ゆとり世帯年収目安</div><div class="val" style="color:var(--emerald);">約${m.recIncomeMan.toLocaleString()}万円〜</div></div>
        </div>
      </div>`;

  const seoHtml = `<div class="rpg-card page-seo-card">
        <h2>❓ 住宅ローン${loan.toLocaleString()}万円に関するよくある質問</h2>
        ${faqObj.mainEntity.map(q => `<div class="faq-item"><h3>Q. ${escHtml(q.name)}</h3><p>${escHtml(q.acceptedAnswer.text)}</p></div>`).join('')}
        <p style="font-size:0.82rem; color:var(--text-muted); margin-top:12px;">※元利均等返済・ボーナス払いなし・諸費用別の概算モデルです。実際の返済額は金融機関の審査・金利適用条件により異なります。</p>
      </div>${buildMortgageLinksHtml(loan)}`;

  renderPage({
    outPath: `mortgage/${loan}man/index.html`,
    initialView: 'mortgage',
    bodyAttrs: ` data-initial-view="mortgage" data-preset-mortgage-loan="${loan}"`,
    headMeta: buildHeadMeta({
      title,
      desc,
      canonical,
      ogTitle: `住宅ローン${loan.toLocaleString()}万円の月々返済は約${m.mBase.toLocaleString()}円｜金利上昇シミュレーター`,
      ogDesc: desc,
      ogImage: `${SITE_URL}/assets/ogp-mortgage.jpg?v=2`
    }),
    extraHead: `  <script type="application/ld+json">\n  ${JSON.stringify(faqObj)}\n  </script>`,
    heroByView: { mortgage: heroHtml },
    seoByView: { mortgage: seoHtml }
  });
  addSitemap(`/mortgage/${loan}man/`, '0.8');
}

// =========================================================================
// 3. プログラムSEO：年収別・手取り専用ページ (16ページ)
// =========================================================================
for (const gross of TAX_TIERS) {
  const t = calcTaxStatic(gross);
  const diffAvg = gross - 478;
  const diffAvgLabel = diffAvg >= 0 ? `全国平均(478万円)より +${diffAvg}万円` : `全国平均(478万円)より ${diffAvg}万円`;
  const canonical = `${SITE_URL}/tax/${gross}man/`;
  const title = `年収${gross.toLocaleString()}万円の手取りはいくら？月額${t.monthlyNet.toLocaleString()}円・税金社保の内訳【現実直視RPG】`;
  const desc = `年収${gross.toLocaleString()}万円の手取りは約${t.net.toLocaleString()}万円（手取り率${t.takeHomePct}%・月約${t.monthlyNet.toLocaleString()}円）。社会保険料${t.shaho}万円・所得税＋住民税${t.incomeTax + t.residentTax}万円の内訳と、ふるさと納税上限目安（約${t.furusatoLimit}万円）を即診断。`;

  const faqObj = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `年収${gross.toLocaleString()}万円の手取りは年間・月間でいくらですか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `独身・扶養なしの会社員モデルでは、社会保険料（約${t.shaho}万円）と所得税・住民税（約${t.incomeTax + t.residentTax}万円）が天引きされ、年間手取りは約${t.net.toLocaleString()}万円（手取り率約${t.takeHomePct}%）、月換算で約${t.monthlyNet.toLocaleString()}円が目安です。`
        }
      },
      {
        '@type': 'Question',
        name: `年収${gross.toLocaleString()}万円のふるさと納税上限目安はいくらですか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `独身・扶養なしの場合、ふるさと納税の控除上限目安は約${t.furusatoLimit}万円です。実質2,000円負担で返礼品を受け取りながら住民税等を控除できます。`
        }
      },
      {
        '@type': 'Question',
        name: `年収${gross.toLocaleString()}万円でiDeCoを活用するとどれくらい節税できますか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `掛金全額が所得控除になるため、企業年金のない会社員が上限（月6.2万円＝年74.4万円・2026年12月改正後）まで拠出した場合、年間約${t.idecoAnnualSave}万円前後の所得税・住民税の軽減効果が見込めます。※企業年金ありの会社員・公務員は企業年金等と合算して月6.2万円が上限です。`
        }
      }
    ]
  };

  const heroHtml = `<div class="rpg-card" style="margin-bottom:18px; padding:18px 20px; border-color:rgba(245,197,66,0.45);">
        <span class="tag tag-gold" style="margin-bottom:8px;">年収別・手取り完全攻略（${diffAvgLabel}）</span>
        <h1 class="pixel-title" style="margin:0 0 8px; font-size:1.35rem; color:var(--gold);">💸 年収${gross.toLocaleString()}万円の手取りシミュレーション</h1>
        <p style="margin:0 0 12px; font-size:0.88rem; color:var(--text-secondary);">額面年収${gross.toLocaleString()}万円の会社員モデルを初期セット済み。スライダーや節税スキル（iDeCo・ふるさと納税）を切り替えて、リアルタイムに手取り防衛を体験できます。</p>
        <div class="seo-stat-grid">
          <div class="seo-stat-card"><div class="label">年間手取り目安</div><div class="val">約${t.net.toLocaleString()}万円 (${t.takeHomePct}%)</div></div>
          <div class="seo-stat-card"><div class="label">月間手取り目安</div><div class="val">約${t.monthlyNet.toLocaleString()}円</div></div>
          <div class="seo-stat-card"><div class="label">社保＋税金 合計</div><div class="val" style="color:var(--crimson);">-${t.totalTax.toLocaleString()}万円/年</div></div>
          <div class="seo-stat-card"><div class="label">ふるさと納税 上限目安</div><div class="val" style="color:var(--emerald);">約${t.furusatoLimit}万円</div></div>
        </div>
      </div>`;

  const seoHtml = `<div class="rpg-card page-seo-card">
        <h2>❓ 年収${gross.toLocaleString()}万円の手取り・税金に関するよくある質問</h2>
        ${faqObj.mainEntity.map(q => `<div class="faq-item"><h3>Q. ${escHtml(q.name)}</h3><p>${escHtml(q.acceptedAnswer.text)}</p></div>`).join('')}
        <p style="font-size:0.82rem; color:var(--text-muted); margin-top:12px;">出典：国税庁「民間給与実態統計調査」「所得税の税率」、全国健康保険協会（協会けんぽ）料率モデルに基づく概算。扶養人数や賞与割合により実額は異なります。</p>
      </div>${buildTaxLinksHtml(gross)}`;

  renderPage({
    outPath: `tax/${gross}man/index.html`,
    initialView: 'tax',
    bodyAttrs: ` data-initial-view="tax" data-preset-gross="${gross}"`,
    headMeta: buildHeadMeta({
      title,
      desc,
      canonical,
      ogTitle: `年収${gross.toLocaleString()}万円の手取りは約${t.net.toLocaleString()}万円（${t.takeHomePct}%）｜現実直視RPG`,
      ogDesc: desc,
      ogImage: `${SITE_URL}/assets/ogp-tax.jpg?v=2`
    }),
    extraHead: `  <script type="application/ld+json">\n  ${JSON.stringify(faqObj)}\n  </script>`,
    heroByView: { tax: heroHtml },
    seoByView: { tax: seoHtml }
  });
  addSitemap(`/tax/${gross}man/`, '0.8');
}

// =========================================================================
// 4. プログラムSEO：47都道府県別・人生攻略ページ (47ページ)
// =========================================================================
const salarySorted = [...STATS.regions].sort((a, b) => b.avgSalary - a.avgSalary);
const powerSorted = [...STATS.regions].sort((a, b) => b.realPower - a.realPower);

for (const r of STATS.regions) {
  const slug = PREF_SLUGS[r.name];
  const salaryRank = salarySorted.findIndex(x => x.name === r.name) + 1;
  const powerRank = powerSorted.findIndex(x => x.name === r.name) + 1;
  const canonical = `${SITE_URL}/japan-life/${slug}/`;
  const title = `${r.name}の平均年収(${r.avgSalary}万円)・物価・生活コスト攻略｜日本人生ガチャ【現実直視RPG】`;
  const desc = `${r.name}の政府統計ベース平均年収は${r.avgSalary}万円（全国${salaryRank}位）、物価指数${r.costIndex}倍、実質購買力スコア${r.realPower}（全国${powerRank}位）。${r.name}スタートで人生サバイバルRPGを今すぐ無料プレイ！`;

  const faqObj = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `${r.name}の平均年収と物価水準は全国でどのくらいですか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `厚労省・総務省の政府統計モデルによると、${r.name}の平均年収目安は${r.avgSalary}万円（全国${salaryRank}位）、物価指数は${r.costIndex}倍、年収÷物価の実質購買力スコアは${r.realPower}（全国${powerRank}位）です。`
        }
      },
      {
        '@type': 'Question',
        name: `${r.name}での生活は車が必要ですか？`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: r.carRequired
            ? `${r.name}は自動車維持費が発生しやすいエリアです。車検・保険・ガソリン代などの固定費対策が資産形成の鍵になります。`
            : `${r.name}は公共交通機関が発達しており、車なし生活も選びやすいエリアです。浮いた維持費を新NISA等の積立に回しやすい強みがあります。`
        }
      }
    ]
  };

  const heroHtml = `<div class="rpg-card" style="margin-bottom:18px; padding:18px 20px; border-color:rgba(245,197,66,0.45);">
        <span class="tag tag-gold" style="margin-bottom:8px;">47都道府県攻略・${r.area}エリア（${r.rarity}）</span>
        <h1 class="pixel-title" style="margin:0 0 8px; font-size:1.35rem; color:var(--gold);">${r.icon} ${r.name}・人生サバイバル攻略＆平均年収データ</h1>
        <p style="margin:0 0 12px; font-size:0.88rem; color:var(--text-secondary);">${escHtml(r.desc)} 下のボタンから${r.name}スタートで即プレイできます！</p>
        <div class="seo-stat-grid">
          <div class="seo-stat-card"><div class="label">平均年収目安</div><div class="val">${r.avgSalary}万円 (全国${salaryRank}位)</div></div>
          <div class="seo-stat-card"><div class="label">物価指数</div><div class="val">${r.costIndex}倍</div></div>
          <div class="seo-stat-card"><div class="label">実質購買力スコア</div><div class="val" style="color:var(--emerald);">${r.realPower} (全国${powerRank}位)</div></div>
          <div class="seo-stat-card"><div class="label">大学進学率 / 平均寿命</div><div class="val" style="color:var(--cyan);">${r.collegeRate}% / ${r.lifeExpectancy}歳</div></div>
        </div>
      </div>`;

  const seoHtml = `<div class="rpg-card page-seo-card">
        <h2>❓ ${r.name}の年収・生活コストに関するよくある質問</h2>
        ${faqObj.mainEntity.map(q => `<div class="faq-item"><h3>Q. ${escHtml(q.name)}</h3><p>${escHtml(q.acceptedAnswer.text)}</p></div>`).join('')}
        <p style="font-size:0.82rem; color:var(--text-muted); margin-top:12px;">出典：厚生労働省「賃金構造基本統計調査」、総務省「小売物価統計調査」「家計調査」、文部科学省「学校基本調査」等をもとにモデル化。</p>
      </div>${buildPrefLinksHtml(r.name, r.area)}${buildPrefLinksHtml(r.name, null, r.area)}`;

  renderPage({
    outPath: `japan-life/${slug}/index.html`,
    initialView: 'world-life',
    bodyAttrs: ` data-initial-view="world-life" data-preset-pref="${r.name}"`,
    headMeta: buildHeadMeta({
      title,
      desc,
      canonical,
      ogTitle: `${r.icon} ${r.name}で人生サバイバル！平均年収${r.avgSalary}万・実質力全国${powerRank}位｜現実直視RPG`,
      ogDesc: desc,
      ogImage: `${SITE_URL}/assets/ogp-japan-life.jpg?v=2`
    }),
    extraHead: `  <script type="application/ld+json">\n  ${JSON.stringify(faqObj)}\n  </script>`,
    heroByView: { 'world-life': heroHtml },
    seoByView: { 'world-life': seoHtml }
  });
  addSitemap(`/japan-life/${slug}/`, '0.8');
}

// =========================================================================
// 4.2 🏆 47都道府県・実質購買力コスパランキング (/japan-life/ranking/)
// =========================================================================
{
  const top1 = powerSorted[0];
  const top2 = powerSorted[1];
  const top3 = powerSorted[2];
  const tokyoRank = powerSorted.findIndex(r => r.name === '東京都') + 1;
  const rankingFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: '日本で最もコスパ（実質購買力）が高い都道府県はどこですか？',
        acceptedAnswer: {
          '@type': 'Answer',
          text: `厚労省「賃金構造基本統計調査」と総務省「小売物価統計調査」のモデル比較では、${top1.name}（実質購買力${top1.realPower}）・${top2.name}（${top2.realPower}）・${top3.name}（${top3.realPower}）が上位に入ります。`
        }
      },
      {
        '@type': 'Question',
        name: '東京都は平均年収1位なのに実質購買力は何位ですか？',
        acceptedAnswer: {
          '@type': 'Answer',
          text: `東京都は平均年収目安615万円で全国1位ですが、家賃を含む物価指数が1.38倍と突出して高いため、年収÷物価の実質購買力スコアでは全国${tokyoRank}位（446）となります。`
        }
      }
    ]
  };

  const rankingHero = `<div class="rpg-card" style="margin-bottom:18px; padding:18px 20px; border-color:rgba(245,197,66,0.45);">
        <span class="tag tag-gold" style="margin-bottom:8px;">政府統計比較・47都道府県コスパ決定戦</span>
        <h1 class="pixel-title" style="margin:0 0 8px; font-size:1.35rem; color:var(--gold);">🏆 47都道府県 実質購買力・コスパランキング（平均年収×物価）</h1>
        <p style="margin:0; font-size:0.88rem; color:var(--text-secondary);">平均年収1位の東京は物価高で全国${tokyoRank}位！47都道府県の平均年収・物価指数・実質購買力・車必須度をソート比較し、気になる県でそのまま人生RPGをプレイできます。</p>
      </div>`;

  const rankingSeo = `<div class="rpg-card page-seo-card">
        <h2>❓ 47都道府県ランキングに関するよくある質問</h2>
        ${rankingFaq.mainEntity.map(q => `<div class="faq-item"><h3>Q. ${escHtml(q.name)}</h3><p>${escHtml(q.acceptedAnswer.text)}</p></div>`).join('')}
        <p style="font-size:0.82rem; color:var(--text-muted); margin-top:12px;">出典：厚生労働省「賃金構造基本統計調査」、総務省「小売物価統計調査」「家計調査」、文部科学省「学校基本調査」等をもとにモデル化。</p>
      </div>${buildPrefLinksHtml(null, null)}`;

  renderPage({
    outPath: 'japan-life/ranking/index.html',
    initialView: 'ranking',
    bodyAttrs: ' data-initial-view="ranking"',
    headMeta: buildHeadMeta({
      title: '【政府統計】47都道府県 実質購買力・コスパランキング｜年収×物価比較【現実直視RPG】',
      desc: `平均年収1位の東京が物価考慮の「実質購買力」だと全国${tokyoRank}位！1位${top1.name}・2位${top2.name}・3位${top3.name}など全47都道府県を年収・物価・進学率で比較。`,
      canonical: `${SITE_URL}/japan-life/ranking/`,
      ogTitle: `47都道府県コスパ最強ランキング｜1位${top1.name} vs 東京${tokyoRank}位【現実直視RPG】`,
      ogDesc: `平均年収÷物価の「実質購買力」で47都道府県を徹底比較！あなたの出身県は何位？`,
      ogImage: `${SITE_URL}/assets/ogp-japan-life.jpg?v=2`
    }),
    extraHead: `  <script type="application/ld+json">\n  ${JSON.stringify(rankingFaq)}\n  </script>`,
    heroByView: { ranking: rankingHero },
    seoByView: { ranking: rankingSeo }
  });
  addSitemap('/japan-life/ranking/', '0.9');
}

// =========================================================================
// 4.5 独立法務・運営ページ（AdSense審査クローラー対策：/privacy/, /terms/, /about/）
// =========================================================================
renderPage({
  outPath: 'privacy/index.html',
  initialView: 'privacy',
  bodyAttrs: ' data-initial-view="privacy"',
  headMeta: buildHeadMeta({
    title: 'プライバシーポリシー・広告配信・免責事項｜現実直視RPG',
    desc: '現実直視RPG（okanerpg.com）のプライバシーポリシー、Google AdSense・アフィリエイト広告（PR）配信、アクセス解析および免責事項について。',
    canonical: `${SITE_URL}/privacy/`,
    ogTitle: 'プライバシーポリシー・広告配信・免責事項｜現実直視RPG',
    ogDesc: '現実直視RPGの入力データの取り扱い・広告配信・アクセス解析・免責事項を掲載しています。',
    ogImage: `${SITE_URL}/assets/ogp.jpg?v=2`
  })
});
addSitemap('/privacy/', '0.4');

renderPage({
  outPath: 'terms/index.html',
  initialView: 'terms',
  bodyAttrs: ' data-initial-view="terms"',
  headMeta: buildHeadMeta({
    title: '利用規約｜現実直視RPG',
    desc: '現実直視RPG（okanerpg.com）の利用規約、シミュレーション結果の免責事項、禁止事項、知的財産権について定めています。',
    canonical: `${SITE_URL}/terms/`,
    ogTitle: '利用規約｜現実直視RPG',
    ogDesc: '現実直視RPGの利用規約および免責事項をご案内しています。',
    ogImage: `${SITE_URL}/assets/ogp.jpg?v=2`
  })
});
addSitemap('/terms/', '0.4');

renderPage({
  outPath: 'about/index.html',
  initialView: 'about',
  bodyAttrs: ' data-initial-view="about"',
  headMeta: buildHeadMeta({
    title: '運営者情報・お問い合わせ｜現実直視RPG',
    desc: '現実直視RPG（okanerpg.com）のサイトコンセプト、運営者情報、不具合報告・広告掲載のお問い合わせ窓口をご案内します。',
    canonical: `${SITE_URL}/about/`,
    ogTitle: '運営者情報・お問い合わせ｜現実直視RPG',
    ogDesc: '現実直視RPGの運営者情報およびお問い合わせ窓口のご案内です。',
    ogImage: `${SITE_URL}/assets/ogp.jpg?v=2`
  })
});
addSitemap('/about/', '0.4');

// =========================================================================
// 4.8 カスタム 404 ページ（ソフト404防止）
// =========================================================================
{
  const notFoundHtml = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ページが見つかりません（404）｜現実直視RPG</title>
  <meta name="robots" content="noindex, follow">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚔️</text></svg>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DotGothic16&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/style.css?v=${ASSET_VERSION}">
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a href="/" class="brand">
        <span class="brand-icon">⚔</span>
        <span>現実直視RPG</span>
      </a>
    </div>
  </header>
  <main class="container" style="padding:48px 16px; max-width:720px; text-align:center;">
    <div class="rpg-window" style="padding:32px 24px;">
      <div style="font-size:3rem; margin-bottom:12px;">🗺️</div>
      <span class="tag tag-crimson" style="margin-bottom:12px;">HTTP 404 NOT FOUND</span>
      <h1 class="pixel-title" style="margin:0 0 12px; font-size:1.5rem; color:var(--gold);">お探しのダンジョンは見つかりませんでした</h1>
      <p style="color:var(--text-secondary); font-size:0.92rem; margin:0 0 24px;">
        URLが変更されたか、存在しないページの可能性があります。トップページまたは各クエストからお進みください。
      </p>
      <div style="display:flex; flex-wrap:wrap; gap:10px; justify-content:center;">
        <a href="/" class="btn btn-primary">⚔ トップページへ戻る</a>
        <a href="/japan-life/" class="btn btn-cyan">🇯🇵 47都道府県人生ガチャ</a>
        <a href="/tax/" class="btn btn-secondary">💸 手取り診断</a>
        <a href="/furusato/" class="btn btn-secondary">🎁 ふるさと納税上限</a>
      </div>
    </div>
  </main>
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-links">
        <a href="/">ホーム</a>
        <a href="/privacy/">プライバシーポリシー</a>
        <a href="/terms/">利用規約</a>
        <a href="/about/">運営者情報・お問い合わせ</a>
      </div>
      <div>© 2026–2027 現実直視RPG</div>
    </div>
  </footer>
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, '404.html'), notFoundHtml, 'utf8');
}

// =========================================================================
// 5. sitemap.xml 自動生成
// =========================================================================
const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapEntries.map(e => `  <url><loc>${e.loc}</loc><lastmod>${LASTMOD}</lastmod><priority>${e.priority}</priority></url>`),
  '</urlset>',
  ''
].join('\n');

fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemapXml, 'utf8');
console.log(`✅ Build complete! Generated ${sitemapEntries.length} pages + 404.html + sitemap.xml (asset v=${ASSET_VERSION}).`);
