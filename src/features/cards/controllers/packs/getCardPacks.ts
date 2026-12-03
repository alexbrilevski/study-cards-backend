import {Request, Response} from "express";
import mongoose from "mongoose";
import CardsPack from "../../models/cardsPack";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest} from "../../../../shared/errors";
import {minMax} from "../../../../shared/minMax";
import {asString, containsRegExp, numberOr, pageWithinTotal, parsePagination, parseSort, withTieBreaker} from "../../../../shared/request";

export const getCardPacks = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {page: requestedPage, pageCount} = parsePagination(req.query, 50);
    const sort = parseSort(req.query.sortPacks);
    const user_id = asString(req.query.user_id);
    if (user_id && !mongoose.Types.ObjectId.isValid(user_id)) throw badRequest("Invalid user_id");

    const baseFilter: Record<string, unknown> = {isDeleted: {$ne: true}};
    // Only admins may include blocked packs.
    if (!(req.query.block && user.isAdmin)) baseFilter.isBlocked = {$ne: true};

    const scopeFilter = user_id ? {user_id: new mongoose.Types.ObjectId(user_id), ...baseFilter} : baseFilter;

    // Card count range of the packs in the current scope, used as the default min/max filter.
    const {min: minCardsCount, max: maxCardsCount} = await minMax(CardsPack, scopeFilter, "cardsCount");

    const isOwnPacks = !!user_id && user._id.equals(user_id);
    const filter = {
        ...(user_id ? {user_id} : {}),
        name: containsRegExp(req.query.packName),
        cardsCount: {$gte: numberOr(req.query.min, minCardsCount), $lte: numberOr(req.query.max, maxCardsCount)},
        ...(isOwnPacks ? {} : {private: false}),
        ...baseFilter,
    };

    const cardPacksTotalCount = await CardsPack.countDocuments(filter).exec();
    const page = pageWithinTotal(requestedPage, pageCount, cardPacksTotalCount);

    const cardPacks = await CardsPack.find(filter)
        .sort(withTieBreaker(sort ? {[sort.field]: sort.direction} : {updated: -1}))
        .skip(pageCount * (page - 1))
        .limit(pageCount)
        .lean()
        .exec();

    res.status(200).json({
        cardPacks,
        page,
        pageCount,
        cardPacksTotalCount,
        minCardsCount,
        maxCardsCount,
        ...tokenFields(user),
    });
};
