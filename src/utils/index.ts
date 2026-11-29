export * from './base';
export * from './dom';
export * from './format';
export * from './lib';
export * from './tronclass';
export * from './type';

export const clamp = (v: number, min: number, max: number) => {
  return Math.max(min, Math.min(max, v));
};

export const rand = (min: number, max: number) => {
  return min + Math.random() * (max - min);
};

export const pick = <T>(arr: T[]) => {
  return arr[Math.floor(Math.random() * arr.length)];
};

export const toArray = <T>(value: T | readonly T[] | null | undefined): T[] =>
  !value ? [] : Array.isArray(value) ? [...value] : [value as T];
