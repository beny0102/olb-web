export type MessageValues = Record<string, string | number>;

/** Flat catalog keyed by semantic names such as `portal.header.home`. */
export type MessageCatalog = Record<string, string>;

export type Translate = (key: string, values?: MessageValues) => string;

export interface I18n {
  locale: import("./config").Locale;
  t: Translate;
}
