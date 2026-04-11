// seed.js — Run with: node seed.js
// Populates the database with the mentors shown in the UI

require('dotenv').config();
const mongoose = require('mongoose');
const Mentor = require('./models/Mentor');
const User = require('./models/user');
const connectDB = require('./config/db');

const mentors = [
  {
    name: 'Priya Singh',
    title: 'Senior Software Engineer at Google',
    bio: 'I help students crack coding interviews and build real-world projects. 5+ years experience in MERN stack.',
    skills: ['React', 'Node.js', 'System Design'],
    category: 'Web Dev',
    pricePerSession: 500,
    avatarSeed: 'mentor1',
    averageRating: 5.0,
    totalReviews: 48,
    reviews: [],
  },
  {
    name: 'Amit Verma',
    title: 'Tech Lead at Microsoft',
    bio: 'DSA expert with focus on competitive programming. I have mentored 100+ students for placements.',
    skills: ['DSA', 'C++', 'Algorithms'],
    category: 'DSA',
    pricePerSession: 600,
    avatarSeed: 'mentor2',
    averageRating: 4.8,
    totalReviews: 61,
    reviews: [],
  },
  {
    name: 'Sneha Patel',
    title: 'Data Scientist at Amazon',
    bio: 'Python and ML specialist. I make complex topics easy to understand for beginners.',
    skills: ['Python', 'Machine Learning', 'SQL'],
    category: 'Data Science',
    pricePerSession: 700,
    avatarSeed: 'mentor3',
    averageRating: 4.9,
    totalReviews: 52,
    reviews: [],
  },
  {
    name: 'Rohit Kumar',
    title: 'Full Stack Developer at Flipkart',
    bio: 'Building apps for 4 years. I focus on practical skills that companies actually want.',
    skills: ['JavaScript', 'MongoDB', 'Express'],
    category: 'Web Dev',
    pricePerSession: 450,
    avatarSeed: 'mentor4',
    averageRating: 4.6,
    totalReviews: 29,
    reviews: [],
  },
  {
    name: 'Ananya Gupta',
    title: 'Mobile Developer at Swiggy',
    bio: 'React Native and Flutter expert. I teach how to build apps from scratch to play store.',
    skills: ['React Native', 'Flutter', 'Firebase'],
    category: 'Mobile',
    pricePerSession: 550,
    avatarSeed: 'mentor5',
    averageRating: 4.7,
    totalReviews: 41,
    reviews: [],
  },
  {
    name: 'Vikash Jha',
    title: 'Backend Engineer at Razorpay',
    bio: 'Backend specialist with Java and Spring Boot. I help with low-level design concepts.',
    skills: ['Java', 'Spring Boot', 'Microservices'],
    category: 'Backend',
    pricePerSession: 500,
    avatarSeed: 'mentor6',
    averageRating: 4.5,
    totalReviews: 33,
    reviews: [],
  },
];

const demoUser = {
  name: 'Rahul Sharma',
  email: 'rahul@example.com',
  password: 'rahul1234',
  role: 'Junior Developer',
  bio: 'Learning web development and looking for guidance in React and Node.js',
  skillsToLearn: ['React.js', 'Node.js', 'MongoDB', 'Python', 'Data Structures'],
  joinedDate: new Date('2026-02-23'),
};

const seed = async () => {
  await connectDB();

  console.log('🗑️  Clearing existing data...');
  await Mentor.deleteMany({});
  await User.deleteMany({ email: demoUser.email });

  console.log('🌱 Seeding mentors...');
  await Mentor.insertMany(mentors);

  console.log('👤 Creating demo user...');
  await User.create(demoUser);

  console.log('✅ Seed complete!');
  console.log('');
  console.log('Demo login credentials:');
  console.log('  Email   : rahul@example.com');
  console.log('  Password: rahul1234');
  console.log('');

  mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});