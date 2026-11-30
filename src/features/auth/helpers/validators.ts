import {Request, Response} from "express";

export const emailRegExp = /^[\w][\w-.]*@[\w-]+\.[a-z]{2,7}$/i;

export const emailValidator = (email: unknown): email is string =>
    typeof email === "string" && emailRegExp.test(email);

export const passwordValidator = (password: unknown): password is string =>
    typeof password === "string" && password.length > 7;

export const validateAuth = (req: Request, res: Response): boolean => {
    const isEmailValid = emailValidator(req.body.email);
    const isPassValid = passwordValidator(req.body.password);

    if (!isEmailValid || !isPassValid) {
        res.status(400).json({
            error: "Invalid email or password. The password must be at least 8 characters long",
            isEmailValid,
            isPassValid,
        });
        return false;
    }
    return true;
};
