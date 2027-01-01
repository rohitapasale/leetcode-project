
const validate_user = require("../utilis/validate_user");
const jwt = require("jsonwebtoken");
const user = require("../model/user");
const bcrypt = require("bcrypt");
require("dotenv").config();
const pass = process.env.pass;

function formatUser(userDoc) {
    return {
        _id: userDoc._id,
        name: userDoc.name,
        email: userDoc.email,
        role: userDoc.role,
    };
}

const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 1000,
};

async function register_user(req, res) {
    try {
        await validate_user(req.body);
        req.body.password = await bcrypt.hash(req.body.password, 8);
        req.body.role = "user";
        const user1 = await user.create(req.body);
        const token = jwt.sign(
            {
                _id: user1._id,
                email: user1.email,
                role: "user",
            },
            process.env.pass,
            {
                expiresIn: 60 * 60,
            }
        );
        res.cookie("token", token, cookieOptions);
        res.status(201).json({
            user: formatUser(user1),
            message: "User registered successfully",
        });
    } catch (err) {
        res.status(400).json({ message: err.message || "Registration failed" });
    }
}

async function login(req, res) {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            throw new Error("Give email and password");
        }
        const user1 = await user.findOne({ email: email });
        if (!user1) {
            throw new Error("Invalid credentials");
        }
        const valid = await bcrypt.compare(password, user1.password);
        if (!valid) {
            throw new Error("Invalid credentials");
        }

        const token = jwt.sign(
            {
                _id: user1._id,
                email: user1.email,
                role: user1.role,
            },
            pass,
            {
                expiresIn: 60 * 60,
            }
        );
        res.cookie("token", token, cookieOptions);
        res.status(200).json({
            user: formatUser(user1),
            message: "User logged in successfully",
        });
    } catch (err) {
        res.status(401).json({ message: err.message || "Invalid credentials" });
    }
}

async function adminregister(req, res) {
    try {
        await validate_user(req.body);
        req.body.password = await bcrypt.hash(req.body.password, 8);
        req.body.role = "admin";
        const user1 = await user.create(req.body);
        const token = jwt.sign(
            {
                _id: user1._id,
                email: user1.email,
                role: "admin",
            },
            process.env.pass,
            {
                expiresIn: 60 * 60,
            }
        );
        res.cookie("token", token, cookieOptions);
        res.status(201).json({
            user: formatUser(user1),
            message: "Admin registered successfully",
        });
    } catch (err) {
        res.status(400).json({ message: err.message || "Registration failed" });
    }
}

async function checkAuth(req, res) {
    try {
        res.status(200).json({
            user: formatUser(req.result),
            message: "Valid user",
        });
    } catch (err) {
        res.status(401).json({ message: err.message || "Unauthorized" });
    }
}

module.exports = { register_user, login, adminregister, checkAuth };