const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');
const Question = require('../models/Question');

const seedData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB for seeding');

        // Clear existing data
        await User.deleteMany({});
        await Question.deleteMany({});
        console.log('🗑️  Cleared existing users and questions');

        // Create admin user
        const admin = await User.create({
            name: 'Admin',
            email: 'admin@interview.com',
            password: 'Admin@123',
            role: 'admin',
            isActive: true
        });
        console.log(`👤 Admin user created: ${admin.email}`);

        // Seed sample questions
        const questions = [
            // HR — Easy
            { text: 'Tell me about yourself and your background.', category: 'HR', difficulty: 'Easy', role: 'General' },
            { text: 'Why are you interested in this position?', category: 'HR', difficulty: 'Easy', role: 'General' },
            { text: 'What are your greatest strengths?', category: 'HR', difficulty: 'Easy', role: 'General' },

            // HR — Medium
            { text: 'Describe a challenging situation at work and how you handled it.', category: 'HR', difficulty: 'Medium', role: 'General' },
            { text: 'Where do you see yourself in 5 years?', category: 'HR', difficulty: 'Medium', role: 'General' },
            { text: 'How do you handle conflict with a coworker?', category: 'HR', difficulty: 'Medium', role: 'General' },

            // HR — Hard
            { text: 'Tell me about a time you failed and what you learned from it.', category: 'HR', difficulty: 'Hard', role: 'General' },
            { text: 'How would you handle a situation where your manager disagrees with your approach?', category: 'HR', difficulty: 'Hard', role: 'General' },

            // Technical — Easy
            { text: 'What is the difference between a stack and a queue?', category: 'Technical', difficulty: 'Easy', role: 'SDE' },
            { text: 'Explain the concept of version control and why it is important.', category: 'Technical', difficulty: 'Easy', role: 'SDE' },

            // Technical — Medium
            { text: 'Explain the difference between SQL and NoSQL databases. When would you use each?', category: 'Technical', difficulty: 'Medium', role: 'SDE' },
            { text: 'What is RESTful API design? Explain the key principles.', category: 'Technical', difficulty: 'Medium', role: 'SDE' },
            { text: 'Describe the concept of time complexity and give examples of O(n) and O(n²) algorithms.', category: 'Technical', difficulty: 'Medium', role: 'SDE' },

            // Technical — Hard
            { text: 'Design a scalable URL shortener service. Discuss the architecture, database schema, and potential bottlenecks.', category: 'Technical', difficulty: 'Hard', role: 'SDE' },
            { text: 'Explain the CAP theorem and how it applies to distributed database systems.', category: 'Technical', difficulty: 'Hard', role: 'SDE' },

            // Communication — Easy
            { text: 'How would you explain a complex technical concept to a non-technical stakeholder?', category: 'Communication', difficulty: 'Easy', role: 'General' },
            { text: 'Describe your communication style when working in a team.', category: 'Communication', difficulty: 'Easy', role: 'General' },

            // Communication — Medium
            { text: 'Give an example of a time you had to persuade someone to see things your way.', category: 'Communication', difficulty: 'Medium', role: 'General' },
            { text: 'How do you handle giving constructive criticism to a teammate?', category: 'Communication', difficulty: 'Medium', role: 'General' },

            // Communication — Hard
            { text: 'Describe a situation where miscommunication led to a project issue. How did you resolve it and prevent future occurrences?', category: 'Communication', difficulty: 'Hard', role: 'General' },
        ];

        const inserted = await Question.insertMany(questions);
        console.log(`📝 ${inserted.length} sample questions seeded`);

        console.log('\n🎉 Seed completed successfully!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('Admin login: admin@interview.com / Admin@123');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        process.exit(0);
    } catch (error) {
        console.error('❌ Seed error:', error.message);
        process.exit(1);
    }
};

seedData();
