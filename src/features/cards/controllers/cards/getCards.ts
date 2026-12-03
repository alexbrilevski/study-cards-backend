import {Request, Response} from "express";
import mongoose, {PipelineStage} from "mongoose";
import Card from "../../models/card";
import CardsPack from "../../models/cardsPack";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest, forbidden} from "../../../../shared/errors";
import {
    asString, containsRegExp, numberOr, pageWithinTotal, parsePagination, parseSort, withTieBreaker,
} from "../../../../shared/request";

type SortOrder = Record<string, 1 | -1>;

// Grades are per user: "0grade" sorts ascending and "1grade" descending, the reverse of other fields.
// This is kept as it was for the frontend. Equal grades are ordered by update time: newest first for "0grade",
// oldest first for "1grade". _id decides between cards with equal values.
const cardsSortOrder = (sortCards: unknown): SortOrder => {
    const sort = parseSort(sortCards);
    if (!sort) return withTieBreaker({updated: -1});
    if (sort.field === "grade") {
        return withTieBreaker(sort.direction === -1 ? {grade: 1, updated: -1} : {grade: -1, updated: 1});
    }
    return withTieBreaker({[sort.field]: sort.direction});
};

export const getCards = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {page: requestedPage, pageCount} = parsePagination(req.query);
    const cardsPack_id = asString(req.query.cardsPack_id);

    if (!mongoose.Types.ObjectId.isValid(cardsPack_id)) throw badRequest("Invalid cardsPack_id");

    const pack = await CardsPack.findById(cardsPack_id).exec();
    if (!pack) throw badRequest("CardsPack not found");
    if (pack.private && !pack.user_id.equals(user._id)) throw forbidden("This CardsPack is private");

    // Cards of the pack with the current user's grade and shots (the card's own values if not graded yet),
    // filtered by text and grade range.
    const matchingCards: PipelineStage[] = [
        {
            $match: {
                cardsPack_id: pack._id,
                question: containsRegExp(req.query.cardQuestion),
                answer: containsRegExp(req.query.cardAnswer),
            },
        },
        {
            $lookup: {
                from: "grades",
                localField: "_id",
                foreignField: "card_id",
                pipeline: [{$match: {user_id: user._id}}, {$project: {grade: 1, shots: 1}}],
                as: "userGrade",
            },
        },
        {
            $set: {
                grade: {$ifNull: [{$first: "$userGrade.grade"}, "$grade"]},
                shots: {$ifNull: [{$first: "$userGrade.shots"}, "$shots"]},
            },
        },
        {$unset: "userGrade"},
        {$match: {grade: {$gte: numberOr(req.query.min, 0), $lte: numberOr(req.query.max, 6)}}},
    ];

    const findPage = async (page: number) => {
        const [result] = await Card.aggregate<{total: Array<{count: number}>, cards: unknown[]}>([
            ...matchingCards,
            {
                $facet: {
                    total: [{$count: "count"}],
                    cards: [{$sort: cardsSortOrder(req.query.sortCards)}, {$skip: pageCount * (page - 1)}, {$limit: pageCount}],
                },
            },
        ]).exec();
        return {cards: result.cards, total: result.total.length ? result.total[0].count : 0};
    };

    let {cards, total} = await findPage(requestedPage);
    const page = pageWithinTotal(requestedPage, pageCount, total);
    if (page !== requestedPage) ({cards, total} = await findPage(page));

    res.status(200).json({
        cards,
        packUserId: pack.user_id,
        packName: pack.name,
        packPrivate: pack.private,
        packDeckCover: pack.deckCover,
        packCreated: pack.created,
        packUpdated: pack.updated,
        page,
        pageCount,
        cardsTotalCount: total,
        minGrade: 0,
        maxGrade: 6,
        ...tokenFields(user),
    });
};
