import {Request, Response} from "express";
import User, {UserDocument, toPublicUser} from "../models/user";
import {status400, status500} from "../../../shared/errors";
import {resCookie} from "../../../shared/cookies";
import {asString} from "../../../shared/request";

export const updateUser = async (req: Request, res: Response, user: UserDocument) => {
    const name = asString(req.body.name);
    const avatar = asString(req.body.avatar);

    if (!name && !avatar) {
        status400(res, "No name or avatar in the request body", user, "updateUser");
        return;
    }

    try {
        const updatedUser = await User.findByIdAndUpdate(
            user._id,
            {
                name: name || user.name,
                avatar: avatar || user.avatar,
            },
            {returnDocument: "after"}
        ).exec();

        if (!updatedUser) status500(res, new Error("User was not updated"), user, "updateUser");
        else resCookie(res, user).status(200).json({
            updatedUser: toPublicUser(updatedUser),
            token: user.token,
            tokenDeathTime: user.tokenDeathTime,
        });
    } catch (e) {
        status500(res, e, user, "updateUser");
    }
};
