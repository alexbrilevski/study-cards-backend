import {Request, Response} from "express";
import CardsPack from "../../models/cardsPack";
import {updatePublicCardPacksCount} from "../../helpers/publicCardPacksCount";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest} from "../../../../shared/errors";
import {asString} from "../../../../shared/request";

export const updateCardsPack = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {cardsPack} = req.body;

    if (!cardsPack) throw badRequest("No cardsPack in the request body");
    const packId = asString(cardsPack._id);
    if (!packId) throw badRequest("No cardsPack id");

    const grade = isFinite(cardsPack.grade) ? +cardsPack.grade : undefined;
    const shots = isFinite(cardsPack.shots) && +cardsPack.shots >= 0 ? +cardsPack.shots : undefined;
    if (grade && (grade > 5 || grade < 0)) throw badRequest(`Invalid grade ${grade}, it must be between 0 and 5`);

    const oldPack = await CardsPack.findById(packId).exec();
    if (!oldPack) throw badRequest("CardsPack not found");
    if (!oldPack.user_id.equals(user._id)) throw badRequest("Not your cardsPack");

    const updatedCardsPack = await CardsPack.findByIdAndUpdate(
        packId,
        {
            private: cardsPack.private === undefined ? oldPack.private : cardsPack.private,
            name: cardsPack.name || oldPack.name,
            path: cardsPack.path || oldPack.path,
            type: cardsPack.type || oldPack.type,
            grade: grade || oldPack.grade,
            shots: shots || oldPack.shots,
            deckCover: cardsPack.deckCover === undefined ? oldPack.deckCover : cardsPack.deckCover,
        },
        {returnDocument: "after"},
    ).exec();
    if (!updatedCardsPack) throw badRequest("Not updated");

    // Making a pack private or public changes the owner's count of public packs.
    if (updatedCardsPack.private !== oldPack.private) await updatePublicCardPacksCount(user._id);

    res.status(200).json({updatedCardsPack, ...tokenFields(user)});
};
