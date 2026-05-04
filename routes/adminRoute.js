import express from 'express'
import { addDoctor,allDoctors,loginAdmin, appointmentsAdmin,changeAvailability, appointmentCancel, adminDashboard } from '../controllers/adminController.js'
import upload from '../middlewares/multer.js'
import authAdmin from '../middlewares/authAdmin.js'

const adminRouter = express.Router()

adminRouter.post('/addDoctor',authAdmin,upload.single('image'),addDoctor)
adminRouter.post('/loginAdmin',loginAdmin)
adminRouter.post('/allDoctors',authAdmin,allDoctors)
adminRouter.post('/change-availability',authAdmin,changeAvailability)
adminRouter.get('/appointments',authAdmin,appointmentsAdmin)
adminRouter.post('/cancel-appointment', authAdmin,appointmentCancel)
adminRouter.get('/dashboard',authAdmin,adminDashboard)

export default adminRouter