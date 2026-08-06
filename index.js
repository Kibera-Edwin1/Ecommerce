 const express = require("express");
 const port = process.env.PORT || 4000;
 const {usersCollection}= require ("./config");
 const {uploadsCollection} = require ("./config");
 const ejs = require("ejs");

 const app = express();

 app.use(express.json());

 app.use(express.urlencoded({ extended: true }));

 app.use(express.static("public"));
 const session = require('express-session');

app.use(session({
  secret: 'secretKey',
  resave: false,
  saveUninitialized: true
}));

const axios = require("axios");


app.use(express.json());

app.post("/pay", async (req, res) => {
  try {
    const { phoneNumber, amount } = req.body;

    // Safaricom Credentials
    const consumerKey = "ytezCZkdMLrA3dr4vR1sUuKv6l6oPU1G8zRHp7JPEe30Tlwp";
    const consumerSecret = "mGaA44bcSxxWdl41PWVtGePUIFjlGs0qhlrO7kUoSQvGdeiqsZqq6dYBEGLA9eNc";
    const businessShortCode = "5133515"; // Sandbox shortcode
    const passKey = "";

    // Generate OAuth Token
    const auth = Buffer.from(
      `${consumerKey}:${consumerSecret}`
    ).toString("base64");

    const tokenResponse = await axios.get(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      }
    );

    const accessToken = tokenResponse.data.access_token;

    // Generate Timestamp
    const date = new Date();

    const timestamp =
      date.getFullYear().toString() +
      String(date.getMonth() + 1).padStart(2, "0") +
      String(date.getDate()).padStart(2, "0") +
      String(date.getHours()).padStart(2, "0") +
      String(date.getMinutes()).padStart(2, "0") +
      String(date.getSeconds()).padStart(2, "0");

    // Generate Password
    const password = Buffer.from(
      businessShortCode + passKey + timestamp
    ).toString("base64");

    // Send STK Push
    const stkResponse = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      {
        BusinessShortCode: businessShortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline", // Use CustomerBuyGoodsOnline for Till Numbers
        Amount: amount,
        PartyA: phoneNumber,
        PartyB: businessShortCode,
        PhoneNumber: phoneNumber,
        CallBackURL: "https://yourdomain.com/callback",
        AccountReference: "Order123",
        TransactionDesc: "Payment"
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    res.json(stkResponse.data);

  } catch (error) {
    console.error(
      error.response ? error.response.data : error.message
    );

    res.status(500).json({
      error: error.response
        ? error.response.data
        : error.message,
    });
  }
});
 //Api Routes

//  <...sign up routes...>

 app.post('/signUp', async (req, res) => {
  const data = {
    userName: req.body.userName,
    email: req.body.email,
    phoneNumber: req.body.phoneNumber,
    password: req.body.password,
  };

  // Validate empty fields
  if (!data.userName || !data.email || !data.phoneNumber || !data.password) {
    return res.send("All fields are required");
  }

  // check existing user
  const existingUser = await usersCollection.findOne({ userName: data.userName });

  if (existingUser) {
    return res.send("User already exist");
  }

  // Store new user
  const userData = await usersCollection.create(data);
  console.log(userData);

  // redirect to login page
  res.sendFile(__dirname + '/public/Login.html');
});

// <...Login Route...>

 app.get('/login',(req,res)=>{

   res.sendFile(__dirname + '/public/Login.html');
 })

app.post('/login', async (req, res) => {
    try {
        const user = await usersCollection.findOne({
            userName: req.body.userName
        });

        if (!user) {
            return res.send("User not found");
        }

        if (user.password !== req.body.password) {
            return res.send("Wrong Password!");
        }

        req.session.email = user.email;
        req.session.role = user.role || "user";
        req.session.idNumber = user.idNumber;

        if (req.session.role === "admin") {
            return res.redirect('/adminDashboard');
        }

        return res.redirect('/checkout');

    } catch (error) {
        console.error(error);
        return res.status(500).send("Server Error");
    }
});
function isAuthenticated(req,res, next) {
    if (req.session.email) {
        return next();
    }

    res.status(401).send("Please Login first");
}
function isAdmin(req, res, next) {
    if(req.session.role === "admin") {
        return next();
    }

    res.status(403).send("Access Denied")
}
// fetch phone number from backend server to display in checkout page 
app.get('/user', async (req, res) => {
    try {
      if (!req.session || !req.session.email) {
      return res.json({});
    }

        // Example: get first user (or use logged-in user)
        const user = await usersCollection.findOne({ email: req.session.email });
        if (!user) {
            return res.json({});
        }

        res.json({
            phone: user.phoneNumber
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

//Admin route
app.get('/adminDashboard',isAuthenticated, isAdmin, (req,res) => {
    res.sendFile(__dirname + '/public/AdminDashboard.html');
});
  
 app.get('/uploads',isAuthenticated, isAdmin,(req,res)=>{
   res.sendFile(__dirname + '/public/ProductUpload.html');
});

 app.post('/uploads', async (req, res) => {
   try {
      const data = req.body;
      const userData = await uploadsCollection.insertMany(data);

      res.status(200).json({
          message: "Upload successful",
          data: userData
      });

   } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Server error" });
   }
});
app.get('/checkout', isAuthenticated, (req, res) => {
    res.sendFile(__dirname + '/public/CheckOut.html');
});
app.get('/api/uploads', async (req, res) => {
    try {
        const data = await uploadsCollection.find();

        res.status(200).json(data);

    } catch (err) {
        res.status(500).send(err);
    }
});

 app.get('/products', async (req,res)=>{
    const userData = await uploadsCollection.find();
    res.json(userData);

    console.log(userData);
    res.status(200);
   
});
 app.get('/',(req,res)=>{
   res.sendFile(__dirname + '/public/AddToCart.html');
 });

 //upload images to uploads folder
 app.post("/upload", (req, res) =>{
  upload(req, res, (err) => {
    if(!err && req.files != ""){
      res.status(200).send()
    }else if (!err && req.files == ""){
      res.statusMessage = "Please select an image to upload"
      res.status(400).end()
    } else {
      res.statusMessage = (err === "Please upload images only") ? err : "Photo exceed limit of 1 MB"
      res.status(400).end()
    }
  })
 })

 app.put("/delete", (req, res) => {
  const deleteImages = req.body.deleteImages;
  if(deleteImages == ""){
    res.statusMessage = "Please select an image to delete"
    res.status(400).end()
  }else{
    deleteImages.forEach(image => {
      unlinkFile("./public/uploads/" + image)
    });
    res.statusMessage = "Successfully deleted"
    res.status(200).end()
  }
 })

 app.listen(port,()=>{
   console.log(`Server started at https://localhost:${port}`)
 });

 