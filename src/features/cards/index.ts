import express from "express";
import {requireAuth} from "../auth/helpers/authenticate";
import {getCardPacks} from "./controllers/packs/getCardPacks";
import {addCardsPack} from "./controllers/packs/addCardsPack";
import {deleteCardsPack} from "./controllers/packs/deleteCardsPack";
import {updateCardsPack} from "./controllers/packs/updateCardsPack";
import {getCards} from "./controllers/cards/getCards";
import {addCard} from "./controllers/cards/addCard";
import {deleteCard} from "./controllers/cards/deleteCard";
import {updateCard} from "./controllers/cards/updateCard";
import {updateGrade} from "./controllers/grades/updateGrade";

const cards = express.Router();

cards.use(requireAuth);

cards.get("/pack", getCardPacks);
cards.post("/pack", addCardsPack);
cards.put("/pack", updateCardsPack);
cards.delete("/pack", deleteCardsPack);

cards.get("/card", getCards);
cards.post("/card", addCard);
cards.put("/card", updateCard);
cards.delete("/card", deleteCard);

cards.put("/grade", updateGrade);

export default cards;
