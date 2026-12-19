// ヘリ関連ニュースの見出しを Google ニュースの RSS から集めて JSON で返す（Cloudflare Pages Functions）
// 本文は取得・転載しない。見出し・配信元・日時・リンクのみ。

const QUERIES = ['ヘリコプター', 'ドクターヘリ', '防災ヘリ', '消防ヘリ', 'ヘリ 事故', 'ヘリ 不時着'];
const WINDOW = '7d';
const MAX_ITEMS = 60;
const FRESH_SEC = 3600; // 1時間ごとに取り直す
const STALE_SEC = 7 * 86400; // 取得に失敗したときは最大7日前の結果を出す
const RETRY_SEC = 600; // 失敗したあと、次に取りに行くまでの間隔

// 見出しに「ヘリ」を含むが別の意味の語
const EXCLUDE = /ヘリウム|ヘリオス|ヘリテージ|ヘリックス|ヘリコバクター|ヘリンボーン|機材一覧|登録日|航空フォト|＜画像|<画像|コード・ブルー|見逃し|ドラマ/;
// 機械翻訳の海外サイトや動画配信など、ニュースとして読みにくい配信元
const EXCLUDE_SOURCE = /^(Vietnam\.vn|VOI\.ID|KoSSev|Traders Union|TVer|Motorcycle Sports)$/;
// まとめサイト（同じ記事の元の配信元があればそちらを優先）
const AGGREGATORS = /Yahoo!ニュース|ライブドアニュース|goo ニュース|gooニュース|dメニューニュース|auone|Infoseek|エキサイトニュース|BIGLOBE|SmartNews|LINE NEWS|ニフティニュース|MSN/;

function decode(s) {
	return s
		.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
		.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
		.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
		.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
		.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
		.trim();
}

function tag(block, name) {
	const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
	return m ? decode(m[1]) : '';
}

function parse(xml) {
	const out = [];
	for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
		const b = m[1];
		const source = tag(b, 'source');
		let title = tag(b, 'title');
		if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
		// 「… | TBS NEWS DIG」のように見出しの後ろに付いた媒体名を外す
		const bar = title.lastIndexOf(' | ');
		if (bar > 0 && source && title.slice(bar + 3).startsWith(source.slice(0, 3))) title = title.slice(0, bar);
		title = title.replace(/（\d+\/\d+ ?ページ）$/, '').trim();
		const time = Date.parse(tag(b, 'pubDate'));
		const link = tag(b, 'link');
		if (title && link && !Number.isNaN(time)) out.push({ title, source, link, time });
	}
	return out;
}

// 同じニュースかどうか（見出しの2文字ずつの重なりで判定）
function norm(t) {
	return t.replace(/（[^）]*）|\([^)]*\)|【[^】]*】|［[^］]*］/g, '').replace(/[\s　、。・「」『』！？!?,.:：…\-–—|｜]/g, '');
}
function grams(t) {
	const s = new Set();
	for (let i = 0; i < t.length - 1; i++) s.add(t.slice(i, i + 2));
	return s;
}
function similar(a, b) {
	let inter = 0;
	for (const g of a) if (b.has(g)) inter++;
	const small = Math.min(a.size, b.size) || 1;
	return inter / small >= 0.6;
}

// 1回の検索にまとめる（アクセス回数を減らす）。失敗したら語ごとの検索も試し、取れた分を使う
// 括弧でくくると Google ニュースはほとんど返さないので、語の間の空白を詰めて OR でつなぐ（FEEDS 参照）

async function fetchFeed(q) {
	const url = `https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:${WINDOW}`)}&hl=ja&gl=JP&ceid=JP:ja`;
	const res = await fetch(url, {
		headers: { 'User-Agent': 'Mozilla/5.0 (compatible; heriblog/1.0)', Accept: 'application/rss+xml, application/xml' },
	});
	if (!res.ok) throw new Error(`google news ${res.status}`);
	return parse(await res.text());
}

// 一度にたくさん問い合わせると Google に一時的に断られるので、2本だけを順番に取る
// 1本目：「ヘリコプター」単独（新しい記事が最も多く取れる）。2本目：残りの語をまとめて
const FEEDS = [QUERIES[0], QUERIES.slice(1).map((q) => q.replace(/\s+/g, '')).join(' OR ')];

async function collect() {
	const results = [];
	for (const q of FEEDS) {
		try {
			results.push(await fetchFeed(q));
		} catch {
			// 取れた分だけ使う
		}
	}
	if (!results.flat().length) throw new Error('google news unavailable');
	const all = results.flat().filter((it) => it.title.includes('ヘリ') && !EXCLUDE.test(it.title) && !EXCLUDE_SOURCE.test(it.source));
	all.sort((a, b) => a.time - b.time); // 古い順に見て、最初に出た配信元を基本にする

	const kept = [];
	for (const it of all) {
		const g = grams(norm(it.title));
		const dup = kept.find((k) => k.link === it.link || similar(k.g, g));
		if (!dup) {
			kept.push({ ...it, g, others: [] });
			continue;
		}
		if (dup.link === it.link || dup.source === it.source || dup.others.includes(it.source)) continue;
		// まとめサイトより元の配信元を表に出す
		if (AGGREGATORS.test(dup.source) && !AGGREGATORS.test(it.source)) {
			dup.others.push(dup.source);
			Object.assign(dup, { title: it.title, source: it.source, link: it.link });
		} else {
			dup.others.push(it.source);
		}
	}
	if (!kept.length) throw new Error('no items');
	const items = kept
		.sort((a, b) => b.time - a.time)
		.slice(0, MAX_ITEMS)
		.map(({ title, source, link, time, others }) => ({ title, source, link, time, others: others.length }));
	return { updated: Date.now(), items };
}

function json(body, maxAge) {
	return new Response(JSON.stringify(body), {
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			'Cache-Control': `public, max-age=${maxAge}`,
		},
	});
}

export async function onRequestGet(context) {
	const cache = typeof caches !== 'undefined' ? caches.default : null;
	const origin = new URL(context.request.url).origin;
	const freshKey = new Request(`${origin}/api/heli-news?v=fresh4`);
	const staleKey = new Request(`${origin}/api/heli-news?v=stale4`);

	if (cache) {
		const hit = await cache.match(freshKey);
		if (hit) return hit;
	}
	try {
		const data = await collect();
		if (cache) {
			context.waitUntil(
				Promise.all([cache.put(freshKey, json(data, FRESH_SEC)), cache.put(staleKey, json(data, STALE_SEC))]),
			);
		}
		return json(data, 600);
	} catch {
		// 取れなかったときは前回の結果を出し、10分間は取りに行かない
		const old = cache ? await cache.match(staleKey) : null;
		const data = old ? await old.json() : { updated: null, items: [], error: 'unavailable' };
		if (cache) context.waitUntil(cache.put(freshKey, json(data, RETRY_SEC)));
		return json(data, 300);
	}
}
