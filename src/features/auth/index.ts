import express from "express";
import {requireAuth} from "./helpers/authenticate";
import {getUsersForDev} from "./controllers/getUsersForDev";
import {logIn} from "./controllers/logIn";
import {createUser} from "./controllers/createUser";
import {getMe} from "./controllers/getMe";
import {passwordRecovery} from "./controllers/passwordRecovery";
import {setNewPassword} from "./controllers/setNewPassword";
import {updateUser} from "./controllers/updateUser";
import {logOut} from "./controllers/logOut";
import {block} from "./controllers/block";

const auth = express.Router();

auth.get("/", requireAuth, getUsersForDev); // admin only

auth.post("/login", logIn);
auth.post("/register", createUser);
auth.post("/me", requireAuth, getMe);
auth.post("/block", requireAuth, block); // admin only
auth.put("/me", requireAuth, updateUser);
auth.delete("/me", requireAuth, logOut);
auth.post("/forgot", passwordRecovery);
auth.post("/set-new-password", setNewPassword);

export default auth;
