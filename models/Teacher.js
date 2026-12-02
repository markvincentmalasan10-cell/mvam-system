const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
    {
        name: { 
            type: String, 
            required: true, 
            trim: true 
        },
        email: { 
            type: String, 
            required: true, 
            unique: true, 
            lowercase: true, 
            trim: true 
        },
        photo: { 
            type: String, 
            default: "" 
        },
        department: { 
            type: String, 
            required: true, 
            trim: true 
        },
        subject: { 
            type: String, 
            required: true, 
            trim: true 
        }
    }, 
    { 
        timestamps: true 
    }
);

module.exports = mongoose.model("Teacher", teacherSchema);
