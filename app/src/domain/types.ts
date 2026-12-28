import type { FuelChoice } from "./fuel";
export type Doc = { path: string; name: string; size?: number; added?: string };
export type Entry = {
  change?: Change;
  grade?: string;
  rate?: number;
  order?: {
    cause: string;
    work: string;
    number: string;
    shop: string;
    docs: Doc[];
    costs?: { labor: number; parts: number };
  };
  id: string;
  title: string;
  date: string;
  km: number;
  type: string;
  sum: number;
  litres: number;
  full: boolean;
  note: string;
};
export type Data = Extra & {
  km: number;
  rows: Entry[];
  photos: string[];
  target: number;
  task: string;
};
export type Item = { id: string; name: string; last: number; interval: number };
export type Wish = {
  id: string;
  name: string;
  price: number;
  url: string;
  image: string;
};
export type Extra = {
  documents?: Doc[];
  targetStart?: number;
  fuelSource?: FuelChoice;
  prices?: Record<string, number>;
  items?: Item[];
  wishes?: Wish[];
  purchase?: string;
  initial?: number;
};
export type Change = {
  area: string;
  code: string;
  before: string;
  after: string;
  retired: boolean;
};
