declare module '*?inline&hot' {
  const src: string;
  export default src;
  /** Registers `fn` to run with the fresh css on every hot update; returns an unsubscribe. No-op in production. */
  export const onCssHot: (fn: (css: string) => void) => () => void;
}
