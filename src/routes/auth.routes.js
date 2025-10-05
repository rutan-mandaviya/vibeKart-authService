const express=require("express");
const router=express.Router();
const validaters=require("../middleware/validator.middlerware");
const authController=require("../Controllers/auth.controller");
const authMiddleware=require("../middleware/auth.middleware");


router.post("/register",validaters.registeruservalidator,authController.register);
router.post("/login",validaters.loginuservalidator,authController.login);
router.post("/logout",authController.logout);
router.get('/me',authMiddleware,authController.me);
router.get('/users/me/addresses',authMiddleware,authController.getuseraddresses);
router.post('/users/me/addresses',validaters.adduseraddressvalidator,authMiddleware,authController.adduseraddress);
router.delete('/users/me/addresses/:addressId',authMiddleware,authController.deleteuseraddress);

module.exports=router;

