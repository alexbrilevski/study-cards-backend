import {Request, Response} from "express";
import Card from "../../models/card";
import Grade from "../../models/grade";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest} from "../../../../shared/errors";
import {asString} from "../../../../shared/request";

// Records an answer: the user's grade of the card becomes the average of all their answers.
export const updateGrade = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {grade} = req.body;
    const card_id = asString(req.body.card_id);

    if (!grade) throw badRequest("No grade in the request body");
    if (!card_id) throw badRequest("No card_id in the request body");

    const newGrade = isFinite(grade) ? +grade : undefined;
    if (!newGrade || newGrade > 5 || newGrade < 0) {
        throw badRequest(`Invalid grade ${newGrade}, it must be between 0 and 5`);
    }

    const card = await Card.findById(card_id).exec();
    if (!card) throw badRequest("Card not found");

    const oldGrade = await Grade.findOne({user_id: user._id, card_id}).exec();

    if (!oldGrade) {
        const createdGrade = await Grade.create({
            cardsPack_id: card.cardsPack_id,
            card_id: card._id,
            user_id: user._id,
            grade: newGrade,
            shots: 1,
            more_id: user._id,
        });
        res.status(201).json({updatedGrade: createdGrade, ...tokenFields(user)});
        return;
    }

    const shots = oldGrade.shots + 1;
    const updatedGrade = await Grade.findByIdAndUpdate(
        oldGrade._id,
        {grade: (oldGrade.grade * oldGrade.shots + newGrade) / shots, shots},
        {returnDocument: "after"},
    ).exec();
    if (!updatedGrade) throw badRequest("Not updated");

    res.status(200).json({updatedGrade, ...tokenFields(user)});
};
