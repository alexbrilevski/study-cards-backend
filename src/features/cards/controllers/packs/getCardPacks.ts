import {Request, Response} from "express";
import {UserDocument} from "../../../auth/models/user";
import CardsPack, {CardsPackDocument} from "../../models/cardsPack";
import {status500} from "../../../../shared/errors";
import {resCookie} from "../../../../shared/cookies";
import {asString, containsRegExp} from "../../../../shared/request";

export const getCardPacks = async (req: Request, res: Response, user: UserDocument) => {
    const {page, pageCount, min, max} = req.query;

    const baseFilter: Record<string, any> = {isDeleted: {$ne: true}};
    // Only admins may include blocked packs.
    if (!(req.query.block && user.isAdmin)) baseFilter.isBlocked = {$ne: true};

    let pageF = page && +page || 1;
    const pageCountF = Math.min(pageCount && +pageCount || 4, 50);
    const sortPacksF = asString(req.query.sortPacks); // e.g. "0updated": "0" descending, "1" ascending
    const user_idF = asString(req.query.user_id);

    const userFilter = user_idF ? {user_id: user_idF, ...baseFilter} : baseFilter;

    try {
        // Card count range of the packs in the current scope, used as the default min/max filter.
        const packMin: CardsPackDocument | null = await CardsPack.findOne(userFilter).sort({cardsCount: 1}).exec();
        const minF = packMin ? packMin.cardsCount : 0;
        const packMax: CardsPackDocument | null = await CardsPack.findOne(userFilter).sort({cardsCount: -1}).exec();
        const maxF = packMax ? packMax.cardsCount : minF;

        const sortName = sortPacksF.length > 2 ? sortPacksF.slice(1) : "";
        const sort: Record<string, 1 | -1> = sortName ? {[sortName]: sortPacksF[0] === "0" ? -1 : 1} : {updated: -1};

        const isOwnPacks = !!user_idF && user._id.equals(user_idF);
        const filter = {
            ...(user_idF ? {user_id: user_idF} : {}),
            name: containsRegExp(req.query.packName),
            cardsCount: {$gte: min && +min || minF, $lte: max && +max || maxF},
            ...(isOwnPacks ? {} : {private: false}),
            ...baseFilter,
        };

        const cardPacksTotalCount = await CardsPack.countDocuments(filter).exec();
        if (pageCountF * (pageF - 1) > cardPacksTotalCount) pageF = 1;

        const cardPacks = await CardsPack.find(filter)
            .sort(sort)
            .skip(pageCountF * (pageF - 1))
            .limit(pageCountF)
            .lean()
            .exec();

        resCookie(res, user).status(200).json({
            cardPacks,
            page: pageF,
            pageCount: pageCountF,
            cardPacksTotalCount,
            minCardsCount: minF,
            maxCardsCount: maxF,
            token: user.token,
            tokenDeathTime: user.tokenDeathTime,
        });
    } catch (e) {
        status500(res, e, user, "getCardPacks");
    }
};
