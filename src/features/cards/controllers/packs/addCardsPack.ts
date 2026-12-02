import {Request, Response} from "express";
import User, {UserDocument} from "../../../auth/models/user";
import CardsPack, {CardsPackDocument} from "../../models/cardsPack";
import {status400, status500} from "../../../../shared/errors";
import {resCookie} from "../../../../shared/cookies";

export const addCardsPack = async (req: Request, res: Response, user: UserDocument) => {
    const {cardsPack} = req.body;

    if (!cardsPack)
        status400(res, "No cardsPack in the request body", user, "addCardsPack");

    else {
        const nameF = cardsPack.name || "no Name";
        const pathF = cardsPack.path || "/def";
        const typeF = cardsPack.type || "pack";
        const gradeF = isFinite(cardsPack.grade) ? +cardsPack.grade : 0;
        const shotsF = isFinite(cardsPack.shots) ? +cardsPack.shots : 0;

        if (gradeF > 5 || gradeF < 0) status400(res,
            `Invalid grade ${gradeF}, it must be between 0 and 5`,
            user, "addCardsPack");

        else CardsPack.create({
            user_id: user._id,
            user_name: user.name,
            private: !!cardsPack.private,

            name: nameF,
            path: pathF,
            grade: gradeF,
            shots: shotsF,

            deckCover: cardsPack.deckCover,
            cardsCount: 0,

            type: typeF,
            rating: 0,

            more_id: user._id,

            created: new Date(),

            updated: new Date(),
        })
            .then((newCardsPack: CardsPackDocument) => {
                CardsPack.countDocuments({user_id: user._id, private: false})
                    .exec()
                    .then(cardPacksTotalCount => {

                        User.findByIdAndUpdate(
                            user._id,
                            {publicCardPacksCount: cardPacksTotalCount},
                            {returnDocument: "after"}
                        )
                            .exec()
                            .then((updatedUser: UserDocument | null) => {
                                if (!updatedUser) status400(res, "Not updated", user, "addCardsPack");

                                else resCookie(res, user).status(201).json({
                                    newCardsPack,
                                    token: user.token,
                                    tokenDeathTime: user.tokenDeathTime,
                                });
                            })
                            .catch(e => status500(res, e, user, "addCardsPack/User.findByIdAndUpdate"));
                    })
                    .catch(e => status500(res, e, user, "addCardsPack/CardsPack.count"));
            })
            .catch(e => status500(res, e, user, "addCardsPack/CardsPack.create"));
    }
};
