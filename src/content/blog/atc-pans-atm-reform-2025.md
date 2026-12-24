---
title: '令和7年8月7日適用——管制業務処理規程改正のATC用語変更まとめ（PANS-ATM統一）'
description: '2025年8月7日、航空保安業務処理規程第５管制業務処理規程が改正された。SID/STARの承認と速度の関係の明確化と、ICAO PANS-ATMに準拠したトランスポンダー用語への変更が柱。パイロット視点で変更点を整理する。'
pubDate: '2025-08-07'
updatedDate: '2026-12-24'
category: '最近の変更点'
heroImage: '../../assets/posts/atc-pans-atm-reform-2025-hero.jpg'
---

> <strong>〔訂正・2026年12月24日〕</strong>「CLIMB VIA SID」「DESCEND VIA STAR」「CLEARED FOR … APPROACH VIA …」を<strong>新設の用語と書いていたのは誤り</strong>でした。新旧対照表では、いずれも改正前からある用語です。このとき新しく入ったのは、<strong>公示された速度がいつまで有効かを示す「注」</strong>のほうでした。新旧対照表で全項目を確かめ直し、1章とまとめの表を書き直しました。

令和7年8月7日、**航空保安業務処理規程第５管制業務処理規程**が改正された。

今回の改正は大きく2本柱に分かれる。①SID/STARを経由した飛行中の高度・速度制限の扱いを明確にする規定の整備、②ICAO PANS-ATMに規定された用語への統一——だ。

特に②は、これまで使い慣れてきたスコーク用語が複数変わるため、パイロットとして把握しておきたい。

---

## 1. SID/STAR 経由飛行における高度・速度の扱い

### CLIMB VIA SID / DESCEND VIA STAR——用語はそのまま、「注」が増えた

飛行中に管制官があらためて高度を指定したり、直行などで経路を変えたりするとき、SID・STARに公示された高度制限や速度に従って飛んでほしい場面で使う用語だ。**用語そのものは改正前からある**。今回変わったのは、その後ろに付く注だった。

| 場面 | 用語 |
|---|---|
| SID の制限に従って上昇させる場合 | **CLIMB VIA SID TO [altitude]** |
| STAR の制限に従って降下させる場合 | **DESCEND VIA STAR TO [altitude]** |

**例文：**
- `Recleared direct TAURA, climb via SID to 13,000.`
- `Cleared via RUTAS T ARRIVAL, descend via STAR to 11,000.`（DAIYA ARRIVAL の廃止に伴い、例文が差し替えられた）

### この指示を受けたときの航空機の義務

注は次の3つになった。注1が新設、注2は後半が書き足された。

- 注1（**新設**）：(a)または(b)の指示後は、その後の**経路変更の有無にかかわらず**、航空機は当該指示に係るSID/STAR に公示された速度に従って飛行する（レーダー誘導で通過しないフィックスに係るものを除く）。
- 注2（**後半を追加**）：速度調整を行っている航空機に(a)(b)を指示した場合、改めて速度指示をしない限り、速度調整は**自動的に終了**し、SID/STARに公示された速度に従って飛行する。
- 注3（従来の注2）：航空機に(b)を指示した場合、降下のタイミングはパイロットに任せる。

### STAR経由の進入許可

STARを経由して到着機に進入許可を出すときの用語も、改正前から変わっていない。

★ **CLEARED FOR ([type of approach]) APPROACH VIA [STAR name].**  
（日本語では「〔STARの名称〕経由（〔計器進入方式の種類〕）進入を許可します。」）

この許可を受けた航空機は、航空路・RNAV5経路・直行経路の最低経路高度と、**STARに公示された高度制限・速度に従って降下し、進入**する。

新しく入ったのは、次の2つの注だ。

- STARを承認されたら、航空機は**そのSTARに公示された速度に従って飛ぶ**。別に速度調整の指示（STARの承認前に出たものを含む）があれば、**指示された速度が優先**される
- 進入開始高度を指定したあとで進入許可が出た場合も、別の速度調整がない限り、**STARに公示された速度に従って飛ぶ**

ただし RNAV1 として指定された STAR を承認する場合は、レーダー業務が提供できる場合に限る（これも従来どおり）。

---

## 2. トランスポンダー用語の PANS-ATM 統一

今回の改正で最もパイロットに影響するのが、**スコーク関連用語の変更**だ。いずれも「PANS-ATMに規定された用語への改正」として整理されており、国際標準フレーズへの統一が目的。

### 位置確認のIDENT指示

| 現行 | 改正後 |
|---|---|
| IDENT FOR POSITION CONFIRMATION | **SQUAWK IDENT FOR POSITION CONFIRMATION** |
| SQUAWK [code] AND IDENT | **SQUAWK [code] (AND) IDENT** |
| IDENT | **SQUAWK IDENT** |

「IDENT」だけだったフレーズが「SQUAWK IDENT」に統一される。コードと組み合わせる場合も AND の扱いが明記される形となる。

### コードのリセット・確認

| 現行 | 改正後 |
|---|---|
| RECYCLE [code] | **RESET SQUAWK [code]** |
| CONFIRM YOU ARE SQUAWKING [code] | **CONFIRM SQUAWK [code]** |

コードの再設定は「RECYCLE」から「RESET SQUAWK」へ。確認要求は「CONFIRM YOU ARE SQUAWKING」から「CONFIRM SQUAWK」へ変更される。

使う場面も分けられた。**画面にコードが出ないときは RESET SQUAWK、出ているコードが指定と違うときは CONFIRM SQUAWK**。改正前は、違うコードのときも、まず再設定を指示し、それでも変わらなければ確認する、という順番だった。

### Mode C（高度スクォーク）

| 現行 | 改正後 |
|---|---|
| SQUAWK ALTITUDE | **SQUAWK CHARLIE** |
| STOP ALTITUDE SQUAWK（例文では後ろに mode C wrong indication） | **STOP SQUAWK CHARLIE WRONG INDICATION** |

「ALTITUDE」という機能名称による呼称から、「CHARLIE」（Mode Cを指す音声変換文字）を使ったPANS-ATM標準表現への変更。

### ハイジャックコード（7500）確認

| 現行 | 改正後 |
|---|---|
| CONFIRM YOU ARE SQUAWKING 7500 | **CONFIRM SQUAWK 7500** |

コード確認の統一形式に合わせた変更。

---

## 3. そのほかの修正

DAIYA ARRIVAL・Y108・LAKES ARRIVALなどのSTAR・経路が廃止されているため、規程内の**例文が差し替え**られた。

---

## ヘリパイロットとして思うこと

「IDENT」「SQUAWK ALTITUDE」「RECYCLE」は長年の慣れがあるだけに、切り替えには少し意識が必要だ。

特に「SQUAWK ALTITUDE」→「SQUAWK CHARLIE」は、チャーリーがMode Cを表すという知識が改めて求められる。PANS-ATMの標準フレーズとして世界的に使われているものへの統一という意味では合理的な方向性だ。

SID/STARの「CLIMB VIA」「DESCEND VIA」の注の追加は、固定翼で特に関係が深い変更だが、ヘリコプターもSTARを飛ぶ場面があれば同様に適用される。**経路変更後も速度制限が継続する**という点（注1）は特に押さえておきたい。

---

## まとめ

| 変更箇所 | 現行フレーズ | 改正後フレーズ |
|---|---|---|
| SID上昇（制限に従う） | CLIMB VIA SID TO [alt] | 用語は同じ。公示速度についての注を追加 |
| STAR降下（制限に従う） | DESCEND VIA STAR TO [alt] | 用語は同じ。公示速度についての注を追加 |
| STAR経由進入許可 | CLEARED FOR ... APPROACH VIA [STAR] | 用語は同じ |
| IDENT指示 | IDENT | **SQUAWK IDENT** |
| Mode C起動 | SQUAWK ALTITUDE | **SQUAWK CHARLIE** |
| Mode C停止（誤表示） | STOP ALTITUDE SQUAWK | **STOP SQUAWK CHARLIE WRONG INDICATION** |
| コードリセット | RECYCLE [code] | **RESET SQUAWK [code]** |
| コード確認 | CONFIRM YOU ARE SQUAWKING [code] | **CONFIRM SQUAWK [code]** |
| 7500確認 | CONFIRM YOU ARE SQUAWKING 7500 | **CONFIRM SQUAWK 7500** |

スコーク関連は、いずれも「PANS-ATM に規定された用語への改正」という位置づけで、日本の管制用語をICAO国際標準に揃える流れの一環だ。受信側のパイロットとして、新フレーズに耳を慣らしておきたい。

---

*出典：[【航空局】「R7.8.7適用_航空保安業務処理規程の一部(SID/STARの承認と速度の関係に係る規定等)改正」について（公益社団法人日本航空機操縦士協会）](https://www.japa.or.jp/11013)*

*ヒーロー画像：「Ssr coelpin」by Charly Whisky / [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ssr_coelpin.jpg) / CC BY-SA 3.0*

---

### 関連記事

- [【令和8年3月19日施行】滑走路占有監視支援機能に「警報」が追加——羽田事故から続く対策強化を解説](/blog/runway-occupancy-awareness-2026/)
- [第５管制業務処理規程に新設された用語——新旧対照表から読む令和8年3月改正](/blog/runway-occupancy-5th-regulation-terms-2026/)
