import {Request, Response} from "express";
import User, {UserDocument} from "../../auth/models/user";
import {status500} from "../../../shared/errors";
import {resCookie} from "../../../shared/cookies";
import {asString, containsRegExp} from "../../../shared/request";

export const getUsers = async (req: Request, res: Response, user: UserDocument) => {
    const {page, pageCount, min, max} = req.query;
    const findF: any = {
        isDeleted: {$ne: true}
    }
    // Only admins may include blocked users.
    if (!(req.query.block && user.isAdmin)) {
        findF.isBlocked = {$ne: true}
    }

    let pageF = page && +page || 1;
    const pageCountF = Math.min(pageCount && +pageCount || 4, 50);
    const sortUsersF = asString(req.query.sortUsers); // e.g. "0updated": "0" descending, "1" ascending

    User.findOne(findF)
        .sort({publicCardPacksCount: 1})
        .exec()
        .then((userMin: UserDocument | null) => {
            const minF = userMin ? userMin.publicCardPacksCount : 0;

            User.findOne(findF)
                .sort({publicCardPacksCount: -1}).exec()
                .then((userMax: UserDocument | null) => {
                    const maxF = userMax ? userMax.publicCardPacksCount : minF;

                    const sortName: any = sortUsersF && sortUsersF.length > 2 ? sortUsersF.slice(1) : 'updated';
                    const direction = sortName ? (sortUsersF[0] === '0' ? -1 : 1) : -1;

                    const findBase = {
                        name: containsRegExp(req.query.userName),
                        publicCardPacksCount: {$gte: min && +min || minF, $lte: max && +max || maxF},
                        ...findF,
                    };

                    User.find(findBase)
                        .sort({[sortName]: direction})
                        .skip(pageCountF * (pageF - 1))
                        .limit(pageCountF)
                        .lean()
                        .select('_id email isAdmin name verified avatar publicCardPacksCount created updated')
                        .exec()
                        .then(users => {

                            User.countDocuments(findBase)
                                .exec()
                                .then(usersTotalCount => {
                                    if (pageCountF * (pageF - 1) > usersTotalCount) pageF = 1;

                                    resCookie(res, user).status(200)
                                        .json({
                                            users,
                                            page: pageF, pageCount: pageCountF, usersTotalCount,
                                            minPublicCardPacksCount: minF, maxPublicCardPacksCount: maxF,
                                            token: user.token,
                                            tokenDeathTime: user.tokenDeathTime,
                                        })
                                })
                                .catch(e => status500(res, e, user, 'getUsers/User.count'))
                        })
                        .catch(e => status500(res, e, user, 'getUsers/User.find'))
                })
                .catch(e => status500(res, e, user, 'getUsers/User.findOne/max'))
        })
        .catch(e => status500(res, e, user, 'getUsers/User.findOne/min'))
};
