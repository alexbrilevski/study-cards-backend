// Request values can be objects or arrays (JSON bodies, `?a[$ne]=x` query strings).
// Passing such values into Mongo filters allows operator injection, so they are reduced to strings first.
export const asString = (value: unknown): string => typeof value === "string" ? value : "";

export const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Case-insensitive "contains" filter for user-supplied search text.
export const containsRegExp = (value: unknown): RegExp => new RegExp(escapeRegExp(asString(value)), "i");
