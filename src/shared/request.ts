// Request values can be objects or arrays (JSON bodies, repeated query parameters).
// Passing such values into Mongo filters allows operator injection, so they are reduced to strings first.
export const asString = (value: unknown): string => typeof value === "string" ? value : "";

export const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Case-insensitive "contains" filter for user-supplied search text.
export const containsRegExp = (value: unknown): RegExp => new RegExp(escapeRegExp(asString(value)), "i");

// A number from a query value, or the fallback when it is missing, invalid or 0.
export const numberOr = (value: unknown, fallback: number): number => Number(asString(value)) || fallback;

// `page` (default 1) and `pageCount` (default 4, optionally capped) from the query string.
export const parsePagination = (query: Record<string, unknown>, maxPageCount = Infinity) => ({
    page: numberOr(query.page, 1),
    pageCount: Math.min(numberOr(query.pageCount, 4), maxPageCount),
});

// Falls back to the first page when the requested page is past the end.
export const pageWithinTotal = (page: number, pageCount: number, total: number): number =>
    pageCount * (page - 1) > total ? 1 : page;

// Sort parameters are a direction digit and a field name: "0updated" sorts descending, "1updated" ascending.
export const parseSort = (value: unknown): {field: string, direction: 1 | -1} | undefined => {
    const sort = asString(value);
    if (sort.length <= 2) return undefined;
    return {field: sort.slice(1), direction: sort[0] === "0" ? -1 : 1};
};

// Adds _id as the last sort key, in the direction of the previous one. Without it, items with equal values
// come back in any order, so with pagination an item can appear on two pages or on none.
export const withTieBreaker = (order: Record<string, 1 | -1>): Record<string, 1 | -1> => {
    if ("_id" in order) return order;
    const directions = Object.values(order);
    return {...order, _id: directions.length ? directions[directions.length - 1] : 1};
};
