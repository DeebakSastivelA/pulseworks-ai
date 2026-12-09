import mongoose from "mongoose"

const taskSchema=new mongoose.Schema({
    title:{
        type:String,
        required:true,
        trim:true
    },
    description:{
        type:String,
        required:false,
    },
    taskVisibility: {
        type:String,
        enum:["Private","Public"],
        default:"Private"
    },
    workspaceId:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Workspace",
    required:false   
    },
    userId : {

        type : mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : true
    },
    owner:{
        type:String,
        required:true,
        trim:true
    },
    status:{
        type:String,
        enum:["todo","in-progress","done"],
        default:"todo"
    }
});
const Task=mongoose.model("Task",taskSchema,"tasks");
export default Task;