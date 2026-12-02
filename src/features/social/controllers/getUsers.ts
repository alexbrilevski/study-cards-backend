import {Request, Response} from "express";
import User from "../../auth/models/user";
import {authUser, tokenFields} from "../../auth/helpers/authenticate";
import {asString, containsRegExp} from "../../../shared/request";

export const PUBLIC_USER_FIELDS = "_id email isAdmin name verified avatar publicCardPacksCount created updated";

export const getUsers = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {page, pageCount, min, max} = req.query;

    const baseFilter: Record<string, unknown> = {isDeleted: {$ne: true}};
    // Only admins may include blocked users.
    if (!(req.query.block && user.isAdmin)) baseFilter.isBlocked = {$ne: true};

    let pageF = page && +page || 1;
    const pageCountF = Math.min(pageCount && +pageCount || 4, 50);
    const sortUsersF = asString(req.query.sortUsers); // e.g. "0updated": "0" descending, "1" ascending

    const userMin = await User.findOne(baseFilter).sort({publicCardPacksCount: 1}).exec();
    const minF = userMin ? userMin.publicCardPacksCount : 0;
    const userMax = await User.findOne(baseFilter).sort({publicCardPacksCount: -1}).exec();
    const maxF = userMax ? userMax.publicCardPacksCount : minF;

    // Without sortUsers the list is sorted by "updated", oldest first.
    const sortName = sortUsersF.length > 2 ? sortUsersF.slice(1) : "updated";
    const direction = sortUsersF[0] === "0" ? -1 : 1;

    const filter = {
        name: containsRegExp(req.query.userName),
        publicCardPacksCount: {$gte: min && +min || minF, $lte: max && +max || maxF},
        ...baseFilter,
    };

    const users = await User.find(filter)
        .sort({[sortName]: direction})
        .skip(pageCountF * (pageF - 1))
        .limit(pageCountF)
        .select(PUBLIC_USER_FIELDS)
        .lean()
        .exec();

    const usersTotalCount = await User.countDocuments(filter).exec();
    if (pageCountF * (pageF - 1) > usersTotalCount) pageF = 1;

    res.status(200).json({
        users,
        page: pageF,
        pageCount: pageCountF,
        usersTotalCount,
        minPublicCardPacksCount: minF,
        maxPublicCardPacksCount: maxF,
        ...tokenFields(user),
    });
};
