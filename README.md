# svelte-dynamic-scroll · Svelte 5 版

Svelte 5.63.0、TypeScript、Vite で実装した双方向スクロールコンポーネント。リポジトリ直下でデモとライブラリを開発できます。Svelte 4 版からの移行には利用側の変更が必要です。

## 起動・検証

Node.js 22.20.0 と npm 11 で確認。npm ci のあとに npm run dev でデモを起動。npm run check で型検査、npm test で Chrome による Playwright テスト、npm run build で demo と配布用 dist を生成する。Chrome がない場合は npx playwright install chrome でインストールできる。

## 使用例

このプロジェクトの src 内から利用する例。パッケージを利用する場合は import 元を svelte-dynamic-scroll に変更。

~~~svelte
<script lang="ts">
  import { DynamicScroll } from './lib';
  const nextChunk = (last = -1) =>
    Array.from({ length: 20 }, (_, i) => last + i + 1);
</script>

<div style="height: 400px">
  <DynamicScroll {nextChunk}>
    {#snippet children({ value, index })}
      <p>{index} — {value}</p>
    {/snippet}
    {#snippet loading()}読み込み中…{/snippet}
    {#snippet failure(reason, retry)}
      <button onclick={retry}>再試行</button>
    {/snippet}
  </DynamicScroll>
</div>
~~~

## 移行と制約

- Svelte 4 の let:value、let:index と slot="loading" は上のスニペットに移行。読み込み表示はリストに挿入せず重ねて表示。
- nextChunk は末尾、previousChunk は先頭の値を受け取る。初回の空リストでは undefined。表示順の配列または Promise を返す。空配列はその方向の終端。データ元を切り替えるときは list を空にして #key で再生成する。
- 各項目は一意な id または値が必要。別のキーを使う場合は getKey を渡す。index は保持範囲内の番号。
- axis は y または x。親の高さを指定する。横では各項目の幅も指定する。bind:list と bind:scrollPosition に対応。scrollPosition は初期位置とスクロール結果の通知用。
- bufferSize の既定は無制限。双方向時のみ反対側を破棄する。画面内の件数と1回の取得件数の合計より大きくする。固定件数の DOM を再利用する仮想スクロールではない。
- triggerRangeRatio は表示領域に対する端の判定割合（既定 0.65）。maxRetryCountOnPreLoad は初期充填の追加回数（既定 20）。onScrollCallback はスクロールイベントを受け取る。
- デモのデータはローカル生成。旧 Storybook と SvelteKit の個別サンプルは Vite デモに置き換えた。

## 先読み

prefetch は既定で true。初期表示後、前後各1ページを並行取得する。取得中に追加位置まで進んだ場合も同じリクエストを使う。残りが表示領域の65%以下になると、進行方向のページをリストに反映し、さらに次のページを取得する。反対側を破棄すると古い先読みも無効になる。失敗はその方向のページを使うときに通知する。

bufferSize は表示リストの上限。先読み分は別に保持する。デモでは最大48件に加え、前後それぞれ最大12件。不要な通信を避けたい場合は prefetch={false} を指定する。従来の判定距離に戻す場合は triggerRangeRatio={0.1} も指定する。
