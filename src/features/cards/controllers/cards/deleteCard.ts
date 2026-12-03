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

    const {matchedCount} = await CardsPack.updateOne({_id: deletedCard.cardsPack_id}, {$inc: {cardsCount: -1}}).exec();
    if (!matchedCount) throw badRequest("Not updated");

    res.status(200).json({deletedCard, ...tokenFields(user)});
};
