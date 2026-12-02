import {Request, Response} from "express";
import User from "../../../auth/models/user";
import CardsPack from "../../models/cardsPack";
import Card from "../../models/card";
import Grade from "../../models/grade";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest} from "../../../../shared/errors";
import {asString} from "../../../../shared/request";

export const deleteCardsPack = async (req: Request, res: Response) => {
    const user = authUser(res);
    const id = asString(req.query.id);

    if (!id) throw badRequest("No cardsPack id");

    const pack = await CardsPack.findById(id).exec();
    if (!pack) throw badRequest("CardsPack not found");
    if (!pack.user_id.equals(user._id)) throw badRequest("Not your cardsPack");

    const deletedCardsPack = await CardsPack.findByIdAndDelete(id).exec();
    if (!deletedCardsPack) throw badRequest("CardsPack not found");

    // Remove the pack contents so no orphaned cards or grades are left.
    await Promise.all([
        Card.deleteMany({cardsPack_id: deletedCardsPack._id}).exec(),
        Grade.deleteMany({cardsPack_id: deletedCardsPack._id}).exec(),
    ]);

    const publicCardPacksCount = await CardsPack.countDocuments({user_id: user._id, private: false}).exec();
    const updatedUser = await User.findByIdAndUpdate(user._id, {publicCardPacksCount}, {returnDocument: "after"}).exec();
    if (!updatedUser) throw badRequest("Not updated");

    res.status(200).json({deletedCardsPack, ...tokenFields(user)});
};
