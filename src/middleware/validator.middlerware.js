const {body,validationResult}=require("express-validator");


const responseError=(req,res,next)=>{
    const errors=validationResult(req);
    if(!errors.isEmpty()){
        return res.status(400).json({errors:errors.array()});
    }
    next();
}

const registeruservalidator=[
   
    body("email")
    .isEmail()
    .withMessage("Invalid email format"),
    body("username")
    .isLength({min:3})
    .withMessage("Username must be at least 3 characters long"),
    body("password")
    .isLength({min:6})
    .withMessage("Password must be at least 6 characters long"),
    body("fullname.firstname")
    .notEmpty()
    .withMessage("First name is required"),
    body("fullname.lastname")
    .notEmpty()
    .withMessage("Last name is required"),
    body("role")
    .optional()
    .isIn(["user","seller"])
    .withMessage("Role must be either user or seller"),
    responseError
]

const loginuservalidator=[
    body("username")
    .optional()
    .isString()
    .withMessage("Username must be a string"),
    body("email")
    .optional()
    .isEmail()
    .withMessage("Invalid email format"),
    body("password")

    .isLength({min:6})
    .withMessage("Password must be at least 6 characters long"),
    (req,res,next)=>{
        if(!req.body.username && !req.body.email){
            return res.status(400).json({message:"Either username or email is required"});
        }
        responseError(req,res,next);
    }

]

const adduseraddressvalidator=[
    body("street")
    .notEmpty()
    .withMessage("Street is required"),
    body("city")
    .notEmpty()
    .withMessage("City is required"),
    body("state")
    .notEmpty()
    .withMessage("State is required"),
    body("zip")
    .notEmpty()
    .withMessage("Zip is required"),
    body("country")
    .notEmpty()
    .withMessage("Country is required"),
    body("isDefault")
    .optional()
    .isBoolean()
    .withMessage("isDefault must be a boolean value"),
    responseError
]

module.exports = {
    registeruservalidator,
    loginuservalidator,
    adduseraddressvalidator
}
