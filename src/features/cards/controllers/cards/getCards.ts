import {Request, Response} from "express";
import mongoose from "mongoose";
import Card from "../../models/card";
import CardsPack from "../../models/cardsPack";
import Grade from "../../models/grade";
import {authUser, tokenFields} from "../../../auth/helpers/authenticate";
import {badRequest, forbidden} from "../../../../shared/errors";
import {asString, containsRegExp, numberOr, pageWithinTotal, parsePagination, parseSort} from "../../../../shared/request";

export const getCards = async (req: Request, res: Response) => {
    const user = authUser(res);
    const {page: requestedPage, pageCount} = parsePagination(req.query);
    const sort = parseSort(req.query.sortCards);
    const cardsPack_id = asString(req.query.cardsPack_id);

    if (!mongoose.Types.ObjectId.isValid(cardsPack_id)) throw badRequest("Invalid cardsPack_id");

    const pack = await CardsPack.findById(cardsPack_id).exec();
    if (!pack) throw badRequest("CardsPack not found");
    if (pack.private && !pack.user_id.equals(user._id)) throw forbidden("This CardsPack is private");

    const grades = await Grade.find({cardsPack_id, user_id: user._id}).lean().exec();

    // Grades are per user, so sorting by grade happens after they are merged in.
    const sortByGrade = sort && sort.field === "grade";

    const cards = await Card.find({
        cardsPack_id,
        question: containsRegExp(req.query.cardQuestion),
        answer: containsRegExp(req.query.cardAnswer),
    })
        .sort(sort && !sortByGrade ? {[sort.field]: sort.direction} : {updated: -1})
        .lean()
        .exec();

    const minGrade = numberOr(req.query.min, 0);
    const maxGrade = numberOr(req.query.max, 6);

    let filteredCards = cards
        .map(c => {
            const grade = grades.find(g => g.card_id.equals(c._id));
            return grade ? {...c, grade: grade.grade, shots: grade.shots} : c;
        })
        .filter(c => c.grade >= minGrade && c.grade <= maxGrade);

    if (sortByGrade) {
        // Kept as it was for the frontend: "0grade" sorts ascending and "1grade" descending.
        filteredCards.sort((a, b) => a.grade - b.grade);
        if (sort.direction === 1) filteredCards = filteredCards.reverse();
    }

    const page = pageWithinTotal(requestedPage, pageCount, filteredCards.length);

    res.status(200).json({
        cards: filteredCards.slice(pageCount * (page - 1), pageCount * page),
        packUserId: pack.user_id,
        packName: pack.name,
        packPrivate: pack.private,
        packDeckCover: pack.deckCover,
        packCreated: pack.created,
        packUpdated: pack.updated,
        page,
        pageCount,
        cardsTotalCount: filteredCards.length,
        minGrade: 0,
        maxGrade: 6,
        ...tokenFields(user),
    });
};
