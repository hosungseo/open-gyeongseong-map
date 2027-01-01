/**
 * Short accounts from books of 1913-1938, each tied to one page image of the National Diet Library (records.json),
 * and the public offices listed in a survey of 1927 (facilities1927.json, made by scripts/facilities1927.mjs).
 */
import facilities from "./facilities1927.json";
import records from "./records.json";
import type { Lang } from "./words";

export type Note = { id: string; book: string; koma: number; ko: string; ja: string; en: string; dongs?: string[]; cls?: string[]; topic?: string };
export type Book = { title: string; year: number; pid: string };
export type Facility = [kind: string, name: string, address: string, koma: number];

export const NOTES: Note[] = records.notes;
export const notesForDong = (name: string) => NOTES.filter((x) => x.dongs?.includes(name));
export const notesForClass = (cls: string) => NOTES.filter((x) => x.cls?.includes(cls));
export const notesForTopic = (topic: string) => NOTES.filter((x) => x.topic === topic);
export const bookOf = (key: string) => (records.books as unknown as Record<string, [string, string, number, string]>)[key];
export const pageOf = (pid: string, koma: number) => `https://dl.ndl.go.jp/pid/${pid}/1/${koma}`;
export const textOf = (x: Note, lang: Lang) => x[lang];
const KINDS = records.kinds as unknown as Record<string, [string, string, string]>;
export const kindOf = (kind: string, lang: Lang) => KINDS[kind][lang === "ko" ? 0 : lang === "ja" ? 1 : 2];
export const FACILITIES = facilities as unknown as Record<string, Facility[] | undefined>;
/** The 1927 survey the facility list is copied from. */
export const SURVEY_1927 = "toshi27";
