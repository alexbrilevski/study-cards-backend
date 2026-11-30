import express from "express";
import {findUserByToken} from "../auth/helpers/findUserByToken";
import {getUsers} from "./controllers/getUsers";
import {getUser} from "./controllers/getUser";
import {addGeneralMessage} from "./controllers/addGeneralMessage";
import {getGeneralMessages} from "./controllers/getGeneralMessages";

const social = express.Router();

social.get("/users", findUserByToken(getUsers, "getUsers"));
social.get("/user", findUserByToken(getUser, "getUser"));
social.post("/general/message", findUserByToken(addGeneralMessage, "addGeneralMessage"));
social.get("/general/message", findUserByToken(getGeneralMessages, "getGeneralMessages"));

export default social;
