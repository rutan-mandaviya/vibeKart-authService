const userModel = require("../models/user.model");
const bcrypt = require("bcrypt");
const jwt=require("jsonwebtoken");
const redis=require("../db/Redis");
const {publishToQueue}=require("../broker/broker");

async function register(req, res) {
    const { username, email, password, fullname: { firstname, lastname }, role } = req.body;
    const isuserexist = await userModel.findOne(
        { $or: [{ email }, { username }] }
    );
    if (isuserexist) {
        return res.status(400).json({ message: "email or username already exists" });
    }      
    const hashedPassword = await bcrypt.hash(password, 10); 
    const newUser = await userModel.create({
        username,
        email,
        password: hashedPassword,
        fullname: {
            firstname,
            lastname
        },
        role: role || 'user'
    });

 await Promise.all([
    publishToQueue("Auth_notification_user_created", {
      id: newUser._id,
      email: newUser.email,
      username: newUser.username,
      fullname: newUser.fullname,
    }),
    publishToQueue("Auth_Seller_dashboard_user_created", newUser),
  ]);   

       

    await publishToQueue("Auth_user_created",newUser)

    const token=jwt.sign({
        id:newUser._id,
        email:newUser.email,
        username:newUser.username,
        role:newUser.role

    },process.env.JWT_SECRET,{expiresIn:"1d"});
    
   res.cookie("token", token, {
    httpOnly: true,
    maxAge: 24*60*60*1000,
    sameSite: "none",   // agar frontend alag domain pe hai
    secure: true         // https required
});


    res.status(201).json({ message: "User registered successfully" ,user:
        {username,email,fullname:{firstname,lastname},role:newUser.role}
    });

}

async function login(req, res) {
    const {username, email, password } = req.body;
    console.log(username,email,password);
    
    const user = await userModel.findOne(  { $or: [{ email }, { username }] }).select("+password");

    if (!user) {
        return res.status(400).json({ message: "Invalid email or password" });
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        return res.status(400).json({ message: "Invalid email or password" });
    }   
    const token=jwt.sign({
        id:user._id,
        email:user.email,
        username:user.username,
        role:user.role
    },process.env.JWT_SECRET,{expiresIn:"1d"});
    res.cookie("token", token, {
    httpOnly: true,
    maxAge: 24*60*60*1000,
    sameSite: "none",   // agar frontend alag domain pe hai
    secure: true         // https required
});

    res.status(200).json({ message: "Login successful",user:
        {username:user.username,email:user.email,fullname:user.fullname,role:user.role}
    });
}

async function logout(req, res) {
    const token=req.cookies.token;

     if(token){
        await redis.set(`blacklist:${token}`,true,{EX:24*60*60});
    }
   res.cookie("token", token, {
    httpOnly: true,
    sameSite: "none",   // agar frontend alag domain pe hai
    secure: true         // https required
});


    
    res.status(200).json({ message: "Logout successful" });
}

async function me(req,res){
    res.status(200).json({user:req.user});
}

async function getuseraddresses(req,res){
    const id=req.user.id;

    const user=await userModel.findById(id).select("address")
    if(!user){
        return res.status(404).json({message:"User not found"});
    }
    
    res.status(200).json({address:user.address});
}

async function adduseraddress(req,res){
    const id=req.user.id;
    const { street, state, city,  zip, country, isDefault }=req.body;

    const user=await userModel.findOneAndUpdate({ _id:id}, {
        $push: {
            address: {
                street,
                state,
                city,
                zip,
                country,
                isDefault
            }
        }
    }, { new: true });

    if(!user){
        return res.status(404).json({message:"User not found"});
    }

    res.status(200).json({address:user.address[user.address.length-1],
    message:"Address added successfully"});
    
}

async function deleteuseraddress(req, res) {
  try {
    const id = req.user.id;
    const { addressId } = req.params;

    // Step 1: Check if address exists
    const isAddressExist = await userModel.findOne({ _id: id, "address._id": addressId });
    if (!isAddressExist) {
      return res.status(404).json({ message: "Address not found" });
    }

    // Step 2: Delete address
    const user = await userModel.findByIdAndUpdate(
      id,
      { $pull: { address: { _id: addressId } } },
      { new: true }
    );

    res.status(200).json({
      message: "Address deleted successfully",
      address: user.address
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
}


module.exports = {
     register,
    login,
    me,
    logout,
    getuseraddresses,
    adduseraddress,
    deleteuseraddress
}