import {Request, Response} from "express";
import {UserDocument} from "../../../auth/models/user";
import Card, {CardDocument} from "../../models/card";
import Grade, {GradeDocument} from "../../models/grade";
import {status400, status500} from "../../../../shared/errors";
import {resCookie} from "../../../../shared/cookies";
import {asString} from "../../../../shared/request";

export const updateGrade = async (req: Request, res: Response, user: UserDocument) => {
    const {grade} = req.body;
    const card_id = asString(req.body.card_id);

    if (!grade) status400(res, "No grade in the request body", user, "updateGrade");
    else if (!card_id) status400(res, "No card_id in the request body", user, "updateGrade");

    else {
        const gradeF = isFinite(grade) ? +grade : undefined;

        if (!gradeF || (gradeF && (gradeF > 5 || gradeF < 0))) status400(res,
            `Invalid grade ${gradeF}, it must be between 0 and 5`, user, "updateGrade");

        else Card.findById(card_id)
            .exec()
            .then((oldCard: CardDocument | null) => {
                if (!oldCard) status400(res, "Card not found", user, "updateGrade");

                else {
                    Grade.findOne({user_id: user._id, card_id})
                        .then((oldGrade: GradeDocument | null) => {
                            if (!oldGrade) {
                                Grade.create({
                                    cardsPack_id: oldCard.cardsPack_id,
                                    card_id: oldCard._id,
                                    user_id: user._id,

                                    grade: gradeF,
                                    shots: 1,

                                    more_id: user._id,

                                    created: new Date(),

                                    updated: new Date(),
                                })
                                    .then((newGrade: GradeDocument) => {
                                        resCookie(res, user).status(201).json({
                                            updatedGrade: newGrade,
                                            token: user.token,
                                            tokenDeathTime: user.tokenDeathTime
                                        })
                                    })
                                    .catch(e => status500(res, e, user, "updateGrade/Grade.create"))
                            } else {
                                const newShotsF = oldGrade.shots + 1;
                                const newGradeF = ((oldGrade.grade * oldGrade.shots) + gradeF) / newShotsF;

                                Grade.findByIdAndUpdate(oldGrade._id, {
                                        grade: newGradeF,
                                        shots: newShotsF,
                                    },
                                    {returnDocument: "after"}
                                )
                                    .exec()
                                    .then((updatedGrade: GradeDocument | null) => {
                                        if (!updatedGrade)
                                            status400(res, "Not updated", user, "updateGrade");

                                        else resCookie(res, user).status(200).json({
                                            updatedGrade,
                                            token: user.token,
                                            tokenDeathTime: user.tokenDeathTime
                                        });
                                    })
                                    .catch(e => status500(res, e, user, "updateCard/Card.findByIdAndUpdate"));
                            }
                        })
                        .catch(e => status500(res, e, user, "updateGrade/Grade.findOne"));
                }
            })
            .catch(e => status500(res, e, user, "updateGrade/Card.findById"));
    }
};
