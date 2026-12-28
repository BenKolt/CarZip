import {
  List,
  ChartPie,
  CodeXml,
  Wrench,
  Fuel,
  BookOpen,
  CarFront,
  Images,
  Activity,
  SlidersHorizontal,
  FolderOpen,
  CalendarDays,
} from "lucide-react";

export const pageFromHash = () =>
  /^#tab[1-6]$/.test(location.hash) ? Number(location.hash.slice(-1)) : 0;
export const tabs = [
    "Обзор",
    "Бортжурнал",
    "Финансы",
    "Галерея",
    "Диагностика",
    "Доработки",
    "Файлы",
  ],
  icons = [CarFront, BookOpen, ChartPie, Images, Activity, List, FolderOpen];
export const marks = [
  Fuel,
  Wrench,
  Wrench,
  SlidersHorizontal,
  CodeXml,
  BookOpen,
  CalendarDays,
];
