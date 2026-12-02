import idMessages from "@/messages/id.json";
import enMessages from "@/messages/en.json";
import type { Locale } from "./i18n";

export type Messages = typeof idMessages;

export function getMessages(locale: Locale): Messages {
  return locale === "en" ? enMessages : idMessages;
}
