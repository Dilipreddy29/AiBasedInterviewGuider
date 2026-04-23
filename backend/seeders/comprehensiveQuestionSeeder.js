const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Question = require('../models/Question');

dotenv.config();

const questions = [
    // ============== TECHNICAL - EASY ==============
    { text: "What is the difference between let, const, and var in JavaScript?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "Explain the concept of closures in JavaScript.", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "What is a single page application (SPA)?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "How does the virtual DOM work in React?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "What are the common HTTP methods and when would you use them?", category: "Technical", difficulty: "Easy", role: "Backend Developer" },
    { text: "Explain the concept of RESTful APIs.", category: "Technical", difficulty: "Easy", role: "Backend Developer" },
    { text: "What is the difference between SQL and NoSQL databases?", category: "Technical", difficulty: "Easy", role: "Backend Developer" },
    { text: "How does CSS Flexbox differ from CSS Grid?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "What are React Hooks? Can you name a few core ones?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "Explain what promises are in JavaScript.", category: "Technical", difficulty: "Easy", role: "Software Engineer" },
    { text: "What does 'this' keyword mean in JavaScript?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "What is meant by 'hoisting' in JavaScript?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "What is an ORM (Object-Relational Mapping)?", category: "Technical", difficulty: "Easy", role: "Backend Developer" },
    { text: "Can you explain the Box Model in CSS?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "What is a primary key and foreign key in SQL?", category: "Technical", difficulty: "Easy", role: "Backend Developer" },
    { text: "What is Git and why is it important?", category: "Technical", difficulty: "Easy", role: "Software Engineer" },
    { text: "What is the difference between null and undefined?", category: "Technical", difficulty: "Easy", role: "Software Engineer" },
    { text: "How does event handling work in JavaScript?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "What are the differences between class and functional components in React?", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },
    { text: "Explain the fetch API and how to make HTTP requests with it.", category: "Technical", difficulty: "Easy", role: "Frontend Developer" },

    // ============== TECHNICAL - MEDIUM ==============
    { text: "How would you optimize the performance of a React application?", category: "Technical", difficulty: "Medium", role: "Frontend Developer" },
    { text: "Explain the difference between clustered and non-clustered indexes in SQL.", category: "Technical", difficulty: "Medium", role: "Data Engineer" },
    { text: "What is CORS, and how do you handle CORS issues in the backend?", category: "Technical", difficulty: "Medium", role: "Backend Developer" },
    { text: "How does Node.js handle asynchronous operations despite being single-threaded?", category: "Technical", difficulty: "Medium", role: "Backend Developer" },
    { text: "Explain how React Context API works and when you'd use it over Redux.", category: "Technical", difficulty: "Medium", role: "Frontend Developer" },
    { text: "Describe the architectural differences between Monolithic and Microservices architectures.", category: "Technical", difficulty: "Medium", role: "Software Engineer" },
    { text: "What are WebSockets and how do they differ from HTTP long-polling?", category: "Technical", difficulty: "Medium", role: "Backend Developer" },
    { text: "How do you manage state in a complex frontend application?", category: "Technical", difficulty: "Medium", role: "Frontend Developer" },
    { text: "What is database normalization? Explain 1NF, 2NF, and 3NF.", category: "Technical", difficulty: "Medium", role: "Backend Developer" },
    { text: "Walk me through how you'd implement JWT authentication in a REST API.", category: "Technical", difficulty: "Medium", role: "Backend Developer" },
    { text: "What strategies do you use for caching web applications?", category: "Technical", difficulty: "Medium", role: "Software Engineer" },
    { text: "How does event delegation work in JavaScript?", category: "Technical", difficulty: "Medium", role: "Frontend Developer" },
    { text: "Can you explain the concept of Dependency Injection?", category: "Technical", difficulty: "Medium", role: "Software Engineer" },
    { text: "What is the CAP theorem and how does it apply to distributed systems?", category: "Technical", difficulty: "Medium", role: "Backend Developer" },
    { text: "Explain Server-Side Rendering (SSR) vs Client-Side Rendering (CSR).", category: "Technical", difficulty: "Medium", role: "Frontend Developer" },
    { text: "How do you detect and prevent memory leaks in JavaScript?", category: "Technical", difficulty: "Medium", role: "Software Engineer" },
    { text: "Explain the differences between synchronous and asynchronous iteration.", category: "Technical", difficulty: "Medium", role: "Software Engineer" },
    { text: "What is middleware in the context of Express.js?", category: "Technical", difficulty: "Medium", role: "Backend Developer" },
    { text: "How would you implement pagination in a REST API?", category: "Technical", difficulty: "Medium", role: "Backend Developer" },
    { text: "Explain the concept of higher-order components (HOCs) in React.", category: "Technical", difficulty: "Medium", role: "Frontend Developer" },

    // ============== TECHNICAL - HARD ==============
    { text: "Design a URL shortening service like Bitly. What database and caching layers would you choose?", category: "Technical", difficulty: "Hard", role: "System Architect" },
    { text: "Explain how the V8 JavaScript engine works internally.", category: "Technical", difficulty: "Hard", role: "Software Engineer" },
    { text: "Write and explain an algorithm to reverse a linked list in O(n) time.", category: "Technical", difficulty: "Hard", role: "Software Engineer" },
    { text: "How would you handle scaling a Node.js server that is experiencing CPU-bound latency spikes?", category: "Technical", difficulty: "Hard", role: "Backend Developer" },
    { text: "How does React's concurrent mode work, and what problems does it solve?", category: "Technical", difficulty: "Hard", role: "Frontend Developer" },
    { text: "Design a real-time collaborative text editor like Google Docs.", category: "Technical", difficulty: "Hard", role: "System Architect" },
    { text: "Explain B-Trees vs Hash Indexes in databases. When would you use which?", category: "Technical", difficulty: "Hard", role: "Database Admin" },
    { text: "How would you design a distributed rate limiter for a public API?", category: "Technical", difficulty: "Hard", role: "Backend Developer" },
    { text: "What is the Paxos or Raft consensus algorithm used for in distributed systems?", category: "Technical", difficulty: "Hard", role: "Backend Developer" },
    { text: "Describe how you'd implement an idempotent API endpoint for payment processing.", category: "Technical", difficulty: "Hard", role: "Backend Developer" },
    { text: "Explain the trade-offs of using GraphQL vs REST in a high-traffic environment.", category: "Technical", difficulty: "Hard", role: "Backend Developer" },
    { text: "How would you implement custom React Hooks to handle complex debouncing over network requests?", category: "Technical", difficulty: "Hard", role: "Frontend Developer" },
    { text: "Design a system to detect fraudulent transactions in real-time.", category: "Technical", difficulty: "Hard", role: "Data Engineer" },
    { text: "How do you handle distributed transactions across multiple microservices? (e.g., Saga pattern)", category: "Technical", difficulty: "Hard", role: "System Architect" },
    { text: "Explain how WebAssembly might change the landscape of web development.", category: "Technical", difficulty: "Hard", role: "Frontend Developer" },
    { text: "Describe the underlying implementation of Python's GIL or Ruby's GVL.", category: "Technical", difficulty: "Hard", role: "Software Engineer" },
    { text: "How would you implement auto-sharding across multiple database instances?", category: "Technical", difficulty: "Hard", role: "Database Admin" },
    { text: "Explain the implementation of virtual scrolling in a list with millions of items.", category: "Technical", difficulty: "Hard", role: "Frontend Developer" },
    { text: "How do you optimize database queries with complex joins?", category: "Technical", difficulty: "Hard", role: "Backend Developer" },
    { text: "Design a load balancing system for a global CDN.", category: "Technical", difficulty: "Hard", role: "System Architect" },

    // ============== HR - EASY ==============
    { text: "Can you tell me a little bit about yourself and your background?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "Why do you want to work for our company?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "What are your greatest professional strengths?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "Where do you see yourself in five years?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "What is your greatest weakness, and how are you working to improve it?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "How do you handle stress and tight deadlines?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "Describe a time when you worked successfully as part of a team.", category: "HR", difficulty: "Easy", role: "General" },
    { text: "What are you looking for in your next role?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "What motivates you to perform well in your job?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "Why are you leaving your current position?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "How do you prefer to be managed or supervised?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "Describe a time when you had to learn something new quickly.", category: "HR", difficulty: "Easy", role: "General" },
    { text: "What kind of work environment do you thrive in?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "How do you prioritize your daily tasks?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "What is your proudest professional achievement?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "How do you stay updated with industry trends?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "What role do you typically take in a team setting?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "What are your hobbies and interests outside of work?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "How would your colleagues describe you?", category: "HR", difficulty: "Easy", role: "General" },
    { text: "What are your salary expectations for this role?", category: "HR", difficulty: "Easy", role: "General" },

    // ============== HR - MEDIUM ==============
    { text: "Describe a conflict you had with a coworker and how you resolved it.", category: "HR", difficulty: "Medium", role: "General" },
    { text: "Tell me about a time you failed or made a significant mistake. What did you learn?", category: "HR", difficulty: "Medium", role: "General" },
    { text: "How do you handle working with someone who has a completely different working style?", category: "HR", difficulty: "Medium", role: "General" },
    { text: "Describe a situation where you had to adapt quickly to significant changes at work.", category: "HR", difficulty: "Medium", role: "General" },
    { text: "Can you give an example of a time when you went above and beyond your job responsibilities?", category: "HR", difficulty: "Medium", role: "General" },
    { text: "Tell me about a time you disagreed with your manager. How did you handle the situation?", category: "HR", difficulty: "Medium", role: "General" },
    { text: "How do you handle situations where you have conflicting priorities from different stakeholders?", category: "HR", difficulty: "Medium", role: "Product Manager" },
    { text: "Describe a project that didn't go according to plan and how you course-corrected.", category: "HR", difficulty: "Medium", role: "Project Manager" },
    { text: "Tell me about a time you had to deliver difficult constructive feedback to a peer.", category: "HR", difficulty: "Medium", role: "General" },
    { text: "How do you measure success in your career?", category: "HR", difficulty: "Medium", role: "General" },
    { text: "Can you describe a situation where you had to lead by example?", category: "HR", difficulty: "Medium", role: "General" },
    { text: "What is the most difficult decision you've made in the last two years and why?", category: "HR", difficulty: "Medium", role: "General" },
    { text: "Tell me about a time when you had to work under a strict deadline you couldn't control.", category: "HR", difficulty: "Medium", role: "General" },
    { text: "How do you balance achieving business goals with maintaining high product quality?", category: "HR", difficulty: "Medium", role: "Product Manager" },
    { text: "Describe a time you received negative feedback and how you reacted.", category: "HR", difficulty: "Medium", role: "General" },
    { text: "How would you handle a colleague who is consistently missing deadlines?", category: "HR", difficulty: "Medium", role: "General" },
    { text: "Tell me about a time when you had to work with limited resources.", category: "HR", difficulty: "Medium", role: "General" },
    { text: "Describe a situation where you had to mentor a junior team member.", category: "HR", difficulty: "Medium", role: "General" },
    { text: "Tell me about a time you had to make a decision with incomplete information.", category: "HR", difficulty: "Medium", role: "General" },
    { text: "How do you approach professional development and continuous learning?", category: "HR", difficulty: "Medium", role: "General" },

    // ============== HR - HARD ==============
    { text: "Tell me about a time when you completely overhauled a broken process. What was the resistance and the outcome?", category: "HR", difficulty: "Hard", role: "General" },
    { text: "Imagine your team is severely understaffed and morale is dipping. How do you intervene to stabilize the situation?", category: "HR", difficulty: "Hard", role: "Manager" },
    { text: "Describe a time you had to pivot a major project at the 11th hour because of sudden market changes.", category: "HR", difficulty: "Hard", role: "Product Manager" },
    { text: "Can you provide an example of when you had to make a tough ethical decision at work?", category: "HR", difficulty: "Hard", role: "General" },
    { text: "How do you manage a cross-functional team where participants do not report directly to you?", category: "HR", difficulty: "Hard", role: "Project Manager" },
    { text: "Describe a situation where you inherited a failing project and successfully turned it around.", category: "HR", difficulty: "Hard", role: "General" },
    { text: "Tell me about a time you had to convince upper management to adopt an unpopular perspective.", category: "HR", difficulty: "Hard", role: "Director" },
    { text: "How would you handle laying off a team member who is well-liked but chronically underperforming?", category: "HR", difficulty: "Hard", role: "Manager" },
    { text: "Describe your approach to managing a crisis situation that threatens a client relationship.", category: "HR", difficulty: "Hard", role: "Account Manager" },
    { text: "What steps do you take to build a diverse and inclusive culture from the ground up?", category: "HR", difficulty: "Hard", role: "Manager" },
    { text: "Tell me about a time you had to mediate a serious dispute between two key stakeholders.", category: "HR", difficulty: "Hard", role: "General" },
    { text: "Imagine you are assigned a goal that you believe is fundamentally flawed. How do you approach this?", category: "HR", difficulty: "Hard", role: "General" },
    { text: "Describe a scenario where rapid growth broke your team's existing systems. How did you restore order?", category: "HR", difficulty: "Hard", role: "General" },
    { text: "Tell me about a time you significantly failed to meet a client's expectations, and how you salvaged the relationship.", category: "HR", difficulty: "Hard", role: "General" },
    { text: "How do you navigate systemic corporate politics when trying to execute an urgent project?", category: "HR", difficulty: "Hard", role: "Manager" },
    { text: "What is your strategy for firing a client or ending a major partnership respectfully?", category: "HR", difficulty: "Hard", role: "Director" },
    { text: "Tell me about a time when you had to choose between a lucrative opportunity and your company's best interests.", category: "HR", difficulty: "Hard", role: "General" },
    { text: "How do you build trust with a team that has been through multiple leadership changes?", category: "HR", difficulty: "Hard", role: "Manager" },
    { text: "Describe a time you had to publicly take responsibility for a team's failure.", category: "HR", difficulty: "Hard", role: "General" },
    { text: "Tell me about a time you had to inspire your team during an existential crisis for the company.", category: "HR", difficulty: "Hard", role: "Manager" },

    // ============== COMMUNICATION - EASY ==============
    { text: "Explain a complex technical concept to a non-technical person. Let's use 'The Cloud' as an example.", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "How do you ensure your emails or written messages are clearly understood?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "Can you provide an example of how you successfully communicated a new idea to your team?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "How do you handle feedback when it is delivered aggressively or poorly?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "Describe a time when you had to ask for help on a project.", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "What is your process for breaking down a large task to explain it to someone else?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "How do you keep your manager informed about your progress?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "Tell me about a time when miscommunication caused a minor issue and how you fixed it.", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "How do you typically prepare for leading a meeting?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "Describe how you summarize meeting notes for stakeholders.", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "How would you explain the value of our product to a potential customer in 30 seconds?", category: "Communication", difficulty: "Easy", role: "Sales" },
    { text: "Describe your communication style compared to your colleagues.", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "Tell me about a time you had to clarify instructions that were initially vague.", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "How do you adjust your vocabulary when speaking to clients vs internal teams?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "What steps do you take to improve your active listening skills?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "How do you politely decline a request when your workload is full?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "Describe an effective presentation you delivered recently.", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "How do you make sure everyone in a group understands your point?", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "Tell me about a time you successfully convinced someone to change their mind.", category: "Communication", difficulty: "Easy", role: "General" },
    { text: "How do you handle being the messenger for bad news?", category: "Communication", difficulty: "Easy", role: "General" },

    // ============== COMMUNICATION - MEDIUM ==============
    { text: "Tell me about a time when you had to communicate a significant change in scope to a client.", category: "Communication", difficulty: "Medium", role: "Account Manager" },
    { text: "How do you pitch an innovative idea when you know the audience is naturally skeptical?", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Describe a situation where a miscommunication almost caused a project to fail. How did you handle it?", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Explain a time when you had to bridge the communication gap between two different departments.", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "How do you convey bad news to management or stakeholders without damaging morale?", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Tell me about a time you had to train someone who was struggling to grasp the material.", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Describe how you would handle an aggressive line of questioning during a presentation.", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "How do you ensure remote team members remain engaged and fully informed?", category: "Communication", difficulty: "Medium", role: "Manager" },
    { text: "Tell me about a time you successfully persuaded someone to see things your way.", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Describe your approach to writing a formal post-mortem report for a systemic failure.", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "How do you facilitate a brainstorming session to ensure all voices are heard?", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Tell me about a presentation you gave that failed to land, and what you learned from it.", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "How do you handle communicating technical downtime to non-technical users?", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Describe a time you used storytelling to make a data-heavy report more compelling.", category: "Communication", difficulty: "Medium", role: "Data Analyst" },
    { text: "How do you communicate complex regulatory changes to your team?", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Tell me about a time you had to negotiate team responsibilities when boundaries were unclear.", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "How do you provide constructive feedback to someone who is defensive?", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Describe a time you had to explain why you disagreed with a popular decision.", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "How do you handle difficult conversations with underperforming team members?", category: "Communication", difficulty: "Medium", role: "General" },
    { text: "Tell me about a time you had to synthesize complex information for a non-expert audience.", category: "Communication", difficulty: "Medium", role: "General" },

    // ============== COMMUNICATION - HARD ==============
    { text: "Imagine you have to present an impromptu 5-minute defense of a controversial company policy. How do you structure it?", category: "Communication", difficulty: "Hard", role: "Executive" },
    { text: "Tell me about a time you had to deliver highly sensitive or confidential information and manage the fallout.", category: "Communication", difficulty: "Hard", role: "Manager" },
    { text: "How do you align a board of directors that possesses strongly polarizing visions of the company's future?", category: "Communication", difficulty: "Hard", role: "Executive" },
    { text: "Describe a time when you had to legally or ethically testify or report against a norm in your workplace.", category: "Communication", difficulty: "Hard", role: "General" },
    { text: "How do you de-escalate a highly emotional customer or client who is threatening legal action?", category: "Communication", difficulty: "Hard", role: "Customer Success" },
    { text: "Tell me about a time you successfully negotiated a contract that seemed completely stalled.", category: "Communication", difficulty: "Hard", role: "Sales" },
    { text: "Describe a scenario where you had to be the sole voice of reason against a groupthink decision.", category: "Communication", difficulty: "Hard", role: "General" },
    { text: "How do you deliver a company-wide update announcing major layoffs or restructuring?", category: "Communication", difficulty: "Hard", role: "Executive" },
    { text: "Tell me about a time you successfully rebranded a failed product to stakeholders to secure a second chance.", category: "Communication", difficulty: "Hard", role: "Product Manager" },
    { text: "How would you handle leading a town hall meeting where the attendees are openly hostile?", category: "Communication", difficulty: "Hard", role: "General" },
    { text: "Describe an instance where you had to translate a highly technical deep-dive into an investor pitch on the fly.", category: "Communication", difficulty: "Hard", role: "Founder" },
    { text: "Tell me about a time you had to publicly admit a personal failure that cost the company financially.", category: "Communication", difficulty: "Hard", role: "Executive" },
    { text: "How do you maintain absolute transparency without inducing panic during an evolving crisis?", category: "Communication", difficulty: "Hard", role: "Manager" },
    { text: "Describe your approach to managing media relations or public statements during a PR disaster.", category: "Communication", difficulty: "Hard", role: "PR Representative" },
    { text: "Tell me about an experience where you had to mend a completely broken relationship with a co-founder or key partner.", category: "Communication", difficulty: "Hard", role: "General" },
    { text: "How do you effectively debate a subject matter expert when you are not an expert yourself?", category: "Communication", difficulty: "Hard", role: "General" },
    { text: "Describe a situation where you had to fire a high-performing but toxic team member and communicate it to the team.", category: "Communication", difficulty: "Hard", role: "Manager" },
    { text: "Tell me about a time you had to apologize for a major mistake and rebuild trust.", category: "Communication", difficulty: "Hard", role: "General" },
    { text: "How do you facilitate difficult conversations about race, gender, or other sensitive topics in the workplace?", category: "Communication", difficulty: "Hard", role: "Manager" },
    { text: "Describe your strategy for communicating a vision that requires significant organizational change.", category: "Communication", difficulty: "Hard", role: "Executive" }
];

const seedDB = async () => {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/ai-interview-guider', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('MongoDB Connected for Seeding');

        // Clear existing default questions (keep custom questions)
        const result = await Question.deleteMany({ isCustom: { $ne: true } });
        console.log(`Cleared ${result.deletedCount} existing default questions`);

        // Insert all questions
        const inserted = await Question.insertMany(questions);
        console.log(`\n✅ Successfully seeded ${inserted.length} questions`);

        // Summary by category and difficulty
        const summary = {};
        questions.forEach(q => {
            const key = `${q.category} - ${q.difficulty}`;
            summary[key] = (summary[key] || 0) + 1;
        });

        console.log('\n📊 Distribution Summary:');
        Object.keys(summary).sort().forEach(key => {
            console.log(`  ${key}: ${summary[key]} questions`);
        });

        process.exit(0);
    } catch (error) {
        console.error('Seeding Error:', error);
        process.exit(1);
    }
};

seedDB();
