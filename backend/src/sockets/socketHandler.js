const socketHandler =(io) =>{

    io.on("connection" , (socket) => {
        console.log("A user connected with id" + socket.id);

        socket.on("send_message",(data) => {

            console.log("Received message", data);
            socket.broadcast.emit("receive_message" , data);
        })
        
        socket.on("disconnect" ,() =>{
            console.log("user disconnected with id " + socket.id);
        })
    })
}