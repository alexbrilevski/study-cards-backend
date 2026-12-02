import {Request, Response} from "express";
import bCrypt from "bcrypt";
import User from "../models/user";
import {passwordValidator} from "../helpers/validators";
import {badRequest, unauthorized} from "../../../shared/errors";
import {asString} from "../../../shared/request";

export const setNewPassword = async (req: Request, res: Response) => {
    const {password} = req.body;
    const resetPasswordToken = asString(req.body.resetPasswordToken);

    if (!passwordValidator(password)) throw badRequest("Invalid password. It must be at least 8 characters long");
    if (!resetPasswordToken) throw badRequest("No resetPasswordToken in the request");

    const user = await User.findOne({resetPasswordToken}).exec();
    if (!user || !user.resetPasswordTokenDeathTime || user.resetPasswordTokenDeathTime < Date.now()) {
        throw unauthorized("Invalid or expired reset token");
    }

    // The reset token is single-use. Existing sessions are ended as well.
    await User.findByIdAndUpdate(user._id, {
        password: await bCrypt.hash(password, 10),
        verified: true,
        $unset: {resetPasswordToken: 1, resetPasswordTokenDeathTime: 1, token: 1, tokenDeathTime: 1},
    }).exec();

    res.status(200).json({info: "New password set"});
};
