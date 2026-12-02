import crypto from "crypto";
import mongoose from "mongoose";
import User from "../models/user";

const MINUTE = 1000 * 60;
const HOUR = MINUTE * 60;
const DAY = HOUR * 24;

const RESET_PASSWORD_TOKEN_TTL = 10 * MINUTE;
export const TOKEN_TTL = 3 * HOUR;
export const REMEMBER_ME_TOKEN_TTL = 7 * DAY;

export const randomToken = (): string => crypto.randomBytes(32).toString("hex");

export const tokenDeathTimeFor = (rememberMe: boolean): number =>
    Date.now() + (rememberMe ? REMEMBER_ME_TOKEN_TTL : TOKEN_TTL);

export const generateResetPasswordToken = async (userId: mongoose.Types.ObjectId) => {
    const resetPasswordToken = randomToken();

    await User.findByIdAndUpdate(
        userId,
        {resetPasswordToken, resetPasswordTokenDeathTime: Date.now() + RESET_PASSWORD_TOKEN_TTL},
    ).exec();

    return resetPasswordToken;
};

export const generateToken = (rememberMe: boolean): [string, number] => [randomToken(), tokenDeathTimeFor(rememberMe)];
