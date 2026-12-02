import {Request, Response} from "express";
import User, {UserDocument} from "../../../auth/models/user";
import CardsPack, {CardsPackDocument} from "../../models/cardsPack";
import {status400, status500} from "../../../../shared/errors";
import {resCookie} from "../../../../shared/cookies";
import Card from "../../models/card";
import Grade from "../../models/grade";
import {asString} from "../../../../shared/request";

export const deleteCardsPack = async (req: Request, res: Response, user: UserDocument) => {
    const id = asString(req.query.id);

    if (!id) status400(res, "No cardsPack id", user, "deleteCardsPack");

    else CardsPack.findById(id)
        .exec()
        .then((cardsPackF: CardsPackDocument | null) => {
            if (!cardsPackF) status400(res, "CardsPack not found", user,
                "deleteCardsPack/CardsPack.findById");

            else if (!cardsPackF.user_id.equals(user._id))
                status400(res, "Not your cardsPack", user, "deleteCardsPack");

            else CardsPack.findByIdAndDelete(id)
                    .exec()
                    .then((cardsPack: CardsPackDocument | null) => {
                        if (!cardsPack) status400(res, "CardsPack not found", user,
                            "deleteCardsPack/CardsPack.findByIdAndDelete");

                        else {
                            // Remove the pack contents so no orphaned cards or grades are left.
                            Promise.all([
                                Card.deleteMany({cardsPack_id: cardsPack._id}).exec(),
                                Grade.deleteMany({cardsPack_id: cardsPack._id}).exec(),
                            ]).catch(e => console.error("[deleteCardsPack] cleanup failed", e));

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
                                            if (!updatedUser)
                                                status400(res, "Not updated", user, "deleteCardsPack");

                                            else resCookie(res, user).status(200).json({
                                                deletedCardsPack: cardsPack,
                                                token: user.token,
                                                tokenDeathTime: user.tokenDeathTime,
                                            })
                                        })
                                        .catch(e =>
                                            status500(res, e, user, "deleteCardsPack/User.findByIdAndUpdate"));
                                })
                                .catch(e => status500(res, e, user, "deleteCardsPack/CardsPack.count"));
                        }
                    })
                    .catch(e => status500(res, e, user, "deleteCardsPack/CardsPack.findByIdAndDelete"));
        })
        .catch(e => status500(res, e, user, "deleteCardsPack/CardsPack.findById"));
};
