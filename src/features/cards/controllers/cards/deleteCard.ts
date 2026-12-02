import {Request, Response} from "express";
import Card from "../../models/card";
import CardsPack from "../../models/cardsPack";
import Grade from "../../models/grade";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest} from "../../../../shared/errors";
import {asString} from "../../../../shared/request";

export const deleteCard = async (req: Request, res: Response) => {
    const user = authUser(res);
    const id = asString(req.query.id);

    if (!id) throw badRequest("No card id");

    const card = await Card.findById(id).exec();
    if (!card) throw badRequest("Card not found");
    if (!card.user_id.equals(user._id)) throw badRequest("Not your card");

    const deletedCard = await Card.findByIdAndDelete(id).exec();
    if (!deletedCard) throw badRequest("Card not found");

    await Grade.deleteMany({card_id: deletedCard._id}).exec();

    const cardsCount = await Card.countDocuments({cardsPack_id: deletedCard.cardsPack_id}).exec();
    const updatedPack = await CardsPack.findByIdAndUpdate(
        deletedCard.cardsPack_id, {cardsCount}, {returnDocument: "after"},
    ).exec();
    if (!updatedPack) throw badRequest("Not updated");

    res.status(200).json({deletedCard, ...tokenFields(user)});
};
