import {Request, Response} from "express";
import User from "../../auth/models/user";
import {authUser, tokenFields} from "../../auth/helpers/authenticate";
import {minMax} from "../../../shared/minMax";
import {containsRegExp, numberOr, pageWithinTotal, parsePagination, parseSort, withTieBreaker} from "../../../shared/request";

export const PUBLIC_USER_FIELDS = "_id email isAdmin name verified avatar publicCardPacksCount created updated";

export const getUsers = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {page: requestedPage, pageCount} = parsePagination(req.query, 50);
    // Without sortUsers the list is sorted by "updated", oldest first.
    const sort = parseSort(req.query.sortUsers) || {field: "updated", direction: 1};

    const baseFilter: Record<string, unknown> = {isDeleted: {$ne: true}};
    // Only admins may include blocked users.
    if (!(req.query.block && user.isAdmin)) baseFilter.isBlocked = {$ne: true};

    const {min: minPublicCardPacksCount, max: maxPublicCardPacksCount} =
        await minMax(User, baseFilter, "publicCardPacksCount");

    const filter = {
        name: containsRegExp(req.query.userName),
        publicCardPacksCount: {
            $gte: numberOr(req.query.min, minPublicCardPacksCount),
            $lte: numberOr(req.query.max, maxPublicCardPacksCount),
        },
        ...baseFilter,
    };

    const usersTotalCount = await User.countDocuments(filter).exec();
    const page = pageWithinTotal(requestedPage, pageCount, usersTotalCount);

    const users = await User.find(filter)
        .sort(withTieBreaker({[sort.field]: sort.direction}))
        .skip(pageCount * (page - 1))
        .limit(pageCount)
        .select(PUBLIC_USER_FIELDS)
        .lean()
        .exec();

    res.status(200).json({
        users,
        page,
        pageCount,
        usersTotalCount,
        minPublicCardPacksCount,
        maxPublicCardPacksCount,
        ...tokenFields(user),
    });
};
