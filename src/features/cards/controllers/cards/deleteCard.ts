import {Request, Response} from "express";
import {UserDocument} from "../../../auth/models/user";
import Card, {CardDocument} from "../../models/card";
import CardsPack, {CardsPackDocument} from "../../models/cardsPack";
import {status400, status500} from "../../../../shared/errors";
import {resCookie} from "../../../../shared/cookies";
import Grade from "../../models/grade";
import {asString} from "../../../../shared/request";

export const deleteCard = async (req: Request, res: Response, user: UserDocument) => {
    const id = asString(req.query.id);

    if (!id) status400(res, "No card id", user, "deleteCard");

    else Card.findById(id)
        .exec()
        .then((cardF: CardDocument | null) => {
            if (!cardF) status400(res, "Card not found", user, "deleteCard/Card.findById");

            else if (!cardF.user_id.equals(user._id))
                status400(res, "Not your card", user, "deleteCard");

            else Card.findByIdAndDelete(id)
                    .exec()
                    .then((card: CardDocument | null) => {
                        if (!card) status400(res, "Card not found", user,
                            "deleteCard/Card.findByIdAndDelete");

                        else {
                            Grade.deleteMany({card_id: card._id}).exec()
                                .catch(e => console.error("[deleteCard] grade cleanup failed", e));

                            Card.countDocuments({cardsPack_id: card.cardsPack_id})
                                .exec()
                                .then(cardsTotalCount => {

                                    CardsPack.findByIdAndUpdate(
                                        card.cardsPack_id,
                                        {cardsCount: cardsTotalCount},
                                        {returnDocument: "after"}
                                    )
                                        .exec()
                                        .then((updatedCardsPack: CardsPackDocument | null) => {
                                            if (!updatedCardsPack)
                                                status400(res, "Not updated", user, "deleteCard");

                                            else resCookie(res, user).status(200).json({
                                                deletedCard: card,
                                                token: user.token,
                                                tokenDeathTime: user.tokenDeathTime
                                            })
                                        })
                                        .catch(e =>
                                            status500(res, e, user, "deleteCard/CardsPack.findByIdAndUpdate"));
                                })
                                .catch(e => status500(res, e, user, "deleteCard/Card.count"));
                        }
                    })
                    .catch(e => status500(res, e, user, "deleteCard/Card.findByIdAndDelete"));
        })
        .catch(e => status500(res, e, user, "deleteCard/Card.findById"));
};
