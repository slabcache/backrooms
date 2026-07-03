import { Random } from '@shared/types.ts';

export const random_int = (rng: Random, min: number, max: number): number => {
  return Math.floor(rng() * (max - min + 1)) + min;
};

export const random_choice = <T>(random: Random, values: T[]): T => {
  return values[random_int(random, 0, values.length - 1)];
};
