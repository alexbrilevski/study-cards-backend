import {Request, Response} from "express";
import User from "../../auth/models/user";
import {authUser, tokenFields} from "../../auth/helpers/authenticate";
import {badRequest} from "../../../shared/errors";
import {asString} from "../../../shared/request";
import {PUBLIC_USER_FIELDS} from "./getUsers";

export const getUser = async (req: Request, res: Response) => {
    const id = asString(req.query.id);
    if (!id) throw badRequest("No user id");

    const user = await User.findById(id).select(PUBLIC_USER_FIELDS).lean().exec();
    if (!user) throw badRequest("User not found");

    res.status(200).json({user, ...tokenFields(authUser(res))});
};
