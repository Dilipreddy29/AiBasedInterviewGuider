/**
 * @module services/autoSeeder
 * 
 * Automatically seeds the database with default interview questions
 * if none exist. Called on server startup to guarantee questions
 * are always available — the system will NEVER show "No questions found".
 */

const Question = require('../models/Question');

const DEFAULT_QUESTIONS = [
    // ═══════════════════════════════════════════
    //  HR QUESTIONS
    // ═══════════════════════════════════════════

    // HR — Easy
    { text: 'Can you tell me a little bit about yourself and your background?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'Why do you want to work for our company?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'What are your greatest professional strengths?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'Where do you see yourself in five years?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'What is your greatest weakness, and how are you working to improve it?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'How do you handle stress and tight deadlines?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'Describe a time when you worked successfully as part of a team.', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'What are you looking for in your next role?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'What motivates you to perform well in your job?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'Why are you leaving your current position?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'How do you prioritize your daily tasks?', category: 'HR', difficulty: 'Easy', role: 'General' },
    { text: 'What is your proudest professional achievement?', category: 'HR', difficulty: 'Easy', role: 'General' },

    // HR — Medium
    { text: 'Describe a conflict you had with a coworker and how you resolved it.', category: 'HR', difficulty: 'Medium', role: 'General' },
    { text: 'Tell me about a time you failed or made a significant mistake. What did you learn?', category: 'HR', difficulty: 'Medium', role: 'General' },
    { text: 'How do you handle working with someone who has a completely different working style?', category: 'HR', difficulty: 'Medium', role: 'General' },
    { text: 'Describe a situation where you had to adapt quickly to significant changes at work.', category: 'HR', difficulty: 'Medium', role: 'General' },
    { text: 'Tell me about a time you disagreed with your manager. How did you handle the situation?', category: 'HR', difficulty: 'Medium', role: 'General' },
    { text: 'Describe a project that did not go according to plan and how you course-corrected.', category: 'HR', difficulty: 'Medium', role: 'General' },
    { text: 'How do you measure success in your career?', category: 'HR', difficulty: 'Medium', role: 'General' },
    { text: 'Describe a time you received negative feedback and how you reacted.', category: 'HR', difficulty: 'Medium', role: 'General' },

    // HR — Hard
    { text: 'Tell me about a time when you completely overhauled a broken process. What was the resistance and the outcome?', category: 'HR', difficulty: 'Hard', role: 'General' },
    { text: 'Can you provide an example of when you had to make a tough ethical decision at work?', category: 'HR', difficulty: 'Hard', role: 'General' },
    { text: 'Describe a situation where you inherited a failing project and successfully turned it around.', category: 'HR', difficulty: 'Hard', role: 'General' },
    { text: 'Tell me about a time you had to mediate a serious dispute between two key stakeholders.', category: 'HR', difficulty: 'Hard', role: 'General' },

    // ═══════════════════════════════════════════
    //  TECHNICAL QUESTIONS
    // ═══════════════════════════════════════════

    // Technical — Easy (Java / React / DSA / General)
    { text: 'What is the difference between let, const, and var in JavaScript?', category: 'Technical', difficulty: 'Easy', role: 'Frontend Developer' },
    { text: 'Explain the concept of closures in JavaScript.', category: 'Technical', difficulty: 'Easy', role: 'Frontend Developer' },
    { text: 'How does the virtual DOM work in React?', category: 'Technical', difficulty: 'Easy', role: 'Frontend Developer' },
    { text: 'What are React Hooks? Can you name a few core ones?', category: 'Technical', difficulty: 'Easy', role: 'Frontend Developer' },
    { text: 'What is the difference between a stack and a queue?', category: 'Technical', difficulty: 'Easy', role: 'General' },
    { text: 'What are the common HTTP methods and when would you use them?', category: 'Technical', difficulty: 'Easy', role: 'Backend Developer' },
    { text: 'Explain the concept of RESTful APIs.', category: 'Technical', difficulty: 'Easy', role: 'Backend Developer' },
    { text: 'What is the difference between SQL and NoSQL databases?', category: 'Technical', difficulty: 'Easy', role: 'Backend Developer' },
    { text: 'Explain what promises are in JavaScript.', category: 'Technical', difficulty: 'Easy', role: 'General' },
    { text: 'What does the this keyword mean in JavaScript?', category: 'Technical', difficulty: 'Easy', role: 'Frontend Developer' },
    { text: 'What is an ORM (Object-Relational Mapping)?', category: 'Technical', difficulty: 'Easy', role: 'Backend Developer' },
    { text: 'What is a primary key and foreign key in SQL?', category: 'Technical', difficulty: 'Easy', role: 'Backend Developer' },
    { text: 'What is Git and why is it important?', category: 'Technical', difficulty: 'Easy', role: 'General' },
    { text: 'What is the difference between an abstract class and an interface in Java?', category: 'Technical', difficulty: 'Easy', role: 'General' },
    { text: 'Explain the concept of Object-Oriented Programming and its four pillars.', category: 'Technical', difficulty: 'Easy', role: 'General' },
    { text: 'What is the difference between ArrayList and LinkedList in Java?', category: 'Technical', difficulty: 'Easy', role: 'General' },

    // Technical — Medium
    { text: 'How would you optimize the performance of a React application?', category: 'Technical', difficulty: 'Medium', role: 'Frontend Developer' },
    { text: 'What is CORS, and how do you handle CORS issues in the backend?', category: 'Technical', difficulty: 'Medium', role: 'Backend Developer' },
    { text: 'How does Node.js handle asynchronous operations despite being single-threaded?', category: 'Technical', difficulty: 'Medium', role: 'Backend Developer' },
    { text: 'Explain how React Context API works and when you would use it over Redux.', category: 'Technical', difficulty: 'Medium', role: 'Frontend Developer' },
    { text: 'Describe the architectural differences between Monolithic and Microservices architectures.', category: 'Technical', difficulty: 'Medium', role: 'General' },
    { text: 'Walk me through how you would implement JWT authentication in a REST API.', category: 'Technical', difficulty: 'Medium', role: 'Backend Developer' },
    { text: 'What is database normalization? Explain 1NF, 2NF, and 3NF.', category: 'Technical', difficulty: 'Medium', role: 'Backend Developer' },
    { text: 'Describe the concept of time complexity and give examples of O(n) and O(n squared) algorithms.', category: 'Technical', difficulty: 'Medium', role: 'General' },
    { text: 'Explain Server-Side Rendering (SSR) vs Client-Side Rendering (CSR).', category: 'Technical', difficulty: 'Medium', role: 'Frontend Developer' },
    { text: 'How do you detect and prevent memory leaks in JavaScript?', category: 'Technical', difficulty: 'Medium', role: 'General' },
    { text: 'Explain the difference between HashMap and TreeMap in Java.', category: 'Technical', difficulty: 'Medium', role: 'General' },
    { text: 'What is the difference between process and thread in an operating system?', category: 'Technical', difficulty: 'Medium', role: 'General' },
    { text: 'Explain the concept of Dependency Injection and its benefits.', category: 'Technical', difficulty: 'Medium', role: 'General' },

    // Technical — Hard
    { text: 'Design a URL shortening service like Bitly. What database and caching layers would you choose?', category: 'Technical', difficulty: 'Hard', role: 'General' },
    { text: 'Explain how the V8 JavaScript engine works internally.', category: 'Technical', difficulty: 'Hard', role: 'General' },
    { text: 'Write and explain an algorithm to reverse a linked list in O(n) time.', category: 'Technical', difficulty: 'Hard', role: 'General' },
    { text: 'How would you handle scaling a Node.js server experiencing CPU-bound latency spikes?', category: 'Technical', difficulty: 'Hard', role: 'Backend Developer' },
    { text: 'Design a real-time collaborative text editor like Google Docs.', category: 'Technical', difficulty: 'Hard', role: 'General' },
    { text: 'What is the CAP theorem and how does it apply to distributed database systems?', category: 'Technical', difficulty: 'Hard', role: 'General' },
    { text: 'How would you design a distributed rate limiter for a public API?', category: 'Technical', difficulty: 'Hard', role: 'Backend Developer' },
    { text: 'Explain the trade-offs of using GraphQL vs REST in a high-traffic environment.', category: 'Technical', difficulty: 'Hard', role: 'Backend Developer' },
    { text: 'How do you handle distributed transactions across multiple microservices? Explain the Saga pattern.', category: 'Technical', difficulty: 'Hard', role: 'General' },
    { text: 'Describe how you would implement an idempotent API endpoint for payment processing.', category: 'Technical', difficulty: 'Hard', role: 'Backend Developer' },

    // ═══════════════════════════════════════════
    //  COMMUNICATION QUESTIONS
    // ═══════════════════════════════════════════

    // Communication — Easy
    { text: 'Explain a complex technical concept to a non-technical person. Use Cloud Computing as an example.', category: 'Communication', difficulty: 'Easy', role: 'General' },
    { text: 'How do you ensure your emails or written messages are clearly understood?', category: 'Communication', difficulty: 'Easy', role: 'General' },
    { text: 'Can you provide an example of how you successfully communicated a new idea to your team?', category: 'Communication', difficulty: 'Easy', role: 'General' },
    { text: 'How do you handle feedback when it is delivered aggressively or poorly?', category: 'Communication', difficulty: 'Easy', role: 'General' },
    { text: 'Describe a time when you had to ask for help on a project.', category: 'Communication', difficulty: 'Easy', role: 'General' },
    { text: 'How do you keep your manager informed about your progress?', category: 'Communication', difficulty: 'Easy', role: 'General' },
    { text: 'Describe your communication style compared to your colleagues.', category: 'Communication', difficulty: 'Easy', role: 'General' },
    { text: 'What steps do you take to improve your active listening skills?', category: 'Communication', difficulty: 'Easy', role: 'General' },

    // Communication — Medium
    { text: 'Tell me about a time when you had to communicate a significant change in scope to a client.', category: 'Communication', difficulty: 'Medium', role: 'General' },
    { text: 'How do you pitch an innovative idea when you know the audience is naturally skeptical?', category: 'Communication', difficulty: 'Medium', role: 'General' },
    { text: 'Describe a situation where a miscommunication almost caused a project to fail. How did you handle it?', category: 'Communication', difficulty: 'Medium', role: 'General' },
    { text: 'How do you convey bad news to management or stakeholders without damaging morale?', category: 'Communication', difficulty: 'Medium', role: 'General' },
    { text: 'Tell me about a time you successfully persuaded someone to see things your way.', category: 'Communication', difficulty: 'Medium', role: 'General' },
    { text: 'How do you facilitate a brainstorming session to ensure all voices are heard?', category: 'Communication', difficulty: 'Medium', role: 'General' },
    { text: 'How do you handle communicating technical downtime to non-technical users?', category: 'Communication', difficulty: 'Medium', role: 'General' },

    // Communication — Hard
    { text: 'Imagine you have to present an impromptu 5-minute defense of a controversial company policy. How do you structure it?', category: 'Communication', difficulty: 'Hard', role: 'General' },
    { text: 'How do you de-escalate a highly emotional customer who is threatening legal action?', category: 'Communication', difficulty: 'Hard', role: 'General' },
    { text: 'Describe a scenario where you had to be the sole voice of reason against a groupthink decision.', category: 'Communication', difficulty: 'Hard', role: 'General' },
    { text: 'How do you maintain absolute transparency without inducing panic during an evolving crisis?', category: 'Communication', difficulty: 'Hard', role: 'General' },
    { text: 'How do you effectively debate a subject matter expert when you are not an expert yourself?', category: 'Communication', difficulty: 'Hard', role: 'General' },
];

/**
 * Checks if default questions exist in the database.
 * If none are found, inserts the full default question bank.
 * 
 * This is safe to call multiple times — it only inserts if the
 * collection has zero non-custom questions.
 * 
 * @returns {Promise<boolean>} true if seeding occurred, false if questions already existed
 */
const ensureDefaultQuestions = async () => {
    try {
        const existingCount = await Question.countDocuments({ isCustom: { $ne: true } });
        
        if (existingCount > 0) {
            console.log(`✅ Question bank OK — ${existingCount} default questions found`);
            return false;
        }

        console.log('⚠️  No default questions found — auto-seeding question bank...');
        const result = await Question.insertMany(DEFAULT_QUESTIONS, { ordered: false });
        console.log(`✅ Auto-seeded ${result.length} default questions successfully`);
        return true;
    } catch (error) {
        // If some duplicates exist, insertMany with ordered:false will still insert non-dupes
        if (error.code === 11000) {
            console.log('✅ Auto-seeder completed with some duplicates skipped');
            return true;
        }
        console.error('❌ Auto-seeder error (non-fatal):', error.message);
        return false;
    }
};

module.exports = { ensureDefaultQuestions, DEFAULT_QUESTIONS };
