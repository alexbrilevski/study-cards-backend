import {Request, Response} from "express";
import CardsPack from "../../models/cardsPack";
import Card from "../../models/card";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest} from "../../../../shared/errors";
import {asString} from "../../../../shared/request";

export const addCard = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {card} = req.body;

    if (!card) throw badRequest("No card in the request body");
    const cardsPack_id = asString(card.cardsPack_id);
    if (!cardsPack_id) throw badRequest("No cardsPack_id in card");

    const pack = await CardsPack.findById(cardsPack_id).exec();
    if (!pack) throw badRequest("CardsPack not found");
    if (!pack.user_id.equals(user._id)) throw badRequest("Not your cardsPack");

    const grade = isFinite(card.grade) ? +card.grade : 0;
    const shots = isFinite(card.shots) ? +card.shots : 0;
    if (grade > 5 || grade < 0) throw badRequest(`Invalid grade ${grade}, it must be between 0 and 5`);

    const newCard = await Card.create({
        cardsPack_id,
        user_id: user._id,

        answer: card.answer || "no answer",
        question: card.question || "no question",
        grade,
        shots,

        questionImg: card.questionImg,
        answerImg: card.answerImg,
        answerVideo: card.answerVideo,
        questionVideo: card.questionVideo,

        comments: "",
        type: card.type || "card",
        rating: 0,
        more_id: user._id,
    });

    const cardsCount = await Card.countDocuments({cardsPack_id}).exec();
    const updatedPack = await CardsPack.findByIdAndUpdate(cardsPack_id, {cardsCount}, {returnDocument: "after"}).exec();
    if (!updatedPack) throw badRequest("Not updated");

    res.status(201).json({newCard, ...tokenFields(user)});
};
