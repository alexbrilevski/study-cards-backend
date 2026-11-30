import nodeMailer from "nodemailer";
import {MAIL_FROM, MAIL_PASS, MAIL_USER} from "../../../config";

// Gmail requires an app password: https://support.google.com/accounts/answer/185833
const transporter = nodeMailer.createTransport({
    service: "gmail",
    auth: {
        user: MAIL_USER,
        pass: MAIL_PASS,
    },
});

export const sendMail = (to: string, subject: string, html: string) =>
    transporter.sendMail({from: MAIL_FROM, to, subject, html});
