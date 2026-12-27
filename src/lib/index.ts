export { default as DynamicScroll } from "./DynamicScroll.svelte";
export type ChunkExtractor<T> = (edge?: T) => T[] | Promise<T[]>;
