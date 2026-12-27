import {
  List,
  Coins,
  CodeXml,
  Wrench,
  Fuel,
  BookOpen,
  House,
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
  icons = [House, BookOpen, Coins, Images, Activity, List, FolderOpen],
  navLabels = [
    "Обзор",
    "Журнал",
    "Финансы",
    "Галерея",
    "Логи",
    "Доработки",
    "Файлы",
  ];
export const marks = [
  Fuel,
  Wrench,
  Wrench,
  SlidersHorizontal,
  CodeXml,
  BookOpen,
  CalendarDays,
];
export const CAR = import.meta.env.BASE_URL + "images/alpine-phone.webp",
  WIDE = import.meta.env.BASE_URL + "images/alpine-wide.webp";
