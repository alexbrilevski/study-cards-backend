import {Request, Response} from "express";
import {UserDocument} from "../../../auth/models/user";
import CardsPack, {CardsPackDocument} from "../../models/cardsPack";
import Card, {CardDocument} from "../../models/card";
import {status400, status500} from "../../../../shared/errors";
import {resCookie} from "../../../../shared/cookies";
import {asString} from "../../../../shared/request";

export const addCard = async (req: Request, res: Response, user: UserDocument) => {
    const {card} = req.body;
    const cardsPack_idF = asString(card && card.cardsPack_id);

    if (!card) status400(res, "No card in the request body", user, "addCard");
    else if (!cardsPack_idF)
        status400(res, "No cardsPack_id in card", user, "addCard");

    else CardsPack.findById(cardsPack_idF)
        .exec()
        .then((oldCardsPack: CardsPackDocument | null) => {

            if (!oldCardsPack)
                status400(res, "CardsPack not found", user, "addCard");

            else if (!oldCardsPack.user_id.equals(user._id))
                status400(res, "Not your cardsPack", user, "addCard");

            else {
                const answerF = card.answer || "no answer";
                const questionF = card.question || "no question";
                const typeF = card.type || "card";
                const gradeF = isFinite(card.grade) ? +card.grade : 0;
                const shotsF = isFinite(card.shots) ? +card.shots : 0;

                if (gradeF > 5 || gradeF < 0)
                    status400(res, `Invalid grade ${gradeF}, it must be between 0 and 5`,
                        user, "addCard");

                else Card.create({
                    cardsPack_id: cardsPack_idF,
                    user_id: user._id,

                    answer: answerF,
                    question: questionF,
                    grade: gradeF,
                    shots: shotsF,

                    questionImg: card.questionImg,
                    answerImg: card.answerImg,
                    answerVideo: card.answerVideo,
                    questionVideo: card.questionVideo,

                    comments: "",
                    type: typeF,
                    rating: 0,
                    more_id: user._id,
                    created: new Date(),
                    updated: new Date(),
                })
                    .then((newCard: CardDocument) => {

                        Card.countDocuments({cardsPack_id: cardsPack_idF})
                            .exec()
                            .then(cardsTotalCount => {

                                CardsPack.findByIdAndUpdate(
                                    cardsPack_idF,
                                    {cardsCount: cardsTotalCount},
                                    {returnDocument: "after"}
                                )
                                    .exec()
                                    .then((updatedCardsPack: CardsPackDocument | null) => {
                                        if (!updatedCardsPack)
                                            status400(res, "Not updated", user, "addCard");

                                        else resCookie(res, user).status(201).json({
                                            newCard,
                                            token: user.token,
                                            tokenDeathTime: user.tokenDeathTime
                                        });
                                    })
                                    .catch(e => status500(res, e, user, "addCard/CardsPack.findByIdAndUpdate"));
                            })
                            .catch(e => status500(res, e, user, "addCard/Card.count"));
                    })
                    .catch(e => status500(res, e, user, "addCard/Card.create"));
            }
        })
        .catch(e => status500(res, e, user, "addCard/CardsPack.findById"));
};
