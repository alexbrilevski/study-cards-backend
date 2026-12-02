import {Request, Response} from "express";
import User, {toPublicUser} from "../models/user";
import {authUser, tokenFields} from "../helpers/authenticate";
import {badRequest} from "../../../shared/errors";
import {asString} from "../../../shared/request";

export const updateUser = async (req: Request, res: Response) => {
    const user = authUser(res);
    const name = asString(req.body.name);
    const avatar = asString(req.body.avatar);

    if (!name && !avatar) throw badRequest("No name or avatar in the request body");

    const updatedUser = await User.findByIdAndUpdate(
        user._id,
        {name: name || user.name, avatar: avatar || user.avatar},
        {returnDocument: "after"},
    ).exec();
    if (!updatedUser) throw new Error("User was not updated");

    res.status(200).json({updatedUser: toPublicUser(updatedUser), ...tokenFields(user)});
};
