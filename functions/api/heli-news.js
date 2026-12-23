// ヘリ関連ニュースの見出しを Google ニュースと Bing ニュースの RSS から集めて JSON で返す（Cloudflare Pages Functions）
// Google は Cloudflare の一部のサーバーからのアクセスを断ることがあるため、Bing でも集めて合わせる
// 本文は取得・転載しない。見出し・配信元・日時・リンクのみ。

const QUERIES = ['ヘリコプター', 'ドクターヘリ', '防災ヘリ', '消防ヘリ', 'ヘリ 事故', 'ヘリ 不時着'];
const WINDOW = '7d';
const MAX_ITEMS = 60;
// 取り直す時刻（日本時間）。朝7時と夕方5時
const UPDATE_HOURS_JST = [7, 17];
const STALE_SEC = 7 * 86400; // これまでに集めた一覧を保存しておく期間
const RETRY_SEC = 600; // Google が取れなかったとき、次に取りに行くまでの間隔
const SHARE_SEC = 120; // Google が取れていない間、共有の一覧を見直す間隔

// 見出しに「ヘリ」を含むが別の意味の語
const EXCLUDE = /ヘリウム|ヘリオス|ヘリテージ|ヘリックス|ヘリコバクター|ヘリンボーン|機材一覧|登録日|航空フォト|＜画像|<画像|コード・ブルー|見逃し|ドラマ|社ヘリから/;
// 機械翻訳の海外サイトや動画配信など、ニュースとして読みにくい配信元
const EXCLUDE_SOURCE = /^(Vietnam\.vn|VOI\.ID|KoSSev|Traders Union|TVer|Motorcycle Sports|Star News Korea|스타뉴스|TRILL)$/;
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

function parseBing(xml) {
	const out = [];
	for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
		const b = m[1];
		const title = tag(b, 'title').replace(/\s*(\.\.\.|…)$/, '').trim();
		const source = tag(b, 'News:Source');
		const time = Date.parse(tag(b, 'pubDate'));
		let link = tag(b, 'link');
		try {
			const real = new URL(link).searchParams.get('url'); // 元記事のURL
			if (real && /^https?:\/\//.test(real)) link = real;
		} catch {}
		if (title && link && !Number.isNaN(time)) out.push({ title, source, link, time });
	}
	return out;
}

async function fetchBing(q) {
	const url = `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&setlang=ja&cc=JP&qft=${encodeURIComponent('sortbydate="1"')}`;
	const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; heriblog/1.0)' } });
	if (!res.ok) throw new Error(`bing ${res.status}`);
	return parseBing(await res.text());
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

async function fetchFeed(q) {
	const url = `https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:${WINDOW}`)}&hl=ja&gl=JP&ceid=JP:ja`;
	const res = await fetch(url, {
		headers: { 'User-Agent': 'Mozilla/5.0 (compatible; heriblog/1.0)', Accept: 'application/rss+xml, application/xml' },
	});
	if (!res.ok) throw new Error(`google news ${res.status}`);
	return parse(await res.text());
}

// Google は一度にたくさん問い合わせると断られるので、2本だけを順番に取る
// 1本目：「ヘリコプター」単独（新しい記事が最も多く取れる）
// 2本目：残りの語をまとめて（括弧でくくるとほとんど返らないので、空白を詰めて OR でつなぐ）
const GOOGLE_FEEDS = [QUERIES[0], QUERIES.slice(1).map((q) => q.replace(/\s+/g, '')).join(' OR ')];
const BING_FEEDS = ['ヘリコプター', 'ドクターヘリ OR 防災ヘリ OR 消防ヘリ'];
const WEEK_MS = 7 * 86400 * 1000;

// 次の更新時刻までの秒数
function secondsToNextUpdate(now = Date.now()) {
	const JST = 9 * 3600 * 1000;
	const day = Math.floor((now + JST) / 86400000) * 86400000 - JST; // 日本時間の0時
	const times = [0, 1].flatMap((d) => UPDATE_HOURS_JST.map((h) => day + d * 86400000 + h * 3600000));
	const next = times.find((t) => t > now);
	return Math.max(60, Math.ceil((next - now) / 1000));
}

// いまの一覧の更新時刻（直前の朝7時か夕方5時）と、その1つ前
function pastUpdates(now) {
	const JST = 9 * 3600 * 1000;
	const day = Math.floor((now + JST) / 86400000) * 86400000 - JST; // 日本時間の0時
	return [-1, 0].flatMap((d) => UPDATE_HOURS_JST.map((h) => day + d * 86400000 + h * 3600000)).filter((t) => t <= now);
}
function currentUpdate(now = Date.now()) {
	return pastUpdates(now).at(-1);
}
// NEW を付ける境目：1つ前の更新時刻（これより後に出た記事が「前回の更新以降の新しい記事」）
function previousUpdate(now = Date.now()) {
	return pastUpdates(now).at(-2);
}

// 新しく取れた見出しを集める。google: Google から1本でも取れたか
async function fetchAll() {
	const raw = [];
	let google = false;
	for (const q of GOOGLE_FEEDS) {
		try {
			raw.push(...(await fetchFeed(q)));
			google = true;
		} catch {
			// 取れた分だけ使う
		}
	}
	for (const q of BING_FEEDS) {
		try {
			raw.push(...(await fetchBing(q)));
		} catch {
			// 取れた分だけ使う
		}
	}
	return { raw, google };
}

// 絞り込み・重複のまとめ・並べ替え。前回の一覧（others は配信元名の配列）も一緒に渡せる
function build(list) {
	const since = Date.now() - WEEK_MS;
	const all = list.filter(
		(it) => it.time >= since && it.title.includes('ヘリ') && !EXCLUDE.test(it.title) && !EXCLUDE_SOURCE.test(it.source),
	);
	all.sort((a, b) => a.time - b.time); // 古い順に見て、最初に出た配信元を基本にする

	const kept = [];
	for (const it of all) {
		const g = grams(norm(it.title));
		const dup = kept.find((k) => k.link === it.link || similar(k.g, g));
		if (!dup) {
			kept.push({ title: it.title, source: it.source, link: it.link, time: it.time, g, others: [...(it.others || [])] });
			continue;
		}
		const names = [it.source, ...(it.others || [])].filter((n) => n && n !== dup.source && !dup.others.includes(n));
		// まとめサイトより元の配信元を表に出す
		if (AGGREGATORS.test(dup.source) && !AGGREGATORS.test(it.source)) {
			names.shift();
			dup.others.push(dup.source);
			Object.assign(dup, { title: it.title, source: it.source, link: it.link });
		}
		dup.others.push(...names.filter((n) => n !== dup.source && !dup.others.includes(n)));
	}
	return kept
		.sort((a, b) => b.time - a.time)
		.slice(0, MAX_ITEMS)
		.map(({ title, source, link, time, others }) => ({ title, source, link, time, others }));
}

function json(body, maxAge) {
	return new Response(JSON.stringify(body), {
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			'Cache-Control': `public, max-age=${maxAge}`,
		},
	});
}

// 画面に渡す形（others は件数にする）
function view(data) {
	const since = previousUpdate();
	return {
		updated: data.updated,
		items: data.items.map((it) => ({ ...it, others: it.others.length, isNew: it.time > since })),
	};
}

// 画面用の応答。ブラウザに長く残らないよう、保存は長くても10分にする
function reply(body) {
	return json(body, Math.min(RETRY_SEC, secondsToNextUpdate()));
}

// 集めた一覧（7日分）は KV に置いて全拠点で共有する。Cache API は拠点ごとの一時的な控え
export async function onRequestGet(context) {
	const cache = typeof caches !== 'undefined' ? caches.default : null;
	const kv = context.env?.HELI_NEWS;
	const { origin, hostname } = new URL(context.request.url);
	const freshKey = new Request(`${origin}/api/heli-news?v=fresh9`);
	const listKey = hostname === 'heli-coblog.com' ? 'list:production' : 'list:preview'; // 試作と本番を混ぜない

	const hit = cache ? await cache.match(freshKey) : null;
	if (hit) return reply(await hit.json());

	let saved = null;
	let readable = Boolean(kv);
	try {
		saved = kv ? await kv.get(listKey, 'json') : null;
	} catch {
		readable = false; // 読めなかったときは、少ない一覧で上書きしないよう書き込みもしない
	}

	const now = Date.now();
	const slotStart = currentUpdate(now);
	// Google から取れるまでは10分おきに取り直す。取れたら次の更新時刻まで取りに行かない
	const done = (d) => d?.googleAt >= slotStart;
	let data = saved;
	if (!done(saved) && !(saved?.triedAt > now - RETRY_SEC * 1000)) {
		const { raw, google } = await fetchAll();
		data = {
			updated: raw.length ? now : (saved?.updated ?? null),
			triedAt: now,
			googleAt: google ? now : (saved?.googleAt ?? 0),
			items: build([...(saved?.items || []), ...raw]),
		};
		if (readable) {
			context.waitUntil(kv.put(listKey, JSON.stringify(data), { expirationTtl: STALE_SEC }).catch(() => {}));
		}
	}

	const body = data.items.length ? view(data) : { updated: null, items: [], error: 'unavailable' };
	// まだ Google から取れていない間は、ほかの拠点で取れた分を早めに拾う
	const ttl = done(data) ? secondsToNextUpdate() : Math.min(SHARE_SEC, secondsToNextUpdate());
	if (cache) context.waitUntil(cache.put(freshKey, json(body, ttl)));
	return reply(body);
}
