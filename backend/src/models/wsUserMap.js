import mongoose from "mongoose";
const wsUserMappingSchema = new mongoose.Schema({
  userId:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"User",
    required: true
  },
  workspaceId:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Workspace",
    required: true
  },
  role:{
    type:String,
    enum:["Admin","Member"],
    default:"Member"
  }
});
const map = mongoose.model("map", wsUserMappingSchema, "wsUserMap");
export default map;