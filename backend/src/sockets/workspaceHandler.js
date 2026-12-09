import Map from "./models/wsUserMap"

const workspaceHandler=()=>{
    joinRoom=async (userId,workspaceId)=>{
        const isValid=await Map.findById({userId:userId,workspaceId:workspaceId})
        if(!isValid){
            return new Error("User is not mapped to the workspace");
        }
        io.in(`user${userId}`).socketsJoin(`workspace${workspaceId}`);
    }
    leaveRoom=async (userId,workspaceId) =>{
        const isValid=await Map.findById({userId:userId,workspaceId:workspaceId})
        if(isValid){
            return new Error("User is mapped to the workspace,remove them to ");
        }
        io.in(`user${userId}`).socketsLeave(`workspace${workspaceId}`)
    }
    }