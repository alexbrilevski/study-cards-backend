import {Request, Response} from "express";
import User, {UserDocument} from "../../auth/models/user";
import {status400, status500} from "../../../shared/errors";
import {resCookie} from "../../../shared/cookies";
import {asString} from "../../../shared/request";

export const getUser = async (req: Request, res: Response, user: UserDocument) => {
    const id = asString(req.query.id);

    if (!id) status400(res, "No user id", user, 'getUser');

    else User.findById(id)
        .lean()
        .select('_id email isAdmin name verified avatar publicCardPacksCount created updated')
        .exec()
        .then(userF => {
            if (!userF) status400(res, "User not found", user, 'getUser/User.findById');

            else resCookie(res, user).status(200)
                .json({
                    user: userF,
                    token: user.token,
                    tokenDeathTime: user.tokenDeathTime,
                })
        })
        .catch(e => status500(res, e, user, 'getUser/User.findById'));
};
