import 'dotenv/config';
import jwt  from "jsonwebtoken";

const requireAuth = (req,res,next) => {
    const header = req.headers.authorization; // "Bearer Token"

    if (!process.env.JWT_SECRET) {
        return res.status(503).json({ message: "Authentication is not configured." });
    }

    if(!header || !header.startsWith("Bearer")){
        return res.status(401).json({message :  "login required."});
    }

    const token = header.split(" ")[1];
 
try{

    req.user = jwt.verify(token ,  process.env.JWT_SECRET);
    next();
} catch(err){
    res.status(401).json({message : "Invalid or expired token"});
}
};

export default requireAuth;