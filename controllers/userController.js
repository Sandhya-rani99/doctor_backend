// backend/controllers/userController.js
import validator from 'validator';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v2 as cloudinary } from 'cloudinary';

import userModel from '../models/userModel.js';
import doctorModel from '../models/doctorModel.js';
import appointmentModel from '../models/appointmentModel.js';
import razorpay from 'razorpay'

// ------------------- REGISTER USER -------------------
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.json({ success: false, message: "Missing Details" });
    }

    if (!validator.isEmail(email)) {
      return res.json({ success: false, message: "Enter a valid email" });
    }

    if (password.length < 8) {
      return res.json({ success: false, message: "Enter a strong password" });
    }

    const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));

    const newUser = await userModel.create({ name, email, password: hashedPassword });

    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET);

    res.json({ success: true, token });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// ------------------- LOGIN USER -------------------
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await userModel.findOne({ email });

    console.log(user);
    

    if (!user) return res.json({ success: false, message: "User does not exist" });

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) return res.json({ success: false, message: "Invalid Credentials" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    // console.log(token); 
    

    res.json({ success: true, token });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// ------------------- GET PROFILE -------------------
const getProfile = async (req, res) => {
  try {
    const userId = req.userId; // ✅ from JWT middleware
    const userData = await userModel.findById(userId).select('-password');

    console.log(userData);
    
    res.json({ success: true, userData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// ------------------- UPDATE PROFILE -------------------
const updateProfile = async (req, res) => {
  try {
    const userId = req.userId; // ✅ from JWT middleware
    const { name, phone, address, dob, gender } = req.body;
    const imageFile = req.file;

    if (!name || !phone || !dob || !gender) {
      return res.json({ success: false, message: "Data Missing" });
    }

    await userModel.findByIdAndUpdate(userId, {
      name,
      phone,
      address: JSON.parse(address),
      dob,
      gender
    });

    if (imageFile) {
      const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: 'image' });
      await userModel.findByIdAndUpdate(userId, { image: imageUpload.secure_url });
    }

    res.json({ success: true, message: 'Profile updated' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// ------------------- BOOK APPOINTMENT -------------------
const bookAppointment = async (req, res) => {
  try {

    // console.log(req.body);
    
    const userId = req.userId;
    const { docId, slotDate, slotTime, image } = req.body;

    if (!userId) return res.status(401).json({ success: false, message: "Login required" });

    const docData = await doctorModel.findById(docId).select('-password');
    // console.log(docData);
    
    if (!docData.available) return res.json({ success: false, message: 'Doctor is not available' });

    const slotsBooked = docData.slots_booked || {};

    if (!slotsBooked[slotDate]) slotsBooked[slotDate] = [];
    if (slotsBooked[slotDate].includes(slotTime)) return res.json({ success: false, message: 'Slot not available' });

    slotsBooked[slotDate].push(slotTime);

    const userData = await userModel.findById(userId).select('-password');

    // Save appointment
    const appointmentData = {
      userId,
      docId,
      userData,
      docData: { ...docData._doc, slots_booked: undefined }, // remove slots_booked from docData copy
      amount: docData.fees,
      slotTime,
      slotDate,
      image,
      date: Date.now()
    };

    const newAppointment = new appointmentModel(appointmentData);
    await newAppointment.save();

    await doctorModel.findByIdAndUpdate(docId, { slots_booked: slotsBooked });

    res.json({ success: true, message: 'Appointment Booked' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// ------------------- LIST APPOINTMENTS -------------------
const listAppointment = async (req, res) => {
  try {
    const userId = req.userId;

    console.log(userId);
    

    if (!userId) return res.status(401).json({ success: false, message: "Not Authorized" });

    const appointments = await appointmentModel.find({ userId });

    res.json({ success: true, appointments });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const cancelAppointment = async (req, res) => {
  try {
    // Extract appointmentId from request body
    const { appointmentId } = req.body

    // Extract userId from authenticated request (from auth middleware)
    const userId = req.userId

    // Fetch appointment details
    const appointmentData = await appointmentModel.findById(appointmentId)

    // Check if appointment exists
    if (!appointmentData) {
      return res.json({ success: false, message: 'Appointment not found' })
    }

    // Verify appointment belongs to the logged-in user
    // Note: convert to string because Mongoose ObjectId !== string
    if (appointmentData.userId.toString() !== userId) {
      return res.json({ success: false, message: 'Unauthorized action' })
    }

    // Mark appointment as cancelled
    await appointmentModel.findByIdAndUpdate(appointmentId, { cancelled: true })

    // Release the booked slot for the doctor
    const { docId, slotDate, slotTime } = appointmentData
    const doctorData = await doctorModel.findById(docId)

    if (doctorData) {
      let slots_booked = doctorData.slots_booked || {}

      if (slots_booked[slotDate]) {
        slots_booked[slotDate] = slots_booked[slotDate].filter(e => e !== slotTime)
      }

      await doctorModel.findByIdAndUpdate(docId, { slots_booked })
    }

    // Send success response
    res.json({ success: true, message: "Appointment Cancelled" })

  } catch (error) {
    console.log(error)
    res.json({ success: false, message: error.message })
  }
}


const razorpayInstance = new razorpay({
  key_id:process.env.RAZORPAY_KEY_ID,
  key_secret:process.env.RAZORPAY_KEY_SECRET
})

// api to make payment of appointment using razorpay
const paymentRazorpay = async (req,res)=>{

  try{
    const { appointmentId } = req.body

  const appointmentData = await appointmentModel.findById(appointmentId)

  if(!appointmentData || appointmentData.cancelled){
    return res.json({success:false,message:'Appointment Cancelled or not found'})
  }

  //creating option for razorpay payment
  const options = {
    amount: appointmentData.amount * 100,
    currency: process.env.CURRENCY,
    receipt: appointmentId,

  }
  //creation oa an order
  const order = await razorpayInstance.orders.create(options)

  res.json({success:true,order})

  }catch{
    console.log(error)
    res.json({ success: false, message: error.message })

  }


} 
//api to verify payment of razorpay
const verifyRazorpay = async (req,res) =>{
  try{

    const {razorpay_order_id} = req.body
    const orderInfo = await razorpayInstance.orders.fetch(razorpay_order_id)

   
    if(orderInfo.status === 'paid'){
       await appointmentModel.findByIdAndUpdate(orderInfo.receipt,{payment:true})
       res.json({success:true,message:"Payment successful"})
     }else{
      res.json({success:false,message:"Payment failed"})
     }

  }catch(error){
    console.log(error)
    res.json({ success: false, message: error.message })

  }
}


export {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  bookAppointment,
  listAppointment,
  cancelAppointment,
  paymentRazorpay,
  verifyRazorpay
};