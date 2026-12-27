<script lang="ts">
  import { DynamicScroll } from "./lib";
  let axis = $state<"x" | "y">("y");
  let list = $state<number[]>([]);
  let version = $state(0);
  let requests = $state(0);
  let fail = $state(false);
  let limited = $state(true);
  const names = [
    "Night Swim",
    "Sun Dial",
    "Paper Moon",
    "After Rain",
    "Low Tide",
    "Soft Focus",
    "New Terrain",
    "In Transit",
  ];
  const artists = [
    "Mira Ito",
    "Rook Ensemble",
    "Ken Oda",
    "Luma West",
    "Toni Ari",
    "Eli Parks",
    "Studio Grey",
    "Yura",
  ];
  const colors = [
    "#6563e7",
    "#fb683a",
    "#bfda52",
    "#ec95b2",
    "#339d95",
    "#fec357",
    "#647fae",
    "#ad8adc",
  ];
  const mod = (n: number) => ((n % 8) + 8) % 8;
  function reset() {
    list = [];
    requests = 0;
    version++;
  }
  async function page(first: number) {
    requests++;
    await new Promise((r) => setTimeout(r, 240));
    return Array.from({ length: 12 }, (_, i) => first + i);
  }
  async function simulateFailure(): Promise<number[]> {
    requests++;
    await new Promise((r) => setTimeout(r, 240));
    fail = false;
    throw Error("Offline");
  }
  const nextChunk = (n?: number) => page((n ?? -1) + 1);
  const previousChunk = (n?: number) => page((n ?? 0) - 12);
</script>

<main>
  <header>
    <strong><span>≋</span> Dynamic Scroll</strong><code>SVELTE 5.63</code>
  </header>
  <h1>スクロールで、次の12件へ。</h1>
  <p>前後の12件ずつを先読みし、端に着く前に追加します。</p>
  <section>
    <div class="tools">
      <div class="tabs">
        <button
          aria-pressed={axis === "y"}
          onclick={() => {
            axis = "y";
            reset();
          }}
        >
          ↕ 縦
        </button>
        <button
          aria-pressed={axis === "x"}
          onclick={() => {
            axis = "x";
            reset();
          }}
        >
          ↔ 横
        </button>
      </div>
      <label>
        <input
          type="checkbox"
          bind:checked={limited}
          onchange={() => reset()}
        /> 表示リストは48件まで
      </label>
      <button onclick={reset}>↺ リセット</button>
    </div>
    <div class={{ records: true, side: axis === "x" }}>
      {#key version}
        <DynamicScroll
          {axis}
          prefetch={!fail}
          nextChunk={fail ? simulateFailure : nextChunk}
          previousChunk={fail ? simulateFailure : previousChunk}
          bind:list
          bufferSize={limited ? 48 : -1}
          label="アルバム"
        >
          {#snippet children({ value })}
            <article>
              <small>
                #{String(value)
                  .padStart(4, "0")
                  .replace(/^0*(-)/, "-")}
              </small>
              <div
                class="cover"
                style:background={colors[mod(value)]}
                aria-hidden="true"
              >
                <svg viewBox="0 0 100 100">
                  <g transform={"rotate(" + (mod(value) * 31 + 15) + " 50 50)"}>
                    {#each Array(9) as _, j}<ellipse
                        cx={16 + j * 9}
                        cy="50"
                        rx={13 + mod(value)}
                        ry={34 + mod(value)}
                        stroke="#191929"
                        stroke-width="2"
                        fill="none"
                      />{/each}
                  </g>
                </svg>
              </div>
              <div class="name">
                <b>{names[mod(value)]}</b><span>
                  {artists[mod(value * 3 + Math.floor(value / 8))]}
                </span>
              </div>
              <time>{3 + (mod(value) % 4)}:{12 + mod(value) * 6}</time>
            </article>
          {/snippet}
          {#snippet loading()}<code>読み込み中…</code>{/snippet}
          {#snippet failure(_, retry)}<button onclick={retry}>
              再試行
            </button>{/snippet}
        </DynamicScroll>
      {/key}
    </div>
    <footer>
      <span>保持中 <b>{list.length}</b> 件</span><span>
        範囲 <b>{list[0] ?? "–"} … {list.at(-1) ?? "–"}</b>
      </span><span>リクエスト <b>{requests}</b> 回</span>
    </footer>
  </section>
  <button class="simulate" aria-pressed={fail} onclick={() => (fail = !fail)}>
    {fail ? "失敗の予約を解除" : "次の読み込み失敗を試す"}
  </button>
</main>

<style>
  :global(body) {
    margin: 0;
    background: #f4f5f8;
    color: #191929;
    font:
      15px system-ui,
      sans-serif;
  }
  main {
    max-width: 820px;
    margin: auto;
    padding: 32px 5vw;
  }
  header,
  .tools,
  footer,
  article,
  .tabs,
  label,
  strong {
    display: flex;
    align-items: center;
  }
  header,
  footer {
    justify-content: space-between;
  }
  strong {
    font-size: 19px;
    gap: 9px;
  }
  strong span,
  code {
    background: #302c51;
    color: white;
    border-radius: 8px;
    padding: 4px 9px;
  }
  header code {
    background: #e6e4fc;
    color: #5446b8;
    letter-spacing: 1px;
    font-size: 12px;
  }
  h1 {
    margin: 40px 0 8px;
    font-size: clamp(22px, 4vw, 36px);
  }
  p,
  .name span,
  small,
  time,
  .simulate {
    color: #626779;
  }
  p {
    margin: 0 0 24px;
    line-height: 1.7;
  }
  section {
    background: white;
    border-radius: 19px;
    box-shadow: 0 8px 35px #1615410a;
    border: 1px solid #dedfe8;
    overflow: hidden;
  }
  .tools,
  footer {
    gap: 12px;
    padding: 14px 20px;
    flex-wrap: wrap;
    font-size: 13px;
  }
  .tools {
    border-bottom: 1px solid #dddfea;
  }
  .tabs {
    background: #f1f1f6;
    padding: 3px;
    border-radius: 10px;
    margin-right: auto;
  }
  button {
    cursor: pointer;
    border: 0;
    background: white;
    padding: 8px 15px;
    border-radius: 8px;
    color: inherit;
    font: inherit;
  }
  button:hover {
    background: #eeedfa;
  }
  .tabs button {
    background: transparent;
  }
  button[aria-pressed="true"] {
    background: #584ad4;
    color: white;
  }
  input {
    accent-color: #584ad4;
  }
  .records {
    height: clamp(260px, 46vh, 500px);
  }
  article {
    margin: 0 22px;
    gap: 20px;
    height: 82px;
    border-bottom: 1px solid #eeeef2;
  }
  small,
  time,
  footer b {
    font: 14px monospace;
  }
  small {
    width: 52px;
  }
  .cover {
    width: 54px;
    overflow: hidden;
    border-radius: 7px;
    flex: none;
  }
  svg {
    display: block;
    width: 100%;
  }
  .name {
    flex: 1;
  }
  .name span {
    display: block;
    font-size: 13px;
    margin-top: 4px;
  }
  .side {
    height: 320px;
  }
  .side article {
    width: 190px;
    display: grid;
    grid-template-columns: 1fr auto;
    height: auto;
    margin: 24px 12px;
    gap: 10px;
    border: 0;
  }
  .side .cover {
    width: 100%;
    grid-column: 1/3;
    grid-row: 2;
  }
  .side time {
    grid-area: 1/2;
  }
  .side .name {
    grid-column: 1/3;
  }
  footer {
    border-top: 1px solid #dedfe8;
    background: #fafaff;
  }
  footer b {
    color: #5343c5;
    font-weight: bold;
  }
  .simulate {
    background: transparent;
    font-size: 13px;
    margin-top: 10px;
  }
  @media (max-width: 560px) {
    .tools,
    footer {
      padding: 10px;
      gap: 6px;
      font-size: 12px;
    }
    button {
      padding: 7px;
    }
    article {
      gap: 9px;
      margin: 0 10px;
    }
    small {
      width: 43px;
    }
    time,
    small,
    footer b {
      font-size: 12px;
    }
    .cover {
      width: 44px;
    }
    header code {
      font-size: 10px;
    }
  }
</style>
