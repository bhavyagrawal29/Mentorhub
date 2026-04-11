// ============================================
// MENTOR HUB - Backend Server
// Simple Node.js + Express Server
// ============================================

const express = require('express');
const fs = require('fs');
const path = require('path');

// Create express app
const app = express();
const PORT = 3000;

// Middleware to parse JSON data
app.use(express.json());

// Serve static files (HTML, CSS, JS)
app.use(express.static(__dirname));

// ============================================
// DATABASE FILE PATH
// We use a JSON file to store data (simple for beginners)
// ============================================
const DATA_FILE = path.join(__dirname, 'database.json');

// Function to read data from JSON file
function readData() {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        // If file doesn't exist, return empty structure
        return {
            juniors: [],
            mentors: [],
            bookings: [],
            reviews: []
        };
    }
}

// Function to write data to JSON file
function writeData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ============================================
// JUNIOR ROUTES
// ============================================

// Register new junior
app.post('/api/junior/register', (req, res) => {
    const { name, email, password, skills } = req.body;
    
    // Check if all fields are provided
    if (!name || !email || !password) {
        return res.status(400).json({ 
            success: false, 
            message: 'Please fill all fields' 
        });
    }
    
    const data = readData();
    
    // Check if email already exists
    const existingUser = data.juniors.find(j => j.email === email);
    if (existingUser) {
        return res.status(400).json({ 
            success: false, 
            message: 'Email already registered' 
        });
    }
    
    // Create new junior
    const newJunior = {
        id: Date.now(),
        name: name,
        email: email,
        password: password,
        skills: skills || [],
        joinDate: new Date().toISOString(),
        daysActive: 1,
        sessionsCompleted: 0,
        hoursLearned: 0,
        mentorsConnected: 0,
        walletBalance: 0
    };
    
    data.juniors.push(newJunior);
    writeData(data);
    
    res.json({ 
        success: true, 
        message: 'Registration successful',
        junior: newJunior
    });
});

// Login junior
app.post('/api/junior/login', (req, res) => {
    const { email, password } = req.body;
    
    const data = readData();
    
    // Find junior by email and password
    const junior = data.juniors.find(
        j => j.email === email && j.password === password
    );
    
    if (!junior) {
        return res.status(401).json({ 
            success: false, 
            message: 'Invalid email or password' 
        });
    }
    
    // Update days active
    const joinDate = new Date(junior.joinDate);
    const today = new Date();
    const diffTime = Math.abs(today - joinDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    junior.daysActive = diffDays;
    
    writeData(data);
    
    res.json({ 
        success: true, 
        message: 'Login successful',
        junior: junior
    });
});

// Get junior profile
app.get('/api/junior/:id', (req, res) => {
    const juniorId = parseInt(req.params.id);
    const data = readData();
    
    const junior = data.juniors.find(j => j.id === juniorId);
    
    if (!junior) {
        return res.status(404).json({ 
            success: false, 
            message: 'Junior not found' 
        });
    }
    
    res.json({ success: true, junior: junior });
});

// Update junior profile
app.put('/api/junior/:id', (req, res) => {
    const juniorId = parseInt(req.params.id);
    const updates = req.body;
    
    const data = readData();
    
    const juniorIndex = data.juniors.findIndex(j => j.id === juniorId);
    
    if (juniorIndex === -1) {
        return res.status(404).json({ 
            success: false, 
            message: 'Junior not found' 
        });
    }
    
    // Update fields
    data.juniors[juniorIndex] = {
        ...data.juniors[juniorIndex],
        ...updates
    };
    
    writeData(data);
    
    res.json({ 
        success: true, 
        message: 'Profile updated',
        junior: data.juniors[juniorIndex]
    });
});

// ============================================
// MENTOR ROUTES
// ============================================

// Get all mentors
app.get('/api/mentors', (req, res) => {
    const data = readData();
    
    let mentors = data.mentors;
    
    // Search by name or skill
    const search = req.query.search;
    if (search) {
        const searchLower = search.toLowerCase();
        mentors = mentors.filter(m => 
            m.name.toLowerCase().includes(searchLower) ||
            m.skills.some(s => s.toLowerCase().includes(searchLower))
        );
    }
    
    // Filter by category
    const category = req.query.category;
    if (category && category !== 'All') {
        mentors = mentors.filter(m => m.category === category);
    }
    
    // Sort mentors
    const sortBy = req.query.sort;
    if (sortBy === 'rating') {
        mentors.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'price-low') {
        mentors.sort((a, b) => a.pricePerSession - b.pricePerSession);
    } else if (sortBy === 'price-high') {
        mentors.sort((a, b) => b.pricePerSession - a.pricePerSession);
    }
    
    res.json({ success: true, mentors: mentors });
});

// Get single mentor
app.get('/api/mentors/:id', (req, res) => {
    const mentorId = parseInt(req.params.id);
    const data = readData();
    
    const mentor = data.mentors.find(m => m.id === mentorId);
    
    if (!mentor) {
        return res.status(404).json({ 
            success: false, 
            message: 'Mentor not found' 
        });
    }
    
    // Get reviews for this mentor
    const reviews = data.reviews.filter(r => r.mentorId === mentorId);
    
    res.json({ 
        success: true, 
        mentor: mentor,
        reviews: reviews
    });
});

// ============================================
// BOOKING ROUTES
// ============================================

// Create new booking
app.post('/api/bookings', (req, res) => {
    const { juniorId, mentorId, date, time, topic } = req.body;
    
    if (!juniorId || !mentorId || !date || !time) {
        return res.status(400).json({ 
            success: false, 
            message: 'Please fill all booking details' 
        });
    }
    
    const data = readData();
    
    // Find mentor to get price
    const mentor = data.mentors.find(m => m.id === mentorId);
    if (!mentor) {
        return res.status(404).json({ 
            success: false, 
            message: 'Mentor not found' 
        });
    }
    
    // Find junior to check wallet
    const junior = data.juniors.find(j => j.id === juniorId);
    if (!junior) {
        return res.status(404).json({ 
            success: false, 
            message: 'Junior not found' 
        });
    }
    
    // Check if junior has enough balance
    if (junior.walletBalance < mentor.pricePerSession) {
        return res.status(400).json({ 
            success: false, 
            message: 'Not enough balance. Please add money to wallet.' 
        });
    }
    
    // Create booking
    const newBooking = {
        id: Date.now(),
        juniorId: juniorId,
        mentorId: mentorId,
        mentorName: mentor.name,
        date: date,
        time: time,
        topic: topic || 'General Session',
        price: mentor.pricePerSession,
        status: 'confirmed',
        createdAt: new Date().toISOString()
    };
    
    // Deduct money from wallet
    const juniorIndex = data.juniors.findIndex(j => j.id === juniorId);
    data.juniors[juniorIndex].walletBalance -= mentor.pricePerSession;
    data.juniors[juniorIndex].sessionsCompleted += 1;
    data.juniors[juniorIndex].hoursLearned += 1;
    
    // Update mentor's connected juniors
    const mentorIndex = data.mentors.findIndex(m => m.id === mentorId);
    data.mentors[mentorIndex].totalSessions += 1;
    
    data.bookings.push(newBooking);
    writeData(data);
    
    res.json({ 
        success: true, 
        message: 'Booking confirmed',
        booking: newBooking
    });
});

// Get bookings for a junior
app.get('/api/bookings/junior/:id', (req, res) => {
    const juniorId = parseInt(req.params.id);
    const data = readData();
    
    const bookings = data.bookings.filter(b => b.juniorId === juniorId);
    
    res.json({ success: true, bookings: bookings });
});

// Cancel booking
app.delete('/api/bookings/:id', (req, res) => {
    const bookingId = parseInt(req.params.id);
    const data = readData();
    
    const bookingIndex = data.bookings.findIndex(b => b.id === bookingId);
    
    if (bookingIndex === -1) {
        return res.status(404).json({ 
            success: false, 
            message: 'Booking not found' 
        });
    }
    
    const booking = data.bookings[bookingIndex];
    
    // Refund money to junior
    const juniorIndex = data.juniors.findIndex(j => j.id === booking.juniorId);
    if (juniorIndex !== -1) {
        data.juniors[juniorIndex].walletBalance += booking.price;
    }
    
    // Remove booking
    data.bookings.splice(bookingIndex, 1);
    writeData(data);
    
    res.json({ 
        success: true, 
        message: 'Booking cancelled and refunded' 
    });
});

// ============================================
// REVIEW ROUTES
// ============================================

// Add review
app.post('/api/reviews', (req, res) => {
    const { juniorId, mentorId, rating, comment } = req.body;
    
    if (!juniorId || !mentorId || !rating) {
        return res.status(400).json({ 
            success: false, 
            message: 'Please provide rating' 
        });
    }
    
    const data = readData();
    
    // Get junior name
    const junior = data.juniors.find(j => j.id === juniorId);
    
    // Create review
    const newReview = {
        id: Date.now(),
        juniorId: juniorId,
        juniorName: junior ? junior.name : 'Anonymous',
        mentorId: mentorId,
        rating: rating,
        comment: comment || '',
        createdAt: new Date().toISOString()
    };
    
    data.reviews.push(newReview);
    
    // Update mentor rating
    const mentorReviews = data.reviews.filter(r => r.mentorId === mentorId);
    const totalRating = mentorReviews.reduce((sum, r) => sum + r.rating, 0);
    const avgRating = totalRating / mentorReviews.length;
    
    const mentorIndex = data.mentors.findIndex(m => m.id === mentorId);
    if (mentorIndex !== -1) {
        data.mentors[mentorIndex].rating = Math.round(avgRating * 10) / 10;
        data.mentors[mentorIndex].totalReviews = mentorReviews.length;
    }
    
    writeData(data);
    
    res.json({ 
        success: true, 
        message: 'Review added',
        review: newReview
    });
});

// Get reviews for mentor
app.get('/api/reviews/mentor/:id', (req, res) => {
    const mentorId = parseInt(req.params.id);
    const data = readData();
    
    const reviews = data.reviews.filter(r => r.mentorId === mentorId);
    
    res.json({ success: true, reviews: reviews });
});

// ============================================
// WALLET ROUTES
// ============================================

// Add money to wallet
app.post('/api/wallet/add', (req, res) => {
    const { juniorId, amount } = req.body;
    
    if (!juniorId || !amount || amount <= 0) {
        return res.status(400).json({ 
            success: false, 
            message: 'Please enter valid amount' 
        });
    }
    
    const data = readData();
    
    const juniorIndex = data.juniors.findIndex(j => j.id === juniorId);
    
    if (juniorIndex === -1) {
        return res.status(404).json({ 
            success: false, 
            message: 'Junior not found' 
        });
    }
    
    data.juniors[juniorIndex].walletBalance += amount;
    writeData(data);
    
    res.json({ 
        success: true, 
        message: 'Money added to wallet',
        newBalance: data.juniors[juniorIndex].walletBalance
    });
});

// Get wallet balance
app.get('/api/wallet/:id', (req, res) => {
    const juniorId = parseInt(req.params.id);
    const data = readData();
    
    const junior = data.juniors.find(j => j.id === juniorId);
    
    if (!junior) {
        return res.status(404).json({ 
            success: false, 
            message: 'Junior not found' 
        });
    }
    
    res.json({ 
        success: true, 
        balance: junior.walletBalance 
    });
});

// ============================================
// START SERVER
// ============================================
app.listen(PORT, () => {
    console.log('=========================================');
    console.log('   MENTOR HUB SERVER STARTED');
    console.log('=========================================');
    console.log('Server running at: http://localhost:' + PORT);
    console.log('=========================================');
    
    // Create database file with sample data if not exists
    if (!fs.existsSync(DATA_FILE)) {
        const sampleData = {
            juniors: [],
            mentors: [
                {
                    id: 1,
                    name: 'Rahul Sharma',
                    email: 'rahul@example.com',
                    title: 'SDE at Google',
                    category: 'Web Dev',
                    skills: ['React', 'Node.js', 'MongoDB'],
                    description: 'I help students build real projects and crack interviews',
                    pricePerSession: 500,
                    rating: 4.8,
                    totalReviews: 45,
                    totalSessions: 120,
                    experience: 5
                },
                {
                    id: 2,
                    name: 'Priya Patel',
                    email: 'priya@example.com',
                    title: 'SDE at Microsoft',
                    category: 'DSA',
                    skills: ['Data Structures', 'Algorithms', 'C++'],
                    description: 'Helping students crack coding interviews at top companies',
                    pricePerSession: 600,
                    rating: 4.9,
                    totalReviews: 78,
                    totalSessions: 200,
                    experience: 6
                },
                {
                    id: 3,
                    name: 'Amit Kumar',
                    email: 'amit@example.com',
                    title: 'SDE at Amazon',
                    category: 'Backend',
                    skills: ['Java', 'Spring Boot', 'AWS'],
                    description: 'Focused on system design and backend development',
                    pricePerSession: 700,
                    rating: 4.7,
                    totalReviews: 32,
                    totalSessions: 85,
                    experience: 4
                },
                {
                    id: 4,
                    name: 'Sneha Reddy',
                    email: 'sneha@example.com',
                    title: 'App Developer at Flipkart',
                    category: 'Mobile',
                    skills: ['Flutter', 'Dart', 'Firebase'],
                    description: 'Building beautiful mobile apps is my passion',
                    pricePerSession: 450,
                    rating: 4.6,
                    totalReviews: 28,
                    totalSessions: 65,
                    experience: 3
                },
                {
                    id: 5,
                    name: 'Vikram Singh',
                    email: 'vikram@example.com',
                    title: 'ML Engineer at Meta',
                    category: 'AI/ML',
                    skills: ['Python', 'TensorFlow', 'Machine Learning'],
                    description: 'Teaching AI and ML from basics to advanced',
                    pricePerSession: 800,
                    rating: 4.9,
                    totalReviews: 56,
                    totalSessions: 150,
                    experience: 7
                },
                {
                    id: 6,
                    name: 'Neha Gupta',
                    email: 'neha@example.com',
                    title: 'Frontend Lead at Swiggy',
                    category: 'Web Dev',
                    skills: ['JavaScript', 'Vue.js', 'CSS'],
                    description: 'Making web development fun and easy to learn',
                    pricePerSession: 400,
                    rating: 4.5,
                    totalReviews: 41,
                    totalSessions: 95,
                    experience: 4
                }
            ],
            bookings: [],
            reviews: []
        };
        writeData(sampleData);
        console.log('Sample data created in database.json');
    }
});