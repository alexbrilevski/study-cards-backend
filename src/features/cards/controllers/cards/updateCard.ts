import {Request, Response} from "express";
import {UserDocument} from "../../../auth/models/user";
import Card, {CardDocument} from "../../models/card";
import {status400, status500} from "../../../../shared/errors";
import {resCookie} from "../../../../shared/cookies";
import {asString} from "../../../../shared/request";

export const updateCard = async (req: Request, res: Response, user: UserDocument) => {
    const {card} = req.body;
    const cardId = asString(card && card._id);
    const comments = asString(card && card.comments);

    if (!card) status400(res, "No card in the request body", user, "updateCard");
    else if (!cardId) status400(res, "No card id", user, "updateCard");

    else {
        const questionF = card.question || undefined;
        const answerF = card.answer || undefined;
        const typeF = card.type || undefined;
        const gradeF = isFinite(card.grade) ? +card.grade : undefined;
        const shotsF = isFinite(card.shots) && +card.shots >= 0 ? +card.shots : undefined;

        if (gradeF && (gradeF > 5 || gradeF < 0)) status400(res,
            `Invalid grade ${gradeF}, it must be between 0 and 5`, user, "updateCard");

        else Card.findById(cardId)
            .exec()
            .then((oldCard: CardDocument | null) => {
                if (!oldCard)
                    status400(res, "Card not found", user, "updateCard");

                else if (!oldCard.user_id.equals(user._id) && !comments)
                    status400(res, "Not your card", user, "updateCard");

                else {
                    let update: any = {comments: oldCard.comments};
                    if (!user._id.equals(oldCard.user_id))
                        update.comments = (update.comments ? update.comments + "\n" : "") + comments;

                    else {
                        update = {
                            question: questionF || oldCard.question,
                            answer: answerF || oldCard.answer,
                            type: typeF || oldCard.type,
                            grade: gradeF || oldCard.grade,
                            shots: shotsF || oldCard.shots,

                            questionImg: card.questionImg || oldCard.questionImg || "",
                            answerImg: card.answerImg || oldCard.answerImg || "",
                            answerVideo: card.answerVideo || oldCard.answerVideo || "",
                            questionVideo: card.questionVideo || oldCard.questionVideo || "",

                            comments: comments || oldCard.comments || ""
                        };
                    }

                    Card.findByIdAndUpdate(
                        cardId,
                        update,
                        {returnDocument: "after"}
                    )
                        .exec()
                        .then((updatedCard: CardDocument | null) => {
                            if (!updatedCard) status400(res, "Not updated", user, "updateCard");

                            else resCookie(res, user).status(200).json({
                                updatedCard,
                                token: user.token,
                                tokenDeathTime: user.tokenDeathTime
                            })
                        })
                        .catch(e => status500(res, e, user, "updateCard/Card.findByIdAndUpdate"));
                }
            })
            .catch(e => status500(res, e, user, "updateCard/Card.findById"));
    }
};
