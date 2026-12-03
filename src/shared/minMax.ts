import {Model} from "mongoose";

// The smallest and largest value of a numeric field among the matching documents, in one query.
// Returns 0 for both when nothing matches. Aggregations do not cast, so ids in the filter must be ObjectIds.
export const minMax = async <T>(model: Model<T>, filter: Record<string, unknown>, field: string) => {
    const [range] = await model.aggregate<{min: number, max: number}>([
        {$match: filter},
        {$group: {_id: null, min: {$min: "$" + field}, max: {$max: "$" + field}}},
    ]).exec();
    return range ? {min: range.min, max: range.max} : {min: 0, max: 0};
};
