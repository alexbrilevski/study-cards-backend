import {Request, Response} from "express";
import CardsPack from "../../models/cardsPack";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {asString, containsRegExp, numberOr, pageWithinTotal, parsePagination, parseSort} from "../../../../shared/request";

export const getCardPacks = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {page: requestedPage, pageCount} = parsePagination(req.query, 50);
    const sort = parseSort(req.query.sortPacks);
    const user_id = asString(req.query.user_id);

    const baseFilter: Record<string, unknown> = {isDeleted: {$ne: true}};
    // Only admins may include blocked packs.
    if (!(req.query.block && user.isAdmin)) baseFilter.isBlocked = {$ne: true};

    const scopeFilter = user_id ? {user_id, ...baseFilter} : baseFilter;

    // Card count range of the packs in the current scope, used as the default min/max filter.
    const packMin = await CardsPack.findOne(scopeFilter).sort({cardsCount: 1}).exec();
    const minCardsCount = packMin ? packMin.cardsCount : 0;
    const packMax = await CardsPack.findOne(scopeFilter).sort({cardsCount: -1}).exec();
    const maxCardsCount = packMax ? packMax.cardsCount : minCardsCount;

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
        .sort(sort ? {[sort.field]: sort.direction} : {updated: -1})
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
