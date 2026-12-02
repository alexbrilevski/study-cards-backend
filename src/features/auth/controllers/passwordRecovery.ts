import {Request, Response} from "express";
import User, {UserDocument} from "../models/user";
import {FRONTEND_URL} from "../../../config";
import {sendMail} from "../helpers/mailer";
import {emailValidator} from "../helpers/validators";
import {generateResetPasswordToken} from "../helpers/generateToken";
import {sendServerError} from "../../../shared/errors";

const resetPasswordEmail = (link: string) =>
    "<div>" +
    "<p>To set a new password, open this link (valid for 10 minutes):</p>" +
    `<p><a href="${link}">${link}</a></p>` +
    "<p>If you didn't request a password reset, ignore this email.</p>" +
    "</div>";

// The email body is built on the server. Client-supplied HTML or sender addresses are not accepted,
// otherwise the endpoint could be used to send arbitrary emails from the app's address.
export const passwordRecovery = async (req: Request, res: Response) => {
    const {email} = req.body;

    if (!emailValidator(email)) {
        res.status(400).json({error: "Invalid email address", email});
        return;
    }

    try {
        const user: UserDocument | null = await User.findOne({email}).exec();

        if (!user) {
            res.status(404).json({error: "Email address not found", email});
            return;
        }

        const resetPasswordToken = await generateResetPasswordToken(user._id);
        const link = `${FRONTEND_URL}/#/create-new-password/${resetPasswordToken}`;

        const answer = await sendMail(email, "Password recovery", resetPasswordEmail(link));

        res.status(200).json({
            info: "Sent",
            success: Boolean(answer.accepted && answer.accepted.length > 0),
        });
    } catch (e) {
        sendServerError(res, e, "passwordRecovery");
    }
};
