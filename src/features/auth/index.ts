import express from "express";
import {getUsersForDev} from "./controllers/getUsersForDev";
import {logIn} from "./controllers/logIn";
import {createUser} from "./controllers/createUser";
import {getMe} from "./controllers/getMe";
import {findUserByToken} from "./helpers/findUserByToken";
import {passwordRecovery} from "./controllers/passwordRecovery";
import {setNewPassword} from "./controllers/setNewPassword";
import {updateUser} from "./controllers/updateUser";
import {logOut} from "./controllers/logOut";
import {block} from "./controllers/block";

const auth = express.Router();

auth.get("/", findUserByToken(getUsersForDev, "getUsersForDev")); // admin only

auth.post("/login", logIn);
auth.post("/register", createUser);
auth.post("/me", findUserByToken(getMe, "getMe"));
auth.post("/block", findUserByToken(block, "block")); // admin only
auth.put("/me", findUserByToken(updateUser, "updateUser"));
auth.delete("/me", findUserByToken(logOut, "logOut"));
auth.post("/forgot", passwordRecovery);
auth.post("/set-new-password", setNewPassword);

export default auth;
