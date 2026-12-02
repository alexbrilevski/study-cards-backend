import express from "express";
import {requireAuth} from "../auth/helpers/authenticate";
import {getUsers} from "./controllers/getUsers";
import {getUser} from "./controllers/getUser";
import {addGeneralMessage} from "./controllers/addGeneralMessage";
import {getGeneralMessages} from "./controllers/getGeneralMessages";

const social = express.Router();

social.use(requireAuth);

social.get("/users", getUsers);
social.get("/user", getUser);
social.post("/general/message", addGeneralMessage);
social.get("/general/message", getGeneralMessages);

export default social;
