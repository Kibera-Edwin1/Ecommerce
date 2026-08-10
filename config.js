const mongoose = require("mongoose");
const connect = mongoose.connect("mongodb+srv://edukibra_db_user:J4o76NjJxTNkGVFC@cluster4.t0u4byh.mongodb.net/?appName=Cluster4");

//check if database is connected 

connect.then(() => {
    console.log("Database connected successfully");
})
.catch((ERROR)=> {
    console.log("Database cannot be connected");
    console.log(ERROR)
});

// create schema
const userSchema = new mongoose.Schema({
    userName: {
        type : String,
        required: true
    },
    email: {
        type : String,
        required : true
    },
    phoneNumber: {
        type : String,
        required : true
    },
    password : {
        type : String,
        required : true
    },
    role : {
        type : String,
        default : "user"
    }

});
const uploadSchema = new mongoose.Schema({
    title : {
        type: String,
        required: true
    },
    details : {
        type : String,
        required : true
    },
    price : {
        type : String,
        required : true
    },
    category : {
        type : String,
        required : true
    },
    URL : {
        type : String,
        required : true
    },
    path : {
        type : String,
        required : true
    }
});
exports.usersCollection = new mongoose.model("User",userSchema);
exports.uploadsCollection = new mongoose.model("uploads",uploadSchema)