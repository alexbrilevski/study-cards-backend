import {Request, Response} from "express";
import Card from "../../models/card";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest} from "../../../../shared/errors";
import {asString} from "../../../../shared/request";

// The owner can change any field. Other users can only append comments.
export const updateCard = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {card} = req.body;

    if (!card) throw badRequest("No card in the request body");
    const cardId = asString(card._id);
    const comments = asString(card.comments);
    if (!cardId) throw badRequest("No card id");

    const grade = isFinite(card.grade) ? +card.grade : undefined;
    const shots = isFinite(card.shots) && +card.shots >= 0 ? +card.shots : undefined;
    if (grade && (grade > 5 || grade < 0)) throw badRequest(`Invalid grade ${grade}, it must be between 0 and 5`);

    const oldCard = await Card.findById(cardId).exec();
    if (!oldCard) throw badRequest("Card not found");

    const isOwner = oldCard.user_id.equals(user._id);
    if (!isOwner && !comments) throw badRequest("Not your card");

    const update = isOwner
        ? {
            question: card.question || oldCard.question,
            answer: card.answer || oldCard.answer,
            type: card.type || oldCard.type,
            grade: grade || oldCard.grade,
            shots: shots || oldCard.shots,

            questionImg: card.questionImg || oldCard.questionImg || "",
            answerImg: card.answerImg || oldCard.answerImg || "",
            answerVideo: card.answerVideo || oldCard.answerVideo || "",
            questionVideo: card.questionVideo || oldCard.questionVideo || "",

            comments: comments || oldCard.comments || "",
        }
        : {comments: (oldCard.comments ? oldCard.comments + "\n" : "") + comments};

    const updatedCard = await Card.findByIdAndUpdate(cardId, update, {returnDocument: "after"}).exec();
    if (!updatedCard) throw badRequest("Not updated");

    res.status(200).json({updatedCard, ...tokenFields(user)});
};
