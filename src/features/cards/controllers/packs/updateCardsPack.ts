import {Request, Response} from "express";
import {UserDocument} from "../../../auth/models/user";
import CardsPack, {CardsPackDocument} from "../../models/cardsPack";
import {status400, status500} from "../../../../shared/errors";
import {resCookie} from "../../../../shared/cookies";
import {asString} from "../../../../shared/request";

export const updateCardsPack = async (req: Request, res: Response, user: UserDocument) => {
    const {cardsPack} = req.body;
    const packId = asString(cardsPack && cardsPack._id);

    if (!cardsPack)
        status400(res, "No cardsPack in the request body", user, "updateCardsPack");
    else if (!packId)
        status400(res, "No cardsPack id", user, "updateCardsPack");

    else {
        const nameF = cardsPack.name || undefined;
        const pathF = cardsPack.path || undefined;
        const typeF = cardsPack.type || undefined;
        const gradeF = isFinite(cardsPack.grade) ? +cardsPack.grade : undefined;
        const shotsF = isFinite(cardsPack.shots) && +cardsPack.shots >= 0 ? +cardsPack.shots : undefined;

        if (gradeF && (gradeF > 5 || gradeF < 0)) status400(res,
            `Invalid grade ${gradeF}, it must be between 0 and 5`, user,
            "updateCardsPack");

        else CardsPack.findById(packId)
            .exec()
            .then((oldCardsPack: CardsPackDocument | null) => {
                if (!oldCardsPack) status400(res, "CardsPack not found", user, "updateCardsPack");

                else if (!oldCardsPack.user_id.equals(user._id)) status400(res, "Not your cardsPack", user,
                    "updateCardsPack");

                else CardsPack.findByIdAndUpdate(
                    packId,
                    {
                        private: cardsPack.private === undefined ? oldCardsPack.private : cardsPack.private,
                        name: nameF || oldCardsPack.name,
                        path: pathF || oldCardsPack.path,
                        type: typeF || oldCardsPack.type,
                        grade: gradeF || oldCardsPack.grade,
                        shots: shotsF || oldCardsPack.shots,
                        deckCover: cardsPack.deckCover === undefined ? oldCardsPack.deckCover : cardsPack.deckCover,
                    },
                    {returnDocument: "after"}
                )
                    .exec()
                    .then((updatedCardsPack: CardsPackDocument | null) => {
                        if (!updatedCardsPack) status400(res, "Not updated", user, "updateCardsPack");

                        else resCookie(res, user).status(200).json({
                            updatedCardsPack,
                            token: user.token,
                            tokenDeathTime: user.tokenDeathTime,
                        });
                    })
                    .catch(e => status500(res, e, user, "updateCardsPack/CardsPack.findByIdAndUpdate"));
            })
            .catch(e => status500(res, e, user, "updateCardsPack/CardsPack.findById"));
    }
};
