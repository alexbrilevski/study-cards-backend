import {badRequest} from "../../../shared/errors";

export const emailRegExp = /^[\w][\w-.]*@[\w-]+\.[a-z]{2,7}$/i;

export const emailValidator = (email: unknown): email is string =>
    typeof email === "string" && emailRegExp.test(email);

export const passwordValidator = (password: unknown): password is string =>
    typeof password === "string" && password.length > 7;

// Returns the email and password from the request body, or throws a 400 error.
export const validCredentials = (body: {email?: unknown, password?: unknown}) => {
    const {email, password} = body;
    const isEmailValid = emailValidator(email);
    const isPassValid = passwordValidator(password);

    if (!isEmailValid || !isPassValid) {
        throw badRequest("Invalid email or password. The password must be at least 8 characters long",
            {isEmailValid, isPassValid});
    }
    return {email: email as string, password: password as string};
};
