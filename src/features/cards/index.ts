import express from "express";
import {getCardPacks} from "./controllers/packs/getCardPacks";
import {findUserByToken} from "../auth/helpers/findUserByToken";
import {addCardsPack} from "./controllers/packs/addCardsPack";
import {deleteCardsPack} from "./controllers/packs/deleteCardsPack";
import {updateCardsPack} from "./controllers/packs/updateCardsPack";
import {getCards} from "./controllers/cards/getCards";
import {addCard} from "./controllers/cards/addCard";
import {deleteCard} from "./controllers/cards/deleteCard";
import {updateCard} from "./controllers/cards/updateCard";
import {updateGrade} from "./controllers/grades/updateGrade";

const cards = express.Router();

cards.get("/pack", findUserByToken(getCardPacks, "getCardPacks"));
cards.post("/pack", findUserByToken(addCardsPack, "addCardsPack"));
cards.put("/pack", findUserByToken(updateCardsPack, "updateCardsPack"));
cards.delete("/pack", findUserByToken(deleteCardsPack, "deleteCardsPack"));

cards.get("/card", findUserByToken(getCards, "getCards"));
cards.post("/card", findUserByToken(addCard, "addCard"));
cards.put("/card", findUserByToken(updateCard, "updateCard"));
cards.delete("/card", findUserByToken(deleteCard, "deleteCard"));

cards.put("/grade", findUserByToken(updateGrade, "updateGrade"));

export default cards;
