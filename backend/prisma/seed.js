"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const helpers_1 = require("../src/utils/helpers");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Starting database seeding...');
    const demoUserPassword = await (0, helpers_1.hashPassword)('demo123456');
    const demoUser = await prisma.user.upsert({
        where: { email: 'demo@calendarpilot.com' },
        update: {},
        create: {
            email: 'demo@calendarpilot.com',
            password: demoUserPassword,
            firstName: 'Demo',
            lastName: 'User',
            timezone: 'UTC',
            preferences: {
                theme: 'light',
                notifications: {
                    email: true,
                    push: true,
                    reminders: true
                },
                workingHours: {
                    start: '09:00',
                    end: '17:00',
                    days: [1, 2, 3, 4, 5]
                },
                defaultEventDuration: 60,
                defaultReminder: 15
            }
        }
    });
    console.log(`✅ Created demo user: ${demoUser.email}`);
    const categories = [
        { name: 'Work', color: '#3B82F6' },
        { name: 'Personal', color: '#10B981' },
        { name: 'Health', color: '#F59E0B' },
        { name: 'Learning', color: '#8B5CF6' },
        { name: 'Social', color: '#EF4444' },
        { name: 'Travel', color: '#06B6D4' },
        { name: 'Finance', color: '#84CC16' },
        { name: 'Family', color: '#F97316' }
    ];
    const createdCategories = [];
    for (const category of categories) {
        const createdCategory = await prisma.category.upsert({
            where: {
                name_userId: {
                    name: category.name,
                    userId: demoUser.id
                }
            },
            update: {},
            create: {
                name: category.name,
                color: category.color,
                userId: demoUser.id
            }
        });
        createdCategories.push(createdCategory);
    }
    console.log(`✅ Created ${createdCategories.length} categories`);
    const now = new Date();
    const events = [
        {
            title: 'Team Standup Meeting',
            description: 'Daily standup with the development team',
            startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0),
            endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 30),
            priority: 'MEDIUM',
            categoryId: createdCategories.find(c => c.name === 'Work')?.id,
            userId: demoUser.id
        },
        {
            title: 'Gym Workout',
            description: 'Full body workout session',
            startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 0),
            endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 19, 30),
            priority: 'HIGH',
            categoryId: createdCategories.find(c => c.name === 'Health')?.id,
            userId: demoUser.id
        },
        {
            title: 'Project Planning Session',
            description: 'Planning for Q1 projects and roadmap',
            startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 14, 0),
            endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 16, 0),
            priority: 'HIGH',
            categoryId: createdCategories.find(c => c.name === 'Work')?.id,
            userId: demoUser.id
        },
        {
            title: 'TypeScript Course',
            description: 'Continue learning advanced TypeScript concepts',
            startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 20, 0),
            endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 21, 30),
            priority: 'MEDIUM',
            categoryId: createdCategories.find(c => c.name === 'Learning')?.id,
            userId: demoUser.id
        },
        {
            title: 'Coffee with Sarah',
            description: 'Catch up with Sarah at the local cafe',
            startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 15, 0),
            endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 16, 0),
            priority: 'LOW',
            categoryId: createdCategories.find(c => c.name === 'Social')?.id,
            userId: demoUser.id,
            location: 'Central Cafe'
        },
        {
            title: 'Monthly Budget Review',
            description: 'Review expenses and plan for next month',
            startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4, 19, 0),
            endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4, 20, 0),
            priority: 'MEDIUM',
            categoryId: createdCategories.find(c => c.name === 'Finance')?.id,
            userId: demoUser.id
        },
        {
            title: 'Weekend Family Dinner',
            description: 'Family dinner at home',
            startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 18, 0),
            endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 20, 0),
            priority: 'HIGH',
            categoryId: createdCategories.find(c => c.name === 'Family')?.id,
            userId: demoUser.id,
            status: 'COMPLETED'
        }
    ];
    const createdEvents = [];
    for (const event of events) {
        const createdEvent = await prisma.event.create({
            data: event
        });
        createdEvents.push(createdEvent);
    }
    console.log(`✅ Created ${createdEvents.length} demo events`);
    const completedEvents = createdEvents.filter(e => e.status === 'COMPLETED');
    const habits = [];
    for (const event of completedEvents) {
        const expectedDuration = new Date(event.endTime).getTime() - new Date(event.startTime).getTime();
        const expectedMinutes = expectedDuration / (1000 * 60);
        const habit = await prisma.habit.create({
            data: {
                eventId: event.id,
                expectedDuration: expectedMinutes,
                actualDuration: expectedMinutes + Math.floor(Math.random() * 20) - 10,
                completedAt: event.endTime,
                quality: Math.floor(Math.random() * 2) + 4,
                notes: 'Great session!',
                userId: demoUser.id
            }
        });
        habits.push(habit);
    }
    console.log(`✅ Created ${habits.length} demo habits`);
    const pastEvents = [];
    for (let i = 1; i <= 30; i++) {
        const eventDate = new Date(now.getTime() - (i * 24 * 60 * 60 * 1000));
        const randomCategory = createdCategories[Math.floor(Math.random() * createdCategories.length)];
        const isCompleted = Math.random() > 0.3;
        const pastEvent = await prisma.event.create({
            data: {
                title: `Past Event ${i}`,
                description: `Demo event from ${i} days ago`,
                startTime: new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate(), 10, 0),
                endTime: new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate(), 11, 0),
                priority: ['LOW', 'MEDIUM', 'HIGH'][Math.floor(Math.random() * 3)],
                status: isCompleted ? 'COMPLETED' : 'SCHEDULED',
                categoryId: randomCategory?.id,
                userId: demoUser.id
            }
        });
        if (isCompleted) {
            await prisma.habit.create({
                data: {
                    eventId: pastEvent.id,
                    expectedDuration: 60,
                    actualDuration: 50 + Math.floor(Math.random() * 20),
                    completedAt: pastEvent.endTime,
                    quality: Math.floor(Math.random() * 3) + 3,
                    userId: demoUser.id
                }
            });
        }
        pastEvents.push(pastEvent);
    }
    console.log(`✅ Created ${pastEvents.length} past events for analytics`);
    console.log('🎉 Database seeding completed successfully!');
    console.log(`
Demo User Credentials:
📧 Email: demo@calendarpilot.com
🔑 Password: demo123456

You can use these credentials to test the API endpoints.
  `);
}
main()
    .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map