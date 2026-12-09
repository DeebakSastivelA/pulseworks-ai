import jwt from "jsonwebtoken";

const socketAuth = (socket,next) => {

    const token = socket.handshake.auth.token

    if(!token){
        // socket.emit("not authenticated");
        return next(new Error("not authenticated"))
    }
    socket.user = jwt.verify(token ,'some-random-long-string');
    next();
}
