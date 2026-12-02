import {Request, Response} from "express";
import mongoose from "mongoose";
import Card from "../../models/card";
import CardsPack from "../../models/cardsPack";
import Grade from "../../models/grade";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest, forbidden} from "../../../../shared/errors";
import {asString, containsRegExp} from "../../../../shared/request";

export const getCards = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {page, pageCount, min, max} = req.query;

    let pageF = page && +page || 1;
    const pageCountF = pageCount && +pageCount || 4;
    const sortCardsF = asString(req.query.sortCards); // e.g. "0grade": "0" descending, "1" ascending
    const cardsPack_idF = asString(req.query.cardsPack_id);

    if (!mongoose.Types.ObjectId.isValid(cardsPack_idF)) throw badRequest("Invalid cardsPack_id");

    const pack = await CardsPack.findById(cardsPack_idF).exec();
    if (!pack) throw badRequest("CardsPack not found");
    if (pack.private && !pack.user_id.equals(user._id)) throw forbidden("This CardsPack is private");

    const grades = await Grade.find({cardsPack_id: cardsPack_idF, user_id: user._id}).lean().exec();

    const sortName = sortCardsF.length > 2 ? sortCardsF.slice(1) : "";
    const direction = sortCardsF[0] === "0" ? -1 : 1;
    // Grades are per user, so sorting by grade happens after they are merged in.
    const sortByGrade = sortName === "grade";

    const cards = await Card.find({
        cardsPack_id: cardsPack_idF,
        question: containsRegExp(req.query.cardQuestion),
        answer: containsRegExp(req.query.cardAnswer),
    })
        .sort(sortName && !sortByGrade ? {[sortName]: direction} : {updated: -1})
        .lean()
        .exec();

    const minGrade = (min && +min) || 0;
    const maxGrade = (max && +max) || 6;

    let cardsF = cards
        .map(c => {
            const grade = grades.find(g => g.card_id.equals(c._id));
            return grade ? {...c, grade: grade.grade, shots: grade.shots} : c;
        })
        .filter(c => c.grade >= minGrade && c.grade <= maxGrade);

    if (sortByGrade) {
        cardsF.sort((a, b) => a.grade - b.grade);
        if (direction === 1) cardsF = cardsF.reverse();
    }

    if (pageCountF * (pageF - 1) > cardsF.length) pageF = 1;

    res.status(200).json({
        cards: cardsF.slice(pageCountF * (pageF - 1), pageCountF * pageF),
        packUserId: pack.user_id,
        packName: pack.name,
        packPrivate: pack.private,
        packDeckCover: pack.deckCover,
        packCreated: pack.created,
        packUpdated: pack.updated,
        page: pageF,
        pageCount: pageCountF,
        cardsTotalCount: cardsF.length,
        minGrade: 0,
        maxGrade: 6,
        ...tokenFields(user),
    });
};
