const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// ===== MIDDLEWARE =====
app.use(cors({
    origin: ['http://localhost:8000', 'http://127.0.0.1:8000', '*'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ===== MONGODB CONNECTION =====
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/samadbek_portfolio';

mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 5000
})
.then(() => console.log('✅ MongoDB ga muvaffaqiyatli ulandi'))
.catch(err => console.error('❌ MongoDB xatosi:', err.message));

// ===== MODELS =====
const projectSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    type: { 
        type: String, 
        required: true, 
        enum: ['brandface', 'mobilograf', 'kino'] 
    },
    description: { type: String, trim: true },
    date: { type: Date, default: Date.now },
    status: { 
        type: String, 
        enum: ['done', 'progress'], 
        default: 'progress' 
    },
    imageUrl: String,
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const messageSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    message: { type: String, required: true, trim: true },
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true }
});

const Project = mongoose.model('Project', projectSchema);
const Message = mongoose.model('Message', messageSchema);
const User = mongoose.model('User', userSchema);

// ===== AUTH MIDDLEWARE =====
const auth = (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        if (!token) {
            return res.status(401).json({ success: false, message: 'Token talab qilinadi' });
        }
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'samadbek_secret_key_2026');
        req.userId = decoded.userId;
        next();
    } catch (err) {
        res.status(401).json({ success: false, message: 'Token noto\'g\'ri yoki muddati o\'tgan' });
    }
};

// ===== ROUTES =====

// 📦 HEALTH CHECK
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Server is running', timestamp: new Date() });
});

// 🔐 LOGIN
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ success: false, message: 'Foydalanuvchi nomi va parol kerak' });
        }
        
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(401).json({ success: false, message: 'Foydalanuvchi topilmadi' });
        }
        
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Parol noto\'g\'ri' });
        }
        
        const token = jwt.sign(
            { userId: user._id, username: user.username },
            process.env.JWT_SECRET || 'samadbek_secret_key_2026',
            { expiresIn: '7d' }
        );
        
        res.json({
            success: true,
            message: 'Muvaffaqiyatli kirildi',
            token,
            user: {
                id: user._id,
                username: user.username
            }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ success: false, message: 'Server xatosi' });
    }
});

// 📋 PROJECTS - GET ALL
app.get('/api/projects', async (req, res) => {
    try {
        const { type, status, limit = 50 } = req.query;
        let query = {};
        
        if (type) query.type = type;
        if (status) query.status = status;
        
        const projects = await Project.find(query)
            .sort({ date: -1 })
            .limit(parseInt(limit));
        
        res.json({
            success: true,
            count: projects.length,
            data: projects
        });
    } catch (err) {
        console.error('Get projects error:', err);
        res.status(500).json({ success: false, message: 'Loyihalarni olishda xato' });
    }
});

// 📋 PROJECTS - GET ONE
app.get('/api/projects/:id', async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        
        if (!project) {
            return res.status(404).json({ success: false, message: 'Loyiha topilmadi' });
        }
        
        res.json({ success: true, data: project });
    } catch (err) {
        console.error('Get project error:', err);
        res.status(500).json({ success: false, message: 'Loyihani olishda xato' });
    }
});

// ➕ PROJECTS - CREATE
app.post('/api/projects', auth, async (req, res) => {
    try {
        const { name, type, description, date, status, imageUrl } = req.body;
        
        if (!name || !type) {
            return res.status(400).json({ success: false, message: 'Nom va tur majburiy' });
        }
        
        const project = new Project({
            name,
            type,
            description: description || '',
            date: date || new Date(),
            status: status || 'progress',
            imageUrl: imageUrl || ''
        });
        
        await project.save();
        
        res.status(201).json({
            success: true,
            message: 'Loyiha muvaffaqiyatli qo\'shildi',
            data: project
        });
    } catch (err) {
        console.error('Create project error:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Loyihani qo\'shishda xato',
            error: err.message 
        });
    }
});

// ✏️ PROJECTS - UPDATE (NOMINI O'ZGARTIRISH SHU YERDA!)
app.put('/api/projects/:id', auth, async (req, res) => {
    try {
        const { name, type, description, date, status, imageUrl } = req.body;
        
        const updateData = {};
        if (name !== undefined) updateData.name = name.trim();
        if (type !== undefined) updateData.type = type;
        if (description !== undefined) updateData.description = description;
        if (date !== undefined) updateData.date = date;
        if (status !== undefined) updateData.status = status;
        if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
        updateData.updatedAt = new Date();
        
        const project = await Project.findByIdAndUpdate(
            req.params.id,
            { $set: updateData },
            { new: true, runValidators: true }
        );
        
        if (!project) {
            return res.status(404).json({ success: false, message: 'Loyiha topilmadi' });
        }
        
        res.json({
            success: true,
            message: 'Loyiha muvaffaqiyatli yangilandi',
            data: project
        });
    } catch (err) {
        console.error('Update project error:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Loyihani yangilashda xato',
            error: err.message 
        });
    }
});

// 🗑️ PROJECTS - DELETE
app.delete('/api/projects/:id', auth, async (req, res) => {
    try {
        const project = await Project.findByIdAndDelete(req.params.id);
        
        if (!project) {
            return res.status(404).json({ success: false, message: 'Loyiha topilmadi' });
        }
        
        res.json({
            success: true,
            message: 'Loyiha muvaffaqiyatli o\'chirildi'
        });
    } catch (err) {
        console.error('Delete project error:', err);
        res.status(500).json({ success: false, message: 'Loyihani o\'chirishda xato' });
    }
});

// 📬 MESSAGES - GET ALL (Admin only)
app.get('/api/messages', auth, async (req, res) => {
    try {
        const messages = await Message.find().sort({ createdAt: -1 }).limit(100);
        
        res.json({
            success: true,
            count: messages.length,
            data: messages
        });
    } catch (err) {
        console.error('Get messages error:', err);
        res.status(500).json({ success: false, message: 'Xabarlarni olishda xato' });
    }
});

// 📬 MESSAGES - CREATE (Public)
app.post('/api/messages', async (req, res) => {
    try {
        const { name, email, phone, message } = req.body;
        
        if (!name || !email || !message) {
            return res.status(400).json({ success: false, message: 'Ism, email va xabar majburiy' });
        }
        
        const newMessage = new Message({ name, email, phone: phone || '', message });
        await newMessage.save();
        
        res.status(201).json({
            success: true,
            message: 'Xabaringiz yuborildi! Tez orada javob beramiz.'
        });
    } catch (err) {
        console.error('Create message error:', err);
        res.status(500).json({ success: false, message: 'Xabar yuborishda xato' });
    }
});

// 📬 MESSAGES - MARK AS READ
app.patch('/api/messages/:id/read', auth, async (req, res) => {
    try {
        const message = await Message.findByIdAndUpdate(
            req.params.id,
            { isRead: true },
            { new: true }
        );
        
        if (!message) {
            return res.status(404).json({ success: false, message: 'Xabar topilmadi' });
        }
        
        res.json({ success: true, data: message });
    } catch (err) {
        console.error('Update message error:', err);
        res.status(500).json({ success: false, message: 'Xabarni yangilashda xato' });
    }
});

// 🗑️ MESSAGES - DELETE
app.delete('/api/messages/:id', auth, async (req, res) => {
    try {
        const message = await Message.findByIdAndDelete(req.params.id);
        
        if (!message) {
            return res.status(404).json({ success: false, message: 'Xabar topilmadi' });
        }
        
        res.json({ success: true, message: 'Xabar o\'chirildi' });
    } catch (err) {
        console.error('Delete message error:', err);
        res.status(500).json({ success: false, message: 'Xabarni o\'chirishda xato' });
    }
});

// 👤 ADMIN - CREATE FIRST USER (Run once for setup)
app.post('/api/setup/admin', async (req, res) => {
    try {
        // Check if admin already exists
        const existing = await User.findOne({ username: 'admin' });
        if (existing) {
            return res.status(400).json({ success: false, message: 'Admin allaqachon mavjud' });
        }
        
        const hashedPassword = await bcrypt.hash('admin123', 12);
        const admin = new User({
            username: 'admin',
            password: hashedPassword
        });
        await admin.save();
        
        res.json({ success: true, message: 'Admin foydalanuvchi yaratildi' });
    } catch (err) {
        console.error('Setup error:', err);
        res.status(500).json({ success: false, message: 'Admin yaratishda xato' });
    }
});

// ===== ERROR HANDLING =====
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ success: false, message: 'Ichki server xatosi' });
});

app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint topilmadi' });
});

// ===== START SERVER =====
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server http://localhost:${PORT} da ishlayapti`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    await mongoose.connection.close();
    console.log('🔌 MongoDB ulanishi yopildi');
    process.exit(0);
});