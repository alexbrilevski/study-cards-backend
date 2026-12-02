import {Request, Response} from "express";
import User, {UserDocument} from "../models/user";
import bCrypt from "bcrypt";
import {passwordValidator} from "../helpers/validators";
import {sendServerError} from "../../../shared/errors";
import {asString} from "../../../shared/request";

export const setNewPassword = async (req: Request, res: Response) => {
    const {password} = req.body;
    const resetPasswordToken = asString(req.body.resetPasswordToken);

    if (!passwordValidator(password)) {
        res.status(400).json({error: "Invalid password. It must be at least 8 characters long"});
        return;
    }
    if (!resetPasswordToken) {
        res.status(400).json({error: "No resetPasswordToken in the request"});
        return;
    }

    try {
        const user: UserDocument | null = await User.findOne({resetPasswordToken}).exec();

        if (!user || !user.resetPasswordTokenDeathTime || user.resetPasswordTokenDeathTime < Date.now()) {
            res.status(401).json({error: "Invalid or expired reset token"});
            return;
        }

        // The reset token is single-use. Existing sessions are ended as well.
        await User.findByIdAndUpdate(user._id, {
            password: await bCrypt.hash(password, 10),
            verified: true,
            $unset: {resetPasswordToken: 1, resetPasswordTokenDeathTime: 1, token: 1, tokenDeathTime: 1},
        }).exec();

        res.status(200).json({info: "New password set"});
    } catch (e) {
        sendServerError(res, e, "setNewPassword");
    }
};
