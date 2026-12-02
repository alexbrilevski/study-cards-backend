import {Request, Response} from "express";
import User from "../../../auth/models/user";
import CardsPack from "../../models/cardsPack";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest} from "../../../../shared/errors";

export const addCardsPack = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {cardsPack} = req.body;

    if (!cardsPack) throw badRequest("No cardsPack in the request body");

    const grade = isFinite(cardsPack.grade) ? +cardsPack.grade : 0;
    const shots = isFinite(cardsPack.shots) ? +cardsPack.shots : 0;
    if (grade > 5 || grade < 0) throw badRequest(`Invalid grade ${grade}, it must be between 0 and 5`);

    const newCardsPack = await CardsPack.create({
        user_id: user._id,
        user_name: user.name,
        private: !!cardsPack.private,

        name: cardsPack.name || "no Name",
        path: cardsPack.path || "/def",
        grade,
        shots,

        deckCover: cardsPack.deckCover,
        cardsCount: 0,

        type: cardsPack.type || "pack",
        rating: 0,

        more_id: user._id,
    });

    const publicCardPacksCount = await CardsPack.countDocuments({user_id: user._id, private: false}).exec();
    const updatedUser = await User.findByIdAndUpdate(user._id, {publicCardPacksCount}, {returnDocument: "after"}).exec();
    if (!updatedUser) throw badRequest("Not updated");

    res.status(201).json({newCardsPack, ...tokenFields(user)});
};
