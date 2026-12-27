<script lang="ts" generics="T">
  import { onMount, tick, type Snippet } from "svelte";
  import type { ChunkExtractor } from "./index.js";
  type Props = {
    nextChunk?: ChunkExtractor<T>;
    previousChunk?: ChunkExtractor<T>;
    axis?: "x" | "y";
    bufferSize?: number;
    prefetch?: boolean;
    triggerRangeRatio?: number;
    maxRetryCountOnPreLoad?: number;
    list?: T[];
    scrollPosition?: number;
    onScrollCallback?: (event: UIEvent) => void;
    children: Snippet<[{ value: T; index: number }]>;
    loading?: Snippet;
    failure?: Snippet<[unknown, () => void]>;
    label?: string;
    getKey?: (value: T) => unknown;
  };
  let {
    nextChunk,
    previousChunk,
    axis = "y",
    bufferSize = -1,
    prefetch = true,
    triggerRangeRatio = 0.65,
    maxRetryCountOnPreLoad = 20,
    list = $bindable([]),
    scrollPosition = $bindable(),
    onScrollCallback,
    children,
    loading,
    failure,
    label = "Items",
    getKey = (value: T) => (value as { id?: unknown } | null)?.id ?? value,
  }: Props = $props();
  let el: HTMLUListElement;
  let horizontal = $derived(axis === "x");
  let busy = $state(false);
  let error = $state.raw<{ reason: unknown; prev: boolean } | null>(null);
  let stopped = false,
    ready = false,
    start = false,
    end = false;
  const position = () => (horizontal ? el.scrollLeft : el.scrollTop);
  const viewport = () => (horizontal ? el.clientWidth : el.clientHeight);
  const extent = () => (horizontal ? el.scrollWidth : el.scrollHeight);
  function move(to: number) {
    if (horizontal) el.scrollLeft = to;
    else el.scrollTop = to;
    scrollPosition = position();
  }
  function offset(i: number) {
    const rect = el.children[i]?.getBoundingClientRect();
    return rect ? (horizontal ? rect.left : rect.top) : 0;
  }
  // Cache one page per edge. A foreground request can join a pending read.
  type Pending = {
    edge: T | undefined;
    source: ChunkExtractor<T>;
    result: Promise<T[]>;
  };
  const pending = new Map<boolean, Pending>();
  function warm(prev: boolean) {
    const source = prev ? previousChunk : nextChunk;
    if (
      !prefetch ||
      !source ||
      stopped ||
      !ready ||
      error ||
      !list.length ||
      (prev ? start : end)
    )
      return;
    const edge = prev ? list[0] : list.at(-1);
    const saved = pending.get(prev);
    if (saved?.source === source && Object.is(saved.edge, edge)) return;
    const result = Promise.resolve().then(() => source(edge));
    // Report failures only when that direction is requested.
    void result.catch(() => {});
    pending.set(prev, { edge, source, result });
  }
  async function load(prev: boolean) {
    const fetchPage = prev ? previousChunk : nextChunk;
    if (!fetchPage || busy || stopped || (prev ? start : end)) return false;
    busy = true;
    try {
      const snapshot = list;
      const edge = prev ? list[0] : list.at(-1);
      const saved = pending.get(prev);
      pending.delete(prev);
      const hit =
        prefetch && saved?.source === fetchPage && Object.is(saved.edge, edge);
      const page = await (hit ? saved.result : fetchPage(edge));
      if (stopped || snapshot !== list) return false;
      if (!page.length) {
        if (prev) start = true;
        else end = true;
        return false;
      }
      // Track a retained row across both insertion and eviction, including variable sizes.
      const merged = prev ? [...page, ...list] : [...list, ...page];
      const limit =
        previousChunk && nextChunk && bufferSize > 0
          ? Math.floor(bufferSize)
          : Infinity;
      const drop = Math.max(0, merged.length - limit);
      const oldIndex = prev ? 0 : drop;
      const keep = oldIndex < list.length && (!prev || page.length < limit);
      const before = offset(oldIndex);
      if (drop) {
        pending.delete(!prev);
        if (prev) end = false;
        else start = false;
      }
      list = prev ? merged.slice(0, limit) : merged.slice(drop);
      await tick();
      if (stopped) return false;
      if (keep) move(position() + offset(prev ? page.length : 0) - before);
      else move(prev ? extent() : 0);
      warm(prev);
      return true;
    } catch (reason) {
      if (!stopped) error = { reason, prev };
      return false;
    } finally {
      busy = false;
    }
  }
  async function preload() {
    ready = false;
    for (const prev of [false, true]) {
      for (let i = 0; i <= maxRetryCountOnPreLoad; i++) {
        if (stopped || error) return;
        if (!(await load(prev)) || stopped || extent() > viewport()) break;
      }
    }
    ready = true;
    warm(false);
    warm(true);
  }
  function retry() {
    if (!error) return;
    const prev = error.prev;
    error = null;
    if (ready) void load(prev);
    else void preload();
  }
  function scroll(event: Event) {
    if (!ready) return;
    const at = position(),
      delta = at - (scrollPosition ?? 0);
    scrollPosition = at;
    onScrollCallback?.(event as UIEvent);
    if (busy || error) return;
    if (delta) warm(delta < 0);
    const range = viewport() * triggerRangeRatio;
    if (delta < 0 && at <= range) void load(true);
    if (delta > 0 && extent() - viewport() - at <= range) void load(false);
  }
  onMount(() => {
    const initial = scrollPosition;
    void preload().then(() => {
      if (!stopped) move(initial ?? position());
    });
    const resize = new ResizeObserver(() => {
      if (ready && !busy && !error && extent() <= viewport()) void preload();
    });
    resize.observe(el);
    return () => {
      stopped = true;
      pending.clear();
      resize.disconnect();
    };
  });
</script>

<div class="frame">
  <ul
    bind:this={el}
    class={{ horizontal }}
    onscroll={scroll}
    aria-label={label}
    aria-busy={busy}
  >
    {#each list as value, index (getKey(value))}
      <li>{@render children({ value, index })}</li>
    {/each}
  </ul>
  {#if busy && loading}<div class="status" role="status">
      {@render loading()}
    </div>{/if}
  {#if error}
    <div class="status" role="alert">
      {#if failure}{@render failure(error.reason, retry)}{:else}<button
          onclick={retry}
        >
          Retry
        </button>{/if}
    </div>
  {/if}
</div>

<style>
  .frame {
    position: relative;
    width: 100%;
    height: 100%;
  }
  ul {
    height: 100%;
    width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
    overflow: hidden auto;
    overflow-anchor: none;
    overscroll-behavior: contain;
  }
  .horizontal {
    display: flex;
    overflow: auto hidden;
  }
  li {
    flex: none;
    display: flow-root;
  }
  .status {
    position: absolute;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    white-space: nowrap;
  }
</style>
